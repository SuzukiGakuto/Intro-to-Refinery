import { type Dispatch, type SetStateAction, useCallback, useEffect, useMemo, useState } from 'react';
import { crudes, getCrudeById } from '../data';
import { getDefaultCutBoundaries, type CutBoundarySet } from '../domain/engineering/distillationExplorer';
import type { KnobItem } from '../types/data';
import type { LocationState } from './appState';
import { trackEvent } from './model';
import { buildCrudeUrl, type CrudeMode, parseCrudeQueryState, type RouteMatch } from './router';

interface UseCrudeExplorerStateParams {
  route: RouteMatch;
  search: string;
  knob: KnobItem;
  setLocationState: Dispatch<SetStateAction<LocationState>>;
}

export function useCrudeExplorerState({
  route,
  search,
  knob,
  setLocationState,
}: UseCrudeExplorerStateParams) {
  const defaults = useMemo(() => getDefaultCutBoundaries(knob), [knob]);
  const validCrudeIds = useMemo(() => new Set(crudes.map((c) => c.id)), []);
  const maxDieselC = useMemo(() => {
    const c = crudes[0];
    return c && c.cuts.length > 0 ? c.cuts[c.cuts.length - 1].end_c : knob.atm_end_c;
  }, [knob.atm_end_c]);

  const bounds = useMemo(
    () => ({
      gasEndC: knob.gas_end_c,
      keroMin: knob.range.min,
      keroMax: knob.range.max,
      maxDieselC,
      defaults: {
        naphthaEndC: defaults.naphthaEndC,
        keroEndC: defaults.keroEndC,
        dieselEndC: defaults.dieselEndC,
      },
    }),
    [knob.gas_end_c, knob.range.min, knob.range.max, maxDieselC, defaults]
  );

  const crudeQuery = useMemo(
    () => (route.kind === 'crude' ? parseCrudeQueryState(search, validCrudeIds, bounds) : null),
    [route.kind, search, validCrudeIds, bounds]
  );

  const [selectedCrudeId, setSelectedCrudeId] = useState<string>(
    () => crudeQuery?.crudeId ?? 'wti-light'
  );
  const [compareCrudeId, setCompareCrudeId] = useState<string>(
    () => crudeQuery?.compareCrudeId ?? (crudeQuery?.crudeId === 'arab-heavy' ? 'wti-light' : 'arab-heavy')
  );
  const [crudeMode, setCrudeMode] = useState<CrudeMode>(() => crudeQuery?.mode ?? 'overview');
  const [naphthaEndC, setNaphthaEndC] = useState<number>(
    () => crudeQuery?.naphthaEndC ?? defaults.naphthaEndC
  );
  const [keroEndPoint, setKeroEndPoint] = useState<number>(
    () => crudeQuery?.keroEndC ?? defaults.keroEndC
  );
  const [dieselEndC, setDieselEndC] = useState<number>(
    () => crudeQuery?.dieselEndC ?? defaults.dieselEndC
  );
  const [learnOpen, setLearnOpen] = useState<boolean>(() => crudeQuery?.learn ?? false);

  useEffect(() => {
    if (route.kind !== 'crude' || !crudeQuery) return;
    if (crudeQuery.crudeId) setSelectedCrudeId(crudeQuery.crudeId);
    if (crudeQuery.compareCrudeId) setCompareCrudeId(crudeQuery.compareCrudeId);
    if (crudeQuery.mode) setCrudeMode(crudeQuery.mode);
    else if (!search.includes('mode=')) setCrudeMode('overview');
    if (crudeQuery.naphthaEndC !== null) setNaphthaEndC(crudeQuery.naphthaEndC);
    if (crudeQuery.keroEndC !== null) setKeroEndPoint(crudeQuery.keroEndC);
    if (crudeQuery.dieselEndC !== null) setDieselEndC(crudeQuery.dieselEndC);
    setLearnOpen(crudeQuery.learn);
  }, [route.kind, crudeQuery, search]);

  const syncCrudeUrl = useCallback(
    (
      next: {
        crudeId?: string;
        compareCrudeId?: string;
        mode?: CrudeMode;
        naphthaEndC?: number;
        keroEndC?: number;
        dieselEndC?: number;
        learn?: boolean;
      },
      replace = false
    ) => {
      if (route.kind !== 'crude') return;
      const nextUrl = buildCrudeUrl({
        crudeId: next.crudeId ?? selectedCrudeId,
        compareCrudeId: next.compareCrudeId ?? compareCrudeId,
        mode: next.mode ?? crudeMode,
        naphthaEndC: next.naphthaEndC ?? naphthaEndC,
        keroEndC: next.keroEndC ?? keroEndPoint,
        dieselEndC: next.dieselEndC ?? dieselEndC,
        learn: next.learn ?? learnOpen,
        defaults: bounds.defaults,
      });
      const qIdx = nextUrl.indexOf('?');
      const nextSearch = qIdx === -1 ? '' : nextUrl.slice(qIdx);
      if (`${window.location.pathname}${window.location.search}` !== nextUrl) {
        if (replace) window.history.replaceState({}, '', nextUrl);
        else window.history.pushState({}, '', nextUrl);
      }
      setLocationState({ pathname: '/crude/', search: nextSearch });
    },
    [
      route.kind,
      selectedCrudeId,
      compareCrudeId,
      crudeMode,
      naphthaEndC,
      keroEndPoint,
      dieselEndC,
      learnOpen,
      bounds.defaults,
      setLocationState,
    ]
  );

  const selectedCrude = useMemo(
    () => getCrudeById(selectedCrudeId) ?? crudes[0],
    [selectedCrudeId]
  );

  const handleSelectCrude = useCallback(
    (id: string) => {
      setSelectedCrudeId(id);
      trackEvent('crude_changed', { crude: id });
      syncCrudeUrl({ crudeId: id });
    },
    [syncCrudeUrl]
  );

  const handleSelectCompareCrude = useCallback(
    (id: string) => {
      setCompareCrudeId(id);
      syncCrudeUrl({ compareCrudeId: id });
    },
    [syncCrudeUrl]
  );

  const handleChangeCrudeMode = useCallback(
    (mode: CrudeMode) => {
      setCrudeMode(mode);
      syncCrudeUrl({ mode });
    },
    [syncCrudeUrl]
  );

  const handleChangeKeroEndPoint = useCallback(
    (val: number) => {
      setKeroEndPoint(val);
      trackEvent('slider_changed', { knob: 'kero_end_point', value: val });
      syncCrudeUrl({ keroEndC: val }, true);
    },
    [syncCrudeUrl]
  );

  const handleChangeCutBoundaries = useCallback(
    (next: CutBoundarySet) => {
      setNaphthaEndC(next.naphthaEndC);
      setKeroEndPoint(next.keroEndC);
      setDieselEndC(next.dieselEndC);
      trackEvent('slider_changed', { knob: 'kero_end_point', value: next.keroEndC });
      syncCrudeUrl(
        {
          naphthaEndC: next.naphthaEndC,
          keroEndC: next.keroEndC,
          dieselEndC: next.dieselEndC,
        },
        true
      );
    },
    [syncCrudeUrl]
  );

  const handleToggleLearn = useCallback(() => {
    const next = !learnOpen;
    setLearnOpen(next);
    syncCrudeUrl({ learn: next });
  }, [learnOpen, syncCrudeUrl]);

  const handleResetCuts = useCallback(() => {
    setNaphthaEndC(defaults.naphthaEndC);
    setKeroEndPoint(defaults.keroEndC);
    setDieselEndC(defaults.dieselEndC);
    syncCrudeUrl(
      {
        naphthaEndC: defaults.naphthaEndC,
        keroEndC: defaults.keroEndC,
        dieselEndC: defaults.dieselEndC,
      },
      false
    );
  }, [defaults, syncCrudeUrl]);

  const cutBoundaries: CutBoundarySet = useMemo(
    () => ({
      gasEndC: defaults.gasEndC,
      naphthaEndC,
      keroEndC: keroEndPoint,
      dieselEndC,
    }),
    [defaults.gasEndC, naphthaEndC, keroEndPoint, dieselEndC]
  );

  return {
    selectedCrude,
    compareCrudeId,
    crudeMode,
    cutBoundaries,
    keroEndPoint,
    learnOpen,
    hadInvalidCrudeQuery: crudeQuery?.hadInvalidParam ?? false,
    handleSelectCrude,
    handleSelectCompareCrude,
    handleChangeCrudeMode,
    handleChangeKeroEndPoint,
    handleChangeCutBoundaries,
    handleToggleLearn,
    handleResetCuts,
  };
}
