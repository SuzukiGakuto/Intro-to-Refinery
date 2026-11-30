import { Component, createContext, lazy, Suspense, useCallback, useContext, useMemo } from 'react';
import type { ErrorInfo, ReactNode } from 'react';
import {
  concepts as baseConcepts,
  edges as baseEdges,
  nodes as baseNodes,
  products as baseProducts,
} from '../data';
import type {
  ConceptItem,
  EditorOverrides,
  GridCell,
  NodeItem,
  PageSectionId,
  ProductItem,
} from '../types/data';
import {
  createEmptyOverrides,
  DEFAULT_SECTION_ORDER,
  DEFAULT_UNIT_SECTION_ORDER,
  DEFAULT_UNIT_SECTION_TITLES,
  type MergedCatalog,
} from '../utils/editorContent';

export type SectionEditorTab = 'sections' | 'routes' | 'unit-sections' | 'concepts';

export interface UnitEditorState {
  open: boolean;
  mode: 'create' | 'edit';
  unitId?: string;
  draftPosition?: { x: number; y: number } | null;
  draftCell?: GridCell | null;
}

export interface SectionEditorState {
  open: boolean;
  tab: SectionEditorTab;
  targetId?: string;
}

export interface ContentContextValue {
  catalog: MergedCatalog;
  overrides: EditorOverrides;
  hasCustomOverrides: boolean;
  getNodeById: (id: string) => NodeItem | undefined;
  getProductById: (id: string) => ProductItem | undefined;
  getConceptById: (id: string) => ConceptItem | undefined;
  getSectionMeta: (
    id: PageSectionId,
    fallbackTitle: string,
    fallbackDesc?: string
  ) => { title: string; description: string; visible: boolean };

  // Dev-only editor capability (always false in production builds)
  canUseDevEditor: boolean;
  isEditorUnlocked: boolean;
  toggleEditorMode: () => void;
  lockEditor: () => void;

  // Dev-only mutations & YAML export
  saving: boolean;
  saveError: string | null;
  saveOverrides: (next: EditorOverrides) => Promise<boolean>;
  resetOverrides: () => Promise<boolean>;
  exportYamlBundle: () => string;

  // Interactive Editor modals & box drag placement
  unitEditor: UnitEditorState;
  openAddUnitModal: () => void;
  openAddUnitModalAtCell: (cell: GridCell) => void;
  openEditUnitModal: (unitId: string) => void;
  closeUnitEditor: () => void;
  pickingMapPosition: boolean;
  pickingTargetUnitId: string | null;
  startMapPositionPick: (unitId?: string | null) => void;
  cancelMapPositionPick: () => void;
  applyPickedMapPosition: (x: number, y: number) => void;
  applyPickedMapCell: (cell: GridCell) => void;
  moveUnitToGridCell: (unitId: string, targetCell: GridCell) => Promise<boolean>;

  sectionEditor: SectionEditorState;
  openSectionEditor: (tab?: SectionEditorTab, targetId?: string) => void;
  closeSectionEditor: () => void;
}

export const ContentContext = createContext<ContentContextValue | null>(null);

export function isLocalDevEditorHost(): boolean {
  if (!import.meta.env.DEV) return false;
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname;
  return host === 'localhost' || host === '127.0.0.1' || host === '::1';
}

const LazyDevContentProvider = import.meta.env.DEV
  ? lazy(() => import('./DevContentProvider'))
  : null;

const noopAsync = async () => false;
const noop = () => {};

class DevProviderBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }

  componentDidCatch(_err: Error, _info: ErrorInfo): void {
    // Gracefully degrade to read-only provider if dev module fails to load
  }

  render(): ReactNode {
    if (this.state.failed) return this.props.fallback;
    return this.props.children;
  }
}

function ReadOnlyContentProvider({ children }: { children: ReactNode }) {
  const emptyOverrides = useMemo(() => createEmptyOverrides(), []);

  const baseCatalog: MergedCatalog = useMemo(() => {
    const unitSymbols: Record<string, string> = {};
    for (const node of baseNodes) {
      if (node.symbolId) unitSymbols[node.id] = node.symbolId;
    }
    return {
      nodes: baseNodes,
      edges: baseEdges,
      products: baseProducts,
      concepts: baseConcepts,
      sections: {},
      sectionOrder: DEFAULT_SECTION_ORDER,
      unitSectionOrder: DEFAULT_UNIT_SECTION_ORDER,
      unitSectionTitles: DEFAULT_UNIT_SECTION_TITLES,
      unitPositions: {},
      unitSymbols,
    };
  }, []);

  const getNodeById = useCallback(
    (id: string) => baseCatalog.nodes.find((n) => n.id === id),
    [baseCatalog.nodes]
  );
  const getProductById = useCallback(
    (id: string) => baseCatalog.products.find((p) => p.id === id),
    [baseCatalog.products]
  );
  const getConceptById = useCallback(
    (id: string) => baseCatalog.concepts.find((c) => c.id === id),
    [baseCatalog.concepts]
  );
  const getSectionMeta = useCallback(
    (_id: PageSectionId, fallbackTitle: string, fallbackDesc = '') => ({
      title: fallbackTitle,
      description: fallbackDesc,
      visible: true,
    }),
    []
  );

  const value: ContentContextValue = useMemo(
    () => ({
      catalog: baseCatalog,
      overrides: emptyOverrides,
      hasCustomOverrides: false,
      getNodeById,
      getProductById,
      getConceptById,
      getSectionMeta,
      canUseDevEditor: false,
      isEditorUnlocked: false,
      toggleEditorMode: noop,
      lockEditor: noop,
      saving: false,
      saveError: null,
      saveOverrides: noopAsync,
      resetOverrides: noopAsync,
      exportYamlBundle: () => '',
      unitEditor: { open: false, mode: 'create' },
      openAddUnitModal: noop,
      openAddUnitModalAtCell: noop,
      openEditUnitModal: noop,
      closeUnitEditor: noop,
      pickingMapPosition: false,
      pickingTargetUnitId: null,
      startMapPositionPick: noop,
      cancelMapPositionPick: noop,
      applyPickedMapPosition: noop,
      applyPickedMapCell: noop,
      moveUnitToGridCell: noopAsync,
      sectionEditor: { open: false, tab: 'sections' },
      openSectionEditor: noop,
      closeSectionEditor: noop,
    }),
    [baseCatalog, emptyOverrides, getNodeById, getProductById, getConceptById, getSectionMeta]
  );

  return <ContentContext.Provider value={value}>{children}</ContentContext.Provider>;
}

export function ContentProvider({ children }: { children: ReactNode }) {
  if (import.meta.env.DEV && LazyDevContentProvider && isLocalDevEditorHost()) {
    const fallback = <ReadOnlyContentProvider>{children}</ReadOnlyContentProvider>;
    return (
      <DevProviderBoundary fallback={fallback}>
        <Suspense fallback={fallback}>
          <LazyDevContentProvider>{children}</LazyDevContentProvider>
        </Suspense>
      </DevProviderBoundary>
    );
  }

  return <ReadOnlyContentProvider>{children}</ReadOnlyContentProvider>;
}

export function useContent(): ContentContextValue {
  const ctx = useContext(ContentContext);
  if (!ctx) {
    throw new Error('useContent must be used inside ContentProvider');
  }
  return ctx;
}
