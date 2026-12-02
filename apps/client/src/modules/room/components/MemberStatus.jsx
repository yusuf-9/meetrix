import { Users } from "lucide-react";
import useStore from "../../../store";
import { cn } from "../../../lib/cn";
import { Tooltip } from "../../../components/ui/Tooltip";

export function MemberStatus({ className }) {
  const { members, user } = useStore();

  const activeIds = new Set(
    members.filter((member) => member.joinedCall && member.connected).map((member) => member.id),
  );
  if (user?.id) activeIds.add(user.id);

  const total = Math.max(members.length, activeIds.size);
  if (total === 0) return null;

  const active = Math.min(activeIds.size, total);
  const onlineNotInCall = members.filter(
    (member) => member.connected && !member.joinedCall && member.id !== user?.id,
  ).length;
  const online = Math.min(onlineNotInCall, total - active);
  const offline = Math.max(total - active - online, 0);
  const inactive = total - active;

  const dotTone = active > 0 ? "bg-success" : online > 0 ? "bg-warning-strong" : "bg-muted";

  const details = [
    `${total} ${total === 1 ? "participant" : "participants"}`,
    `${active} active`,
    ...(inactive > 0 ? [`${inactive} inactive`] : []),
    ...(offline > 0 ? [`${offline} offline`] : []),
  ].join(" · ");

  return (
    <Tooltip label={details} side="top">
      <div
        role="status"
        aria-label={details}
        className={cn(
          "flex items-center gap-1.5 rounded-full border border-white/10 bg-canvas/60 px-2.5 py-1.5",
          className,
        )}
      >
        <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
          {active > 0 && (
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success opacity-50" />
          )}
          <span className={cn("relative inline-flex h-2 w-2 rounded-full", dotTone)} />
        </span>
        <Users className="h-3.5 w-3.5 text-muted" />
        <span className="text-xs font-semibold text-foreground">{total}</span>
        <span className="hidden text-[11px] text-muted sm:inline">· {active} active</span>
      </div>
    </Tooltip>
  );
}
