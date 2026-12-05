import { Avatar, AvatarBadge, AvatarFallback } from "@/components/ui/avatar";
import type { RunnerFriend } from "@/types/paola";

/** A runner's initials on their territory colour, with a green dot while they're running. */
export function RunnerAvatar({
  runner,
  size = "default",
  className,
  showLive = true,
}: {
  runner: RunnerFriend;
  size?: "default" | "sm" | "lg";
  className?: string;
  showLive?: boolean;
}) {
  return (
    <Avatar size={size} className={className}>
      <AvatarFallback
        className="font-bold text-white text-caption group-data-[size=lg]/avatar:text-sm group-data-[size=sm]/avatar:text-[10px]"
        style={{ backgroundColor: runner.color }}
      >
        {runner.initials}
      </AvatarFallback>
      {showLive && runner.status === "running" && (
        <AvatarBadge className="bg-emerald-500" aria-label="Running now" />
      )}
    </Avatar>
  );
}
