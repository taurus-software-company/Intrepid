import { Chip } from "@/ui/Chip";
import type { PolicyStatus } from "@/types/ipc";

interface PolicyChipProps {
  status: PolicyStatus | null;
  onClick: () => void;
}

const MODE_LABELS: Record<PolicyStatus["mode"], string> = {
  soft: "Soft",
  guard: "Guard",
  strict: "Strict",
};

export function PolicyChip({ status, onClick }: PolicyChipProps) {
  if (!status) {
    return <Chip tone="neutral">Brave only · Loading</Chip>;
  }

  const tone = !status.braveInstalled
    ? "warning"
    : status.mode === "guard" || status.mode === "strict"
      ? "success"
      : "neutral";

  return (
    <Chip tone={tone} onClick={onClick}>
      Brave only · {MODE_LABELS[status.mode]}
    </Chip>
  );
}
