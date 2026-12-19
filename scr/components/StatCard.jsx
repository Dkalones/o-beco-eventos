import { cn } from "@/lib/utils";

export default function StatCard({ label, value, hint, icon: Icon, accent = false, className }) {
  return (
    <div
      className={cn(
        "surface relative overflow-hidden p-4 md:p-5",
        accent && "border-transparent text-white",
        className,
      )}
      style={
        accent
          ? { background: "linear-gradient(135deg, #2563EB 0%, #1D4ED8 60%, #1E3A8A 100%)" }
          : undefined
      }
    >
      {accent && (
        <span className="pointer-events-none absolute -right-6 -top-8 h-24 w-24 rounded-full bg-[#A3E635]/25 blur-xl" />
      )}
      <div className="relative flex items-start justify-between gap-2">
        <p
          className={cn(
            "text-[11px] font-semibold uppercase tracking-[0.12em]",
            accent ? "text-white/75" : "text-muted-foreground",
          )}
        >
          {label}
        </p>
        {Icon ? (
          <Icon
            className={cn("h-4 w-4 shrink-0", accent ? "text-[#D9F99D]" : "text-muted-foreground/60")}
            strokeWidth={1.7}
          />
        ) : null}
      </div>
      <p className={cn("num relative mt-3 text-[25px] leading-none md:text-[29px]", accent && "text-white")}>
        {value}
      </p>
      {hint ? (
        <p className={cn("relative mt-2 text-[12px]", accent ? "text-white/70" : "text-muted-foreground")}>
          {hint}
        </p>
      ) : null}
    </div>
  );
}