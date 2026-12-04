import type { CrudeItem, Lang } from '../../types/data';

export interface ExplanationContext {
  lang: Lang;
  engineerMode: boolean;
  selectedCrude: CrudeItem;
  keroEndPoint: number;
  selectedMapUnitId: string | null;
  activeMapProductId?: string | null;
  showQcBranch?: boolean;
  routeStepIndex: number;
  onChangeRouteStep: (idx: number) => void;
  onSelectUnitOnMap?: (unitId: string) => void;
  onSelectProductOnMap?: (productId: string | null) => void;
  onNavigate: (path: string) => void;
}
