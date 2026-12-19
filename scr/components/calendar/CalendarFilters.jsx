import { Check } from "lucide-react";
import { STATUS, STATUS_KEYS } from "@/lib/booking";

function FilterCheck({ checked, color, label, onToggle }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className="flex w-full items-center gap-2 rounded-lg px-1.5 py-1 text-left transition-colors hover:bg-secondary"
    >
      <span
        className="flex h-4 w-4 shrink-0 items-center justify-center rounded-[5px] border transition-colors"
        style={{ background: checked ? color : "transparent", borderColor: color }}
      >
        {checked ? <Check className="h-3 w-3 text-white" strokeWidth={3.2} /> : null}
      </span>
      <span
        className={
          checked
            ? "truncate text-[12.5px] font-medium text-foreground"
            : "truncate text-[12.5px] text-muted-foreground line-through"
        }
      >
        {label}
      </span>
    </button>
  );
}

export default function CalendarFilters({
  spaces,
  hiddenSpaces,
  onToggleSpace,
  hiddenStatuses,
  onToggleStatus,
}) {
  return (
    <aside className="surface h-fit p-4">
      <p className="eyebrow">Filtrar por espaço</p>
      <div className="mt-2 space-y-0.5">
        {spaces.length === 0 ? (
          <p className="px-1.5 py-1 text-[12px] text-muted-foreground">Nenhum espaço cadastrado.</p>
        ) : (
          spaces.map((space) => (
            <FilterCheck
              key={space.id}
              checked={!hiddenSpaces[space.id]}
              color={space.color || "#2563EB"}
              label={space.name}
              onToggle={() => onToggleSpace(space.id)}
            />
          ))
        )}
      </div>

      <p className="eyebrow mt-5">Filtrar por situação</p>
      <div className="mt-2 space-y-0.5">
        {STATUS_KEYS.map((key) => (
          <FilterCheck
            key={key}
            checked={!hiddenStatuses[key]}
            color={STATUS[key].dot}
            label={STATUS[key].label}
            onToggle={() => onToggleStatus(key)}
          />
        ))}
      </div>
    </aside>
  );
}