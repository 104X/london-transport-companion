import { Badge } from "@/components/ui/badge";
import type { LineStatusEntry } from "@/types/app";

export function StatusBadge({ status }: { status: LineStatusEntry["statusClass"] }) {
  return <Badge tone={status === "good" ? "good" : status === "warning" ? "warning" : status === "danger" ? "danger" : "info"} />;
}
