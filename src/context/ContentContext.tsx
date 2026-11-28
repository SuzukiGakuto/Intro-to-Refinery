import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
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
  cellToPosition,
  createEmptyOverrides,
  mergeCatalog,
  type MergedCatalog,
  moveUnitToCell,
  positionToCell,
  sanitizeOverrides,
} from '../utils/editorContent';

export type AuthSource = 'env' | 'claimed' | 'unclaimed';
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

interface ContentContextValue {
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

  // Auth state (Bearer token stored strictly in React state memory)
  isEditorUnlocked: boolean;
  authSource: AuthSource;
  authLoading: boolean;
  authModalOpen: boolean;
  openAuthModal: () => void;
  closeAuthModal: () => void;
  refreshAuthStatus: () => Promise<void>;
  setupEditorPassword: (password: string) => Promise<{ ok: boolean; error?: string }>;
  loginEditor: (password: string) => Promise<{ ok: boolean; error?: string }>;
  lockEditor: () => void;

  // Persistence mutations
  saving: boolean;
  saveError: string | null;
  saveOverrides: (next: EditorOverrides) => Promise<boolean>;
  resetOverrides: () => Promise<boolean>;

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

const ContentContext = createContext<ContentContextValue | null>(null);

export function ContentProvider({ children }: { children: ReactNode }) {
  const [overrides, setOverrides] = useState<EditorOverrides>(() => createEmptyOverrides());
  const [token, setToken] = useState<string | null>(null);
  const [authSource, setAuthSource] = useState<AuthSource>('unclaimed');
  const [authLoading, setAuthLoading] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const [unitEditor, setUnitEditor] = useState<UnitEditorState>({
    open: false,
    mode: 'create',
  });
  const [pickingMapPosition, setPickingMapPosition] = useState(false);
  const [pickingTargetUnitId, setPickingTargetUnitId] = useState<string | null>(null);
  const [sectionEditor, setSectionEditor] = useState<SectionEditorState>({
    open: false,
    tab: 'sections',
  });

  const refreshAuthStatus = useCallback(async () => {
    setAuthLoading(true);
    try {
      const res = await fetch('/api/editor/status');
      if (res.ok) {
        const data = (await res.json()) as { source?: AuthSource };
        if (data.source === 'env' || data.source === 'claimed' || data.source === 'unclaimed') {
          setAuthSource(data.source);
        }
      }
    } catch {
      // Offline / static fallback
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/content')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { overrides?: unknown } | null) => {
        if (!active || !data?.overrides) return;
        setOverrides(sanitizeOverrides(data.overrides));
      })
      .catch(() => {
        // Fallback to baseline YAML if server endpoint is unavailable
      });
    void refreshAuthStatus();
    return () => {
      active = false;
    };
  }, [refreshAuthStatus]);

  const catalog = useMemo(
    () =>
      mergeCatalog(
        {
          nodes: baseNodes,
          edges: baseEdges,
          products: baseProducts,
          concepts: baseConcepts,
        },
        overrides
      ),
    [overrides]
  );

  const hasCustomOverrides = useMemo(() => {
    return (
      overrides.addedNodes.length > 0 ||
      overrides.deletedNodeIds.length > 0 ||
      overrides.addedEdges.length > 0 ||
      overrides.deletedEdgeIds.length > 0 ||
      Object.keys(overrides.updatedNodes).length > 0 ||
      Object.keys(overrides.unitPositions).length > 0 ||
      Object.keys(overrides.unitSymbols).length > 0 ||
      Object.keys(overrides.sections).length > 0 ||
      Boolean(overrides.sectionOrder) ||
      Boolean(overrides.unitSectionOrder) ||
      Boolean(overrides.unitSectionTitles) ||
      Object.keys(overrides.updatedProducts).length > 0 ||
      Object.keys(overrides.updatedConcepts).length > 0
    );
  }, [overrides]);

