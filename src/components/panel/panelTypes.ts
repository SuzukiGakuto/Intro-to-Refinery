import type { CrudeItem, Lang } from '../../types/data';

export interface ExplanationContext {
  lang: Lang;
  engineerMode: boolean;
  selectedCrude: CrudeItem;
  keroEndPoint: number;
  selectedMapUnitId: string | null;
  routeStepIndex: number;
  onChangeRouteStep: (idx: number) => void;
  onNavigate: (path: string) => void;
}
