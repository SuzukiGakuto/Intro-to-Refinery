import { type Dispatch, type MutableRefObject, type SetStateAction, useCallback, useEffect, useMemo, useState } from 'react';
import type { NodeItem, ProductItem } from '../types/data';
import type { LocationState } from './appState';
import { trackEvent } from './model';
import { buildMapUrl, parseMapQueryState, type RouteMatch } from './router';

interface UseMapExplorerStateParams {
  catalog: {
    nodes: NodeItem[];
    products: ProductItem[];
  };
  route: RouteMatch;
  search: string;
  panelDockedRef: MutableRefObject<boolean>;
  setLocationState: Dispatch<SetStateAction<LocationState>>;
  setInspectorOpen: Dispatch<SetStateAction<boolean>>;
}

export function useMapExplorerState({
  catalog,
  route,
  search,
  panelDockedRef,
  setLocationState,
  setInspectorOpen,
}: UseMapExplorerStateParams) {
  const [selectedHomeUnitId, setSelectedHomeUnitId] = useState<string | null>(null);

  const l1NodeIds = useMemo(
    () => new Set(catalog.nodes.filter((n) => n.layer === 'L1').map((n) => n.id)),
    [catalog.nodes]
  );
  const validProductIds = useMemo(
    () => new Set(catalog.products.map((p) => p.id)),
    [catalog.products]
  );

  const mapQuery = useMemo(
    () =>
      route.kind === 'map'
        ? parseMapQueryState(search, validProductIds, l1NodeIds)
        : { productId: null, unitId: null, hadInvalidProduct: false, hadInvalidUnit: false },
    [route.kind, search, validProductIds, l1NodeIds]
  );

  const activeMapUnitId = route.kind === 'map' ? mapQuery.unitId : selectedHomeUnitId;

  useEffect(() => {
    if (route.kind === 'map' && mapQuery.unitId) {
      setInspectorOpen(true);
    }
  }, [route.kind, mapQuery.unitId, setInspectorOpen]);

  const pushMapUrl = useCallback(
    (nextProductId: string | null, nextUnitId: string | null) => {
      const nextUrl = buildMapUrl({ productId: nextProductId, unitId: nextUnitId });
      const qIdx = nextUrl.indexOf('?');
      const nextSearch = qIdx === -1 ? '' : nextUrl.slice(qIdx);
      if (`${window.location.pathname}${window.location.search}` !== nextUrl) {
        window.history.pushState({}, '', nextUrl);
      }
      setLocationState({ pathname: '/map/', search: nextSearch });
    },
    [setLocationState]
  );

  const handleSelectMapUnit = useCallback(
    (unitId: string) => {
      if (route.kind === 'map') pushMapUrl(mapQuery.productId, unitId);
      else setSelectedHomeUnitId(unitId);
      setInspectorOpen(true);
    },
    [route.kind, mapQuery.productId, pushMapUrl, setInspectorOpen]
  );

  const handleSelectMapProduct = useCallback(
    (productId: string | null) => {
      pushMapUrl(productId, mapQuery.unitId);
      if (productId) trackEvent('route_selected', { product: productId });
    },
    [mapQuery.unitId, pushMapUrl]
  );

  const handleClearMapUnit = useCallback(() => {
    if (route.kind === 'map') {
      pushMapUrl(mapQuery.productId, null);
    } else {
      setSelectedHomeUnitId(null);
    }
    if (!panelDockedRef.current) setInspectorOpen(false);
  }, [route.kind, mapQuery.productId, pushMapUrl, panelDockedRef, setInspectorOpen]);

  const handleResetMapSelection = useCallback(() => {
    pushMapUrl(null, null);
    if (!panelDockedRef.current) setInspectorOpen(false);
  }, [pushMapUrl, panelDockedRef, setInspectorOpen]);

  return {
    mapQuery,
    activeMapUnitId,
    resetHomeUnitSelection: useCallback(() => setSelectedHomeUnitId(null), []),
    handleSelectMapUnit,
    handleSelectMapProduct,
    handleClearMapUnit,
    handleResetMapSelection,
  };
}
