import fs from 'node:fs';
import path from 'node:path';
import {
  canonicalizeRedirectPath,
  DEFAULT_L0_NODE_IDS,
  normalizePathname,
  parseRoute,
} from './router';

export interface LinkViolation {
  source: string;
  href: string;
  reason: string;
}

const DUPLICATE_PAIR_REGEX = /\/([^/?#]+)\/\1(?:\/|$)/;

/**
 * Extracts all href / xlink:href attribute values from rendered HTML/SVG markup.
 */
export function extractHrefsFromHtml(html: string): string[] {
  const results: string[] = [];
  const regex = /(?:xlink:)?href\s*=\s*"([^"]*)"/gi;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(html)) !== null) {
    results.push(match[1]);
  }
  return results;
}

/**
 * Validates a single href string rendered in the app.
 * Flags missing leading slashes on internal paths, duplicate consecutive path segments,
 * uncanonical redirect targets (e.g. /unit/{L0-id}/), and unknown internal routes.
 */
export function validateLinkHref(
  href: string,
  source: string,
  l0NodeIds: ReadonlySet<string> = DEFAULT_L0_NODE_IDS
): LinkViolation | null {
  const trimmed = href.trim();
  if (!trimmed) {
    return { source, href, reason: 'Empty href attribute' };
  }

  if (trimmed.startsWith('#')) {
    return null;
  }

  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return null;
  }

  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) {
    return { source, href, reason: `Unsupported protocol scheme in href: ${trimmed}` };
  }

  if (!trimmed.startsWith('/')) {
    return {
      source,
      href,
      reason: `Internal link must start with "/" (found relative path "${trimmed}")`,
    };
  }

  if (trimmed.startsWith('//')) {
    return { source, href, reason: `Protocol-relative href is not allowed: "${trimmed}"` };
  }

  const hashless = trimmed.split('#')[0] || '/';
  const qIdx = hashless.indexOf('?');
  const rawPath = qIdx === -1 ? hashless : hashless.slice(0, qIdx) || '/';
  const rawSearch = qIdx === -1 ? '' : hashless.slice(qIdx);

  if (DUPLICATE_PAIR_REGEX.test(rawPath)) {
    return {
      source,
      href,
      reason: `Duplicated consecutive path segment detected in "${trimmed}"`,
    };
  }

  const normPath = normalizePathname(rawPath);
  const redirect = canonicalizeRedirectPath(normPath, rawSearch, l0NodeIds);
  if (redirect) {
    return {
      source,
      href,
      reason: `Non-canonical link "${trimmed}" triggers redirect (${redirect.reason} -> ${redirect.target})`,
    };
  }

  const parsed = parseRoute(normPath);
  if (parsed.kind === 'not-found') {
    return {
      source,
      href,
      reason: `Internal link resolves to unknown route: "${trimmed}"`,
    };
  }

  return null;
}

/**
 * Scans TypeScript/TSX source files for literal internal hrefs or navigate() targets
 * that omit a leading slash or embed duplicated route prefixes.
 */
export function scanSourceForBadLinks(srcRoot: string): LinkViolation[] {
  const violations: LinkViolation[] = [];

  const walk = (dir: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(fullPath);
        continue;
      }
      if (!entry.name.endsWith('.ts') && !entry.name.endsWith('.tsx')) continue;
      if (entry.name.endsWith('.test.ts') || entry.name.endsWith('.test.tsx')) continue;
      if (entry.name === 'linkAudit.ts') continue;

      const content = fs.readFileSync(fullPath, 'utf8');
      const rel = path.relative(srcRoot, fullPath);

      // 1. Literal href="..." or href={'...'} or href={`...`}
      const literalHrefRe = /\bhref\s*=\s*(?:"([^"]*)"|\{\s*['`]([^'`]*)['`]\s*\})/g;
      let m: RegExpExecArray | null;
      while ((m = literalHrefRe.exec(content)) !== null) {
        const val = m[1] ?? m[2] ?? '';
        // Strip ${...} placeholders to inspect structural prefix/duplication
        const structural = val.replace(/\$\{[^}]+\}/g, 'sample');
        const issue = validateLinkHref(structural, `src/${rel}`);
        if (issue) violations.push({ ...issue, href: val });
      }

      // 2. Literal onNavigate('...') / navigate('...')
      const navCallRe = /\b(?:onNavigate|navigate)\(\s*['`]([^'`]*)['`]\s*\)/g;
      while ((m = navCallRe.exec(content)) !== null) {
        const val = m[1];
        const structural = val.replace(/\$\{[^}]+\}/g, 'sample');
        const issue = validateLinkHref(structural, `src/${rel}`);
        if (issue) violations.push({ ...issue, href: val });
      }
    }
  };

  walk(srcRoot);
  return violations;
}
