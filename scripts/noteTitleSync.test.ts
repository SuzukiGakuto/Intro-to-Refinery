import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {
  extractHtmlTitle,
  extractNoteKey,
  fetchNoteTitle,
  resolveArticleTitles,
  syncArticlesYaml,
} from './noteTitleSync';
import type { ArticleItem } from '../src/types/data';

const NOTE_HOST = 'note.com';
const NOTE_HTTPS_ORIGIN = `https://${NOTE_HOST}`;
const NOTE_HTTP_ORIGIN = `http://${NOTE_HOST}`;

test('extractNoteKey accepts https note.com article URLs and rejects other domains/schemes', () => {
  assert.equal(extractNoteKey(`${NOTE_HTTPS_ORIGIN}/example_author/n/n12345abcde`), 'n12345abcde');
  assert.equal(extractNoteKey(`${NOTE_HTTPS_ORIGIN}/example_author/n/n99999?gs=1`), 'n99999');
  assert.equal(extractNoteKey(`${NOTE_HTTP_ORIGIN}/example_author/n/n12345abcde`), null);
  assert.equal(extractNoteKey('https://example.org/example_author/n/n12345abcde'), null);
  assert.equal(extractNoteKey('not-a-url'), null);
});

test('extractHtmlTitle extracts og:title or <title>, decodes entities, and strips trailing author suffix', () => {
  const html = `
    <html><head>
      <meta content="解説｜真空蒸留（VDU）&amp;熱保護｜筆者の名前" property="og:title" />
      <title>fallback title</title>
    </head></html>
  `;
  assert.equal(extractHtmlTitle(html), '解説｜真空蒸留（VDU）&熱保護');

  const htmlTitleOnly = '<html><head><title>水素化精製入門｜筆者の名前</title></head></html>';
  assert.equal(extractHtmlTitle(htmlTitleOnly), '水素化精製入門');
});

test('fetchNoteTitle uses note.com v3 JSON API first and falls back to HTML og:title', async () => {
  const mockApiFetch: typeof fetch = async (input) => {
    const url = String(input);
    if (url.includes('/api/v3/notes/n11111')) {
      return new Response(JSON.stringify({ data: { name: 'ライブ更新タイトル｜サブ解説' } }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    return new Response('not found', { status: 404 });
  };

  assert.equal(
    await fetchNoteTitle(`${NOTE_HTTPS_ORIGIN}/example_author/n/n11111`, { fetchFn: mockApiFetch }),
    'ライブ更新タイトル｜サブ解説'
  );

  const mockHtmlFallbackFetch: typeof fetch = async (input) => {
    const url = String(input);
    if (url.includes('/api/v3/notes/')) {
      return new Response('unavailable', { status: 503 });
    }
    return new Response(
      '<html><head><meta property="og:title" content="HTMLから取得したタイトル｜著者" /></head></html>',
      { status: 200 }
    );
  };

  assert.equal(
    await fetchNoteTitle(`${NOTE_HTTPS_ORIGIN}/example_author/n/n22222`, {
      fetchFn: mockHtmlFallbackFetch,
    }),
    'HTMLから取得したタイトル'
  );
});

test('resolveArticleTitles reflects remote title changes while preserving fallback when offline or planned', async () => {
  const items: ArticleItem[] = [
    {
      id: 'a-pub',
      title: 'Old Cached Title',
      url: `${NOTE_HTTPS_ORIGIN}/example_author/n/n33333`,
      status: 'published',
      nodes: ['vdu'],
    },
    {
      id: 'a-offline',
      title: 'Offline Fallback Title',
      url: `${NOTE_HTTPS_ORIGIN}/example_author/n/n44444`,
      status: 'published',
      nodes: ['cdu'],
    },
    {
      id: 'a-plan',
      title: 'Planned Title',
      status: 'planned',
      planned_day: 8,
      nodes: ['diesel-hdt'],
    },
  ];

  const mockFetch: typeof fetch = async (input) => {
    const url = String(input);
    if (url.includes('n33333')) {
      return new Response(JSON.stringify({ data: { name: '新しいnote記事タイトル' } }), {
        status: 200,
      });
    }
    throw new Error('Network unreachable');
  };

  const resolved = await resolveArticleTitles(items, { fetchFn: mockFetch });
  assert.equal(resolved[0].title, '新しいnote記事タイトル');
  assert.equal(resolved[1].title, 'Offline Fallback Title');
  assert.equal(resolved[2].title, 'Planned Title');
});

test('syncArticlesYaml updates YAML file titles from remote note articles', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'note-sync-'));
  const yamlPath = path.join(tmpDir, 'articles.yaml');
  try {
    fs.writeFileSync(
      yamlPath,
      [
        'articles:',
        '  - id: a-1',
        '    title: 古いタイトル',
        `    url: ${NOTE_HTTPS_ORIGIN}/example_author/n/n55555`,
        '    status: published',
        '    nodes: [vdu]',
        '',
      ].join('\n'),
      'utf8'
    );

    const mockFetch: typeof fetch = async () =>
      new Response(JSON.stringify({ data: { name: '最新のタイトル' } }), { status: 200 });

    const res = await syncArticlesYaml(yamlPath, { fetchFn: mockFetch });
    assert.equal(res.totalPublished, 1);
    assert.equal(res.updated, 1);

    const updatedYaml = fs.readFileSync(yamlPath, 'utf8');
    assert.ok(updatedYaml.includes('最新のタイトル'));
    assert.equal(updatedYaml.includes('古いタイトル'), false);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
