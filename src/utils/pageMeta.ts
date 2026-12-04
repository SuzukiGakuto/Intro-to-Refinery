import type {
  ConceptItem,
  I18nStrings,
  Lang,
  LocalizedText,
  NodeItem,
  ProductItem,
} from '../types/data';
import { parseRoute } from './router';

export interface PageMetaCatalog {
  nodes: NodeItem[];
  products: ProductItem[];
  concepts: ConceptItem[];
}

export interface PageMetadata {
  title: string;
  description: string;
  ogTitle: string;
  ogDescription: string;
  summaryHeading: string;
  summaryLines: string[];
}

export const EXISTING_UNIT_INSIDE_IDS = new Set<string>(['cdu']);

export function hasUnitInsideView(unitId: string): boolean {
  return EXISTING_UNIT_INSIDE_IDS.has(unitId);
}

function localText(text: LocalizedText | undefined, lang: Lang): string {
  if (!text) return '';
  if (lang === 'en' && text.en) return text.en;
  return text.ja;
}

function trimDescription(raw: string, fallback: string): string {
  const clean = raw.replace(/\s+/g, ' ').trim();
  if (!clean) return fallback;
  return clean.length > 160 ? `${clean.slice(0, 157)}…` : clean;
}

export function getAllValidRoutes(catalog: PageMetaCatalog): string[] {
  const staticRoutes = [
    '/',
    '/map/',
    '/chain/',
    '/crude/',
    '/scenarios/',
    '/articles/',
    '/glossary/',
    '/about/',
  ];
  const productRoutes = catalog.products.map((p) => `/route/${p.id}/`);
  const l1Units = catalog.nodes.filter((n) => n.layer === 'L1');
  const unitRoutes = l1Units.map((n) => `/unit/${n.id}/`);
  const unitInsideRoutes = l1Units
    .filter((n) => hasUnitInsideView(n.id))
    .map((n) => `/unit/${n.id}/inside/`);
  const conceptRoutes = catalog.concepts.map((c) => `/concept/${c.id}/`);

  return [
    ...staticRoutes,
    ...productRoutes,
    ...unitRoutes,
    ...unitInsideRoutes,
    ...conceptRoutes,
  ];
}