  const getNodeById = useCallback(
    (id: string) => catalog.nodes.find((n) => n.id === id),
    [catalog.nodes]
  );

  const getProductById = useCallback(
    (id: string) => catalog.products.find((p) => p.id === id),
    [catalog.products]
  );

  const getConceptById = useCallback(
    (id: string) => catalog.concepts.find((c) => c.id === id),
    [catalog.concepts]
  );

  const getSectionMeta = useCallback(
    (id: PageSectionId, fallbackTitle: string, fallbackDesc = '') => {
      const ov = catalog.sections[id];
      return {
        title: ov?.title?.ja || ov?.title?.en || fallbackTitle,
        description: ov?.description?.ja || ov?.description?.en || fallbackDesc,
        visible: ov?.visible !== false,
      };
    },
    [catalog.sections]
  );

  const openAuthModal = useCallback(() => {
    void refreshAuthStatus();
    setAuthModalOpen(true);
  }, [refreshAuthStatus]);

  const closeAuthModal = useCallback(() => {
    setAuthModalOpen(false);
  }, []);

  const setupEditorPassword = useCallback(async (password: string) => {
    try {
      const res = await fetch('/api/editor/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        return { ok: false, error: data.error || '設定に失敗しました。' };
      }
      setToken(data.token);
      setAuthSource('claimed');
      setAuthModalOpen(false);
      return { ok: true };
    } catch {
      return { ok: false, error: 'サーバーへ接続できませんでした。' };
    }
  }, []);

