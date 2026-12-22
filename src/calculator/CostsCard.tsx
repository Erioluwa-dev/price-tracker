import { formatNaira } from "../money";
import type { Kobo } from "../pricing";
import type { CostRows } from "./costRows";
import type { CalculatorDraft } from "./draft";
import { Card, Row } from "./Row";

export type CostTarget = "costPrice" | "logistics" | "otherCosts" | "caution";

interface CostsCardProps {
  draft: CalculatorDraft;
  rows: CostRows;
  errors: Partial<Record<CostTarget, string>>;
  onOpen: (target: CostTarget) => void;
}

const shown = (kobo: Kobo | null, typed: string): string =>
  kobo === null ? typed : formatNaira(kobo);

export function CostsCard({ draft, rows, errors, onOpen }: CostsCardProps) {
  const batch = draft.batchQuantity.trim();
  const percent = draft.cautionType === "percent" ? draft.cautionPercent.trim() : "";
  return (
    <Card>
      <Row
        label="Cost price"
        value={shown(rows.costPrice, draft.costPrice)}
        error={errors.costPrice}
        onPress={() => onOpen("costPrice")}
      />
      <Row
        label="Logistics"
        detail={batch ? `÷ ${batch}` : undefined}
        value={shown(rows.logisticsPerItem, "Check")}
        error={errors.logistics}
        onPress={() => onOpen("logistics")}
      />
      <Row
        label="Other costs"
        value={shown(rows.otherCosts, "Check")}
        error={errors.otherCosts}
        onPress={() => onOpen("otherCosts")}
      />
      <Row
        label="Caution"
        detail={percent ? `${percent}%` : undefined}
        value={shown(rows.caution, "Check")}
        error={errors.caution}
        onPress={() => onOpen("caution")}
      />
    </Card>
  );
}