export function getPageMetadata(
  pathname: string,
  lang: Lang,
  catalog: PageMetaCatalog,
  i18nByLang: Record<Lang, I18nStrings>
): PageMetadata {
  const t = i18nByLang[lang];
  const siteTitle = t.site.title;
  const siteDesc = t.site.description;
  const route = parseRoute(pathname);
  const ja = lang === 'ja';

  const makeMeta = (
    heading: string,
    rawDesc: string,
    summaryLines: string[],
    isHome = false
  ): PageMetadata => {
    const title = isHome ? siteTitle : `${heading} | ${siteTitle}`;
    const description = trimDescription(rawDesc, siteDesc);
    return {
      title,
      description,
      ogTitle: title,
      ogDescription: description,
      summaryHeading: heading,
      summaryLines: summaryLines.filter((line) => line.trim().length > 0),
    };
  };

  switch (route.kind) {
    case 'home':
      return makeMeta(
        siteTitle,
        t.ui.home.hero_description || siteDesc,
        [t.ui.home.hero_headline, t.ui.home.hero_description, t.site.footer_disclaimer],
        true
      );
    case 'map':
      return makeMeta(t.nav.map, t.ui.views.map_page_subtitle, [
        t.ui.views.map_page_subtitle,
        siteDesc,
        t.site.footer_disclaimer,
      ]);
    case 'chain':
      return makeMeta(
        t.nav.chain,
        ja
          ? '石油産業全体（上流・中流・下流）と製油所（L1）の位置づけを辿る全体図です。'
          : 'Explore the full petroleum value chain (upstream, midstream, downstream) leading to the refinery.',
        [
          ja
            ? '上流（探鉱・生産）〜中流（パイプライン・タンカー・備蓄）〜下流（製油所・石化・物流・需要）のつながりを学べます。'
            : 'Follow crude supply from upstream exploration and midstream transport through downstream refining and distribution.',
          t.site.footer_disclaimer,
        ]
      );
    case 'crude': {
      const crudeDesc = ja
        ? '代表的な原油ごとの API 比重・硫黄分・蒸留性状（カット点別収率）を比較できます。'
        : 'Compare representative crude oils by API gravity, sulfur content, and distillation cut yields.';
      return makeMeta(t.nav.crude, crudeDesc, [
        crudeDesc,
        t.ui.toolbar.basis_wt,
        t.site.footer_disclaimer,
      ]);
    }
    case 'scenarios':
      return makeMeta(t.nav.scenarios, t.ui.views.scenarios_intro, [
        t.ui.views.scenarios_intro,
        t.ui.views.scenarios_impact_none,
        t.site.footer_disclaimer,
      ]);
    case 'articles':
      return makeMeta(t.nav.articles, t.ui.views.articles_intro, [
        t.ui.views.articles_intro,
        t.ui.views.reference_registry_heading,
        t.site.footer_disclaimer,
      ]);
    case 'glossary':
      return makeMeta(t.nav.glossary, t.ui.views.glossary_intro, [
        t.ui.views.glossary_intro,
        t.site.footer_disclaimer,
      ]);
    case 'about':
      return makeMeta(t.ui.about.title, t.ui.about.intro, [
        t.ui.about.intro,
        t.ui.about.disclaimer_body,
        t.ui.about.privacy_no_collection,
      ]);
    case 'route': {
      const product = catalog.products.find((p) => p.id === route.productId);
      if (!product) {
        return makeMeta(t.states.missing_data, siteDesc, [t.states.missing_data, t.site.footer_disclaimer]);
      }
      const pName = localText(product.name, lang);
      const pNote = localText(product.note, lang);
      const steps = product.route
        .map((id) => localText(catalog.nodes.find((n) => n.id === id)?.name, lang) || id)
        .join(' → ');
      const heading = `${pName}${t.ui.views.process_steps_suffix}`;
      return makeMeta(heading, pNote || steps || siteDesc, [
        pNote || siteDesc,
        steps ? `${ja ? '工程ルート' : 'Process route'}: ${steps}` : '',
        t.site.footer_disclaimer,
      ]);
    }
    case 'unit': {
      const unit = catalog.nodes.find((n) => n.id === route.unitId);
      if (!unit) {
        return makeMeta(t.states.missing_data, siteDesc, [t.states.missing_data, t.site.footer_disclaimer]);
      }
      const uName = localText(unit.name, lang);
      const uSummary = localText(unit.summary, lang);
      const uWhy = localText(unit.why_needed, lang);
      return makeMeta(uName, uSummary || siteDesc, [
        uSummary,
        uWhy,
        t.site.footer_disclaimer,
      ]);
    }
    case 'unit-inside': {
      const unit = catalog.nodes.find((n) => n.id === route.unitId);
      if (!unit || !hasUnitInsideView(unit.id)) {
        return makeMeta(t.states.missing_data, siteDesc, [t.states.missing_data, t.site.footer_disclaimer]);
      }
      const uName = localText(unit.name, lang);
      const uSummary = localText(unit.summary, lang);
      const heading = `${uName} — ${t.ui.views.unit_inside_suffix}`;
      const desc = ja
        ? `${uName}の内部構造（フラッシュ・棚段分離・留分と灯油カット点）を学ぶ図解ビューです。`
        : `Explore the internal trays, flash zone, and fraction draws inside ${uName}.`;
      return makeMeta(heading, desc, [desc, uSummary, t.site.footer_disclaimer]);
    }
    case 'concept': {
      const concept = catalog.concepts.find((c) => c.id === route.conceptId);
      if (!concept) {
        return makeMeta(t.states.missing_data, siteDesc, [t.states.missing_data, t.site.footer_disclaimer]);
      }
      const cName = localText(concept.name, lang);
      const cSummary = localText(concept.summary, lang);
      const cKeyPoint = localText(concept.key_point, lang);
      return makeMeta(cName, cSummary || siteDesc, [
        cSummary,
        cKeyPoint,
        t.site.footer_disclaimer,
      ]);
    }
    case 'not-found':
      return makeMeta(t.states.missing_data, siteDesc, [
        t.states.missing_data,
        t.site.footer_disclaimer,
      ]);
  }
}

function setMetaContent(selector: string, content: string): void {
  const el = document.querySelector<HTMLMetaElement>(selector);
  if (el) el.content = content;
}

export function syncClientHeadMetadata(
  pathname: string,
  lang: Lang,
  catalog: PageMetaCatalog,
  i18nByLang: Record<Lang, I18nStrings>
): void {
  if (typeof document === 'undefined') return;
  const meta = getPageMetadata(pathname, lang, catalog, i18nByLang);
  document.title = meta.title;
  setMetaContent('meta[name="description"]', meta.description);
  setMetaContent('meta[property="og:title"]', meta.ogTitle);
  setMetaContent('meta[property="og:description"]', meta.ogDescription);
  setMetaContent('meta[name="twitter:title"]', meta.ogTitle);
  setMetaContent('meta[name="twitter:description"]', meta.ogDescription);

  const canonicalEl = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (canonicalEl && canonicalEl.href) {
    try {
      const origin = new URL(canonicalEl.href).origin;
      const route = parseRoute(pathname);
      if (route.kind !== 'not-found') {
        const nextUrl = `${origin}${route.path}`;
        canonicalEl.href = nextUrl;
        setMetaContent('meta[property="og:url"]', nextUrl);
      }
    } catch {
      // Ignore malformed canonical URL
    }
  }
}
