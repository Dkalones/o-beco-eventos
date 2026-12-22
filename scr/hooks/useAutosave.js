import { useEffect, useRef, useState } from "react";

/**
 * Debounced cloud autosave for existing records.
 * New records intentionally remain on explicit submit so incomplete drafts
 * never become real rows in D1.
 */
export function useAutosave({ enabled, value, save, delay = 900 }) {
  const [status, setStatus] = useState("saved");
  const saveRef = useRef(save);
  const previousRef = useRef(null);
  const versionRef = useRef(0);

  saveRef.current = save;

  useEffect(() => {
    if (!enabled) {
      previousRef.current = null;
      setStatus("saved");
      return;
    }

    const snapshot = JSON.stringify(value);
    if (previousRef.current === null) {
      previousRef.current = snapshot;
      return;
    }
    if (previousRef.current === snapshot) return;
    previousRef.current = snapshot;

    const version = ++versionRef.current;
    setStatus("saving");
    const timer = setTimeout(async () => {
      try {
        await saveRef.current(value);
        if (version === versionRef.current) setStatus("saved");
      } catch (error) {
        if (version === versionRef.current) setStatus("error");
      }
    }, delay);

    return () => clearTimeout(timer);
  }, [enabled, value, delay]);

  return status;
}

export function AutoSaveStatus({ status }) {
  const labels = {
    saving: "Salvando na nuvem…",
    saved: "Alterações salvas na nuvem",
    error: "Falha ao salvar. Tente novamente.",
  };
  const colors = {
    saving: "text-[#2563EB]",
    saved: "text-[#15803D]",
    error: "text-[#DC2626]",
  };
  return (
    <span role="status" aria-live="polite" className={`text-[11px] font-medium ${colors[status] || colors.saved}`}>
      {labels[status] || labels.saved}
    </span>
  );
}