  const loginEditor = useCallback(async (password: string) => {
    try {
      const res = await fetch('/api/editor/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = (await res.json()) as { token?: string; error?: string; needsSetup?: boolean };
      if (data.needsSetup) {
        setAuthSource('unclaimed');
      }
      if (!res.ok || !data.token) {
        return { ok: false, error: data.error || '認証に失敗しました。' };
      }
      setToken(data.token);
      setAuthModalOpen(false);
      return { ok: true };
    } catch {
      return { ok: false, error: 'サーバーへ接続できませんでした。' };
    }
  }, []);

  const lockEditor = useCallback(() => {
    setToken(null);
    setUnitEditor({ open: false, mode: 'create' });
    setSectionEditor({ open: false, tab: 'sections' });
    setPickingMapPosition(false);
    setPickingTargetUnitId(null);
  }, []);

  const saveOverrides = useCallback(
    async (next: EditorOverrides): Promise<boolean> => {
      if (!token) {
        setSaveError('編集モードのロックを解除してください。');
        setAuthModalOpen(true);
        return false;
      }
      setSaving(true);
      setSaveError(null);
      try {
        const res = await fetch('/api/editor/content', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ overrides: next }),
        });
        const data = (await res.json()) as { overrides?: unknown; error?: string };
        if (res.status === 401) {
          setToken(null);
          setAuthModalOpen(true);
          setSaveError(data.error || 'セッションが切れました。再度ログインしてください。');
          return false;
        }
        if (!res.ok || !data.overrides) {
          setSaveError(data.error || '保存に失敗しました。');
          return false;
        }
        setOverrides(sanitizeOverrides(data.overrides));
        return true;
      } catch {
        setSaveError('保存中に通信エラーが発生しました。');
        return false;
      } finally {
        setSaving(false);
      }
    },
    [token]
  );

  const resetOverrides = useCallback(async (): Promise<boolean> => {
    if (!token) {
      setAuthModalOpen(true);
      return false;
    }
    setSaving(true);
    setSaveError(null);
    try {
      const res = await fetch('/api/editor/reset', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (res.status === 401) {
        setToken(null);
        setAuthModalOpen(true);
        return false;
      }
      if (!res.ok) {
        setSaveError('リセットに失敗しました。');
        return false;
      }
      setOverrides(createEmptyOverrides());
      return true;
    } catch {
      setSaveError('リセット中に通信エラーが発生しました。');
      return false;
    } finally {
      setSaving(false);
    }
  }, [token]);

  const openAddUnitModal = useCallback(() => {
    setPickingMapPosition(false);
    setUnitEditor({ open: true, mode: 'create', draftPosition: null, draftCell: null });
  }, []);

  const openAddUnitModalAtCell = useCallback((cell: GridCell) => {
    setPickingMapPosition(false);
    setUnitEditor({
      open: true,
      mode: 'create',
      draftCell: cell,
      draftPosition: cellToPosition(cell),
    });
  }, []);

  const openEditUnitModal = useCallback((unitId: string) => {
    setPickingMapPosition(false);
    setUnitEditor({ open: true, mode: 'edit', unitId, draftPosition: null, draftCell: null });
  }, []);

  const closeUnitEditor = useCallback(() => {
    setPickingMapPosition(false);
    setPickingTargetUnitId(null);
    setUnitEditor((prev) => ({ ...prev, open: false }));
  }, []);

  const startMapPositionPick = useCallback((unitId: string | null = null) => {
    setPickingTargetUnitId(unitId);
    setPickingMapPosition(true);
    setUnitEditor((prev) => ({ ...prev, open: false }));
  }, []);

  const cancelMapPositionPick = useCallback(() => {
    setPickingMapPosition(false);
    setPickingTargetUnitId(null);
    setUnitEditor((prev) => ({ ...prev, open: true }));
  }, []);

  const applyPickedMapCell = useCallback((cell: GridCell) => {
    setPickingMapPosition(false);
    setPickingTargetUnitId(null);
    setUnitEditor((prev) => ({
      ...prev,
      open: true,
      draftCell: cell,
      draftPosition: cellToPosition(cell),
    }));
  }, []);

  const applyPickedMapPosition = useCallback(
    (x: number, y: number) => {
      applyPickedMapCell(positionToCell({ x, y }));
    },
    [applyPickedMapCell]
  );

  const moveUnitToGridCell = useCallback(
    async (unitId: string, targetCell: GridCell): Promise<boolean> => {
      const l1Nodes = catalog.nodes.filter((n) => n.layer === 'L1');
      const next = moveUnitToCell(overrides, unitId, targetCell, l1Nodes, catalog.unitPositions);
      if (next === overrides) return true;
      return saveOverrides(next);
    },
    [catalog.nodes, catalog.unitPositions, overrides, saveOverrides]
  );

  const openSectionEditor = useCallback(
    (tab: SectionEditorTab = 'sections', targetId?: string) => {
      setSectionEditor({ open: true, tab, targetId });
    },
    []
  );

  const closeSectionEditor = useCallback(() => {
    setSectionEditor((prev) => ({ ...prev, open: false }));
  }, []);

  const value: ContentContextValue = {
    catalog,
    overrides,
    hasCustomOverrides,
    getNodeById,
    getProductById,
    getConceptById,
    getSectionMeta,
    isEditorUnlocked: Boolean(token),
    authSource,
    authLoading,
    authModalOpen,
    openAuthModal,
    closeAuthModal,
    refreshAuthStatus,
    setupEditorPassword,
    loginEditor,
    lockEditor,
    saving,
    saveError,
    saveOverrides,
    resetOverrides,
    unitEditor,
    openAddUnitModal,
    openAddUnitModalAtCell,
    openEditUnitModal,
    closeUnitEditor,
    pickingMapPosition,
    pickingTargetUnitId,
    startMapPositionPick,
    cancelMapPositionPick,
    applyPickedMapPosition,
    applyPickedMapCell,
    moveUnitToGridCell,
    sectionEditor,
    openSectionEditor,
    closeSectionEditor,
  };

  return <ContentContext.Provider value={value}>{children}</ContentContext.Provider>;
}

export function useContent(): ContentContextValue {
  const ctx = useContext(ContentContext);
  if (!ctx) {
    throw new Error('useContent must be used inside ContentProvider');
  }
  return ctx;
}
