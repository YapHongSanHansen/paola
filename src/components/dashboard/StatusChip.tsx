import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { Score } from "@/lib/chadbuddy/viewModel";

const STATUS_STYLES: Record<Score["status"], string> = {
  healthy: "text-(--good) border-(--good)/30",
  watch: "text-(--warning) border-(--warning)/30",
  silent: "text-(--serious) border-(--serious)/35 bg-(--serious)/10",
  decaying: "text-(--critical) border-(--critical)/35 bg-(--critical)/10",
};

export function StatusChip({ status }: { status: Score["status"] }) {
  return (
    <Badge
      variant="outline"
      className={cn(
        "gap-1.5 font-mono text-[9.5px] tracking-[0.12em] uppercase",
        STATUS_STYLES[status]
      )}
    >
      <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
      {status}
    </Badge>
  );
}
