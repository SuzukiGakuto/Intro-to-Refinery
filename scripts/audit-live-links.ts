import { extractHrefsFromHtml, validateLinkHref } from '../src/utils/linkAudit';
import { DEFAULT_L0_NODE_IDS } from '../src/utils/router';

/**
 * Crawls a live/deployed origin (e.g. http://127.0.0.1:3000 or https://...run.app)
 * and audits all discovered internal anchor links for duplicated paths or relative URLs.
 */
async function main() {
  const originArg = process.argv[2] ?? 'http://127.0.0.1:3000';
  const origin = originArg.replace(/\/+$/, '');
  const seedPaths = [
    '/',
    '/map/',
    '/chain/',
    '/crude/',
    '/scenarios/',
    '/articles/',
    '/glossary/',
    '/route/jet/',
    '/route/kero/',
    '/route/gasoline/',
    '/route/diesel/',
    '/route/asphalt/',
    '/route/lube/',
    '/route/naphtha-petchem/',
    '/unit/cdu/',
    '/unit/cdu/inside/',
    '/unit/sru/',
    '/concept/distillation/',
  ];

  const queue = [...seedPaths];
  const visited = new Set<string>();
  const violations: Array<{ page: string; href: string; reason: string }> = [];
  let checkedLinks = 0;

  while (queue.length > 0) {
    const relUrl = queue.shift()!;
    if (visited.has(relUrl)) continue;
    visited.add(relUrl);

    const targetUrl = `${origin}${relUrl}`;
    const res = await fetch(targetUrl, { redirect: 'manual' });
    if (res.status >= 300 && res.status < 400) {
      const loc = res.headers.get('location') ?? '';
      violations.push({
        page: relUrl,
        href: relUrl,
        reason: `Seed/discovered link triggered HTTP ${res.status} redirect to ${loc}`,
      });
      continue;
    }

    const html = await res.text();
    const hrefs = extractHrefsFromHtml(html);
    for (const href of hrefs) {
      checkedLinks++;
      const issue = validateLinkHref(href, relUrl, DEFAULT_L0_NODE_IDS);
      if (issue) {
        violations.push({ page: relUrl, href, reason: issue.reason });
      } else if (href.startsWith('/') && !visited.has(href)) {
        queue.push(href);
      }
    }
  }

  if (violations.length > 0) {
    console.error(`Link audit failed with ${violations.length} violation(s):`);
    for (const v of violations) {
      console.error(`  - [${v.page}] "${v.href}": ${v.reason}`);
    }
    process.exit(1);
  }

  console.log(`✅ Audited ${visited.size} pages and ${checkedLinks} links on ${origin} with 0 violations.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
