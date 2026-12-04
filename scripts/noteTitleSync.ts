import fs from 'node:fs';
import path from 'node:path';
import { parse as parseYaml, stringify as stringifyYaml } from 'yaml';
import type { ArticleItem } from '../src/types/data';

const DEFAULT_TIMEOUT_MS = 4000;

export function extractNoteKey(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return null;
    if (parsed.hostname !== 'note.com' && !parsed.hostname.endsWith('.note.com')) {
      return null;
    }
    const match = /\/n\/([A-Za-z0-9]+)\/?$/.exec(parsed.pathname);
    return match ? match[1] : null;
  } catch {
    return null;
  }
}

export function decodeHtmlEntities(raw: string): string {
  return raw
    .replaceAll('&amp;', '&')
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&quot;', '"')
    .replaceAll('&#39;', "'")
    .replaceAll('&#x27;', "'")
    .replace(/&#(\d+);/g, (_, num: string) => {
      const code = Number.parseInt(num, 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : _;
    });
}

export function stripAuthorSuffix(rawTitle: string): string {
  const clean = decodeHtmlEntities(rawTitle).replace(/\s+/g, ' ').trim();
  const sepIdx = clean.lastIndexOf('｜');
  if (sepIdx > 0) {
    return clean.slice(0, sepIdx).trim();
  }
  return clean;
}

export function extractHtmlTitle(html: string): string | null {
  const metaMatches = html.match(/<meta\b[^>]*>/gi) ?? [];
  for (const tag of metaMatches) {
    const propMatch = /\bproperty\s*=\s*["']og:title["']/i.test(tag);
    if (!propMatch) continue;
    const contentMatch = /\bcontent\s*=\s*["']([^"']+)["']/i.exec(tag);
    if (contentMatch?.[1]) {
      const stripped = stripAuthorSuffix(contentMatch[1]);
      if (stripped) return stripped;
    }
  }

  const titleMatch = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html);
  if (titleMatch?.[1]) {
    const stripped = stripAuthorSuffix(titleMatch[1]);
    if (stripped) return stripped;
  }

  return null;
}

async function fetchWithTimeout(
  url: string,
  fetchFn: typeof fetch,
  timeoutMs: number,
  headers: Record<string, string>
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetchFn(url, {
      redirect: 'follow',
      signal: controller.signal,
      headers,
    });
  } finally {
    clearTimeout(timer);
  }
}

export interface FetchNoteTitleOptions {
  fetchFn?: typeof fetch;
  timeoutMs?: number;
}

export async function fetchNoteTitle(
  rawUrl: string,
  options: FetchNoteTitleOptions = {}
): Promise<string | null> {
  const noteKey = extractNoteKey(rawUrl);
  if (!noteKey) return null;

  const origin = new URL(rawUrl).origin;
  const apiUrl = new URL(`/api/v3/notes/${noteKey}`, origin).toString();
  const fetchFn = options.fetchFn ?? fetch;
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;

  // 1. Prefer note.com public note metadata API (returns exact article title without author suffix)
  try {
    const apiRes = await fetchWithTimeout(apiUrl, fetchFn, timeoutMs, {
      Accept: 'application/json',
    });
    if (apiRes.ok) {
      const json = (await apiRes.json()) as { data?: { name?: unknown } };
      if (typeof json?.data?.name === 'string') {
        const cleaned = json.data.name.replace(/\s+/g, ' ').trim();
        if (cleaned.length > 0) return cleaned;
      }
    }
  } catch {
    // Fall back to HTML page metadata
  }

  // 2. Fallback: fetch the article HTML page and extract og:title / <title>
  try {
    const htmlRes = await fetchWithTimeout(rawUrl, fetchFn, timeoutMs, {
      Accept: 'text/html,application/xhtml+xml',
    });
    if (htmlRes.ok) {
      const html = await htmlRes.text();
      return extractHtmlTitle(html);
    }
  } catch {
    // Graceful fallback to existing YAML title
  }

  return null;
}

export async function resolveArticleTitles(
  articles: ArticleItem[],
  options: FetchNoteTitleOptions = {}
): Promise<ArticleItem[]> {
  return Promise.all(
    articles.map(async (article) => {
      if (article.status !== 'published' || !article.url) {
        return article;
      }
      const liveTitle = await fetchNoteTitle(article.url, options);
      if (!liveTitle || liveTitle === article.title) {
        return article;
      }
      return {
        ...article,
        title: liveTitle,
      };
    })
  );
}

export async function loadLiveNoteTitleMap(
  articlesYamlPath: string,
  options: FetchNoteTitleOptions = {}
): Promise<Map<string, string>> {
  const titleMap = new Map<string, string>();
  if (!fs.existsSync(articlesYamlPath)) return titleMap;

  const raw = fs.readFileSync(articlesYamlPath, 'utf8');
  const parsed = parseYaml(raw) as { articles?: ArticleItem[] } | null;
  const items = Array.isArray(parsed?.articles) ? parsed.articles : [];

  await Promise.all(
    items.map(async (article) => {
      if (article.status !== 'published' || !article.url) return;
      const liveTitle = await fetchNoteTitle(article.url, options);
      if (liveTitle) {
        titleMap.set(article.url, liveTitle);
      }
    })
  );

  return titleMap;
}

export async function syncArticlesYaml(
  articlesYamlPath: string,
  options: FetchNoteTitleOptions = {}
): Promise<{ updated: number; totalPublished: number }> {
  const raw = fs.readFileSync(articlesYamlPath, 'utf8');
  const parsed = parseYaml(raw) as { articles?: ArticleItem[] } | null;
  const items = Array.isArray(parsed?.articles) ? parsed.articles : [];

  const totalPublished = items.filter((a) => a.status === 'published' && Boolean(a.url)).length;
  const resolved = await resolveArticleTitles(items, options);

  let updated = 0;
  for (let i = 0; i < items.length; i++) {
    if (resolved[i].title !== items[i].title) {
      updated++;
    }
  }

  if (updated > 0) {
    const nextYaml = stringifyYaml({ articles: resolved }, { lineWidth: 0 });
    fs.writeFileSync(articlesYamlPath, nextYaml, 'utf8');
  }

  return { updated, totalPublished };
}

const isCli =
  typeof process !== 'undefined' &&
  Array.isArray(process.argv) &&
  process.argv[1]?.endsWith('noteTitleSync.ts');

if (isCli) {
  const articlesPath = path.resolve(process.cwd(), 'data', 'articles.yaml');
  syncArticlesYaml(articlesPath)
    .then(({ updated, totalPublished }) => {
      console.log(
        `[sync-articles] Checked ${totalPublished} published article(s); updated ${updated} title(s) in data/articles.yaml.`
      );
    })
    .catch((err) => {
      console.error('[sync-articles] Failed:', err);
      process.exit(1);
    });
}
