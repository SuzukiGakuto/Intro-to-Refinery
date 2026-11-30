/**
 * Dev-only ContentProvider implementation (relocated under src/dev/).
 * Production builds exclude src/dev/ via import.meta.env.DEV and Vite stripDevEditorModules().
 */
import { useCallback, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { stringify as stringifyYaml } from 'yaml';
import {
  concepts as baseConcepts,
  edges as baseEdges,
  nodes as baseNodes,
  products as baseProducts,
} from '../data';
import type { EditorOverrides, GridCell, PageSectionId } from '../types/data';
import {
  cellToPosition,
  createEmptyOverrides,
  mergeCatalog,
  moveUnitToCell,
  positionToCell,
  sanitizeOverrides,
} from './editorContent';
import {
  ContentContext,
  type ContentContextValue,
  type SectionEditorState,
  type SectionEditorTab,
  type UnitEditorState,
} from '../context/ContentContext';

const DEV_OVERRIDES_STORAGE_KEY = 'refinery-dev-editor-overrides-v1';

function loadDevOverrides(): EditorOverrides {
  try {
    const raw = window.localStorage.getItem(DEV_OVERRIDES_STORAGE_KEY);
    if (!raw) return createEmptyOverrides();
    return sanitizeOverrides(JSON.parse(raw));
  } catch {
    return createEmptyOverrides();
  }
}

export default function DevContentProvider({ children }: { children: ReactNode }) {
  const [overrides, setOverrides] = useState<EditorOverrides>(() => loadDevOverrides());
  const [isEditorUnlocked, setIsEditorUnlocked] = useState(false);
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

  const lockEditor = useCallback(() => {
    setIsEditorUnlocked(false);
    setUnitEditor({ open: false, mode: 'create' });
    setSectionEditor({ open: false, tab: 'sections' });
    setPickingMapPosition(false);
    setPickingTargetUnitId(null);
  }, []);

  const toggleEditorMode = useCallback(() => {
    setIsEditorUnlocked((prev) => {
      if (prev) {
        setUnitEditor({ open: false, mode: 'create' });
        setSectionEditor({ open: false, tab: 'sections' });
        setPickingMapPosition(false);
        setPickingTargetUnitId(null);
      }
      return !prev;
    });
  }, []);

  const saveOverrides = useCallback(async (next: EditorOverrides): Promise<boolean> => {
    setSaving(true);
    setSaveError(null);
    try {
      const sanitized = sanitizeOverrides(next);
      sanitized.updatedAt = new Date().toISOString();
      window.localStorage.setItem(DEV_OVERRIDES_STORAGE_KEY, JSON.stringify(sanitized));
      setOverrides(sanitized);
      return true;
    } catch {
      setSaveError('ローカルストレージへの保存に失敗しました。');
      return false;
    } finally {
      setSaving(false);
    }
  }, []);

  const resetOverrides = useCallback(async (): Promise<boolean> => {
    setSaving(true);
    setSaveError(null);
    try {
      window.localStorage.removeItem(DEV_OVERRIDES_STORAGE_KEY);
      setOverrides(createEmptyOverrides());
      return true;
    } catch {
      setSaveError('リセットに失敗しました。');
      return false;
    } finally {
      setSaving(false);
    }
  }, []);

  const exportYamlBundle = useCallback((): string => {
    const sections = [
      '# === data/nodes.yaml ===',
      stringifyYaml({ nodes: catalog.nodes }),
      '# === data/edges.yaml ===',
      stringifyYaml({ edges: catalog.edges }),
      '# === data/products.yaml ===',
      stringifyYaml({ products: catalog.products }),
      '# === data/concepts.yaml ===',
      stringifyYaml({ concepts: catalog.concepts }),
    ];
    return sections.join('\n');
  }, [catalog]);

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
    canUseDevEditor: true,
    isEditorUnlocked,
    toggleEditorMode,
    lockEditor,
    saving,
    saveError,
    saveOverrides,
    resetOverrides,
    exportYamlBundle,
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
