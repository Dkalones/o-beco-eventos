import { statusMeta } from "@/lib/booking";
import { cn } from "@/lib/utils";

export default function StatusPill({ status, className }) {
  const meta = statusMeta(status);
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold tracking-tight",
        className,
      )}
      style={{ background: meta.chip, color: meta.ink }}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: meta.dot }} />
      {meta.label}
    </span>
  );
}