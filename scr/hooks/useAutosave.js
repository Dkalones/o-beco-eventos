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
  const queueRef = useRef(Promise.resolve());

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
    const saveSnapshot = saveRef.current;
    const timer = setTimeout(() => {
      queueRef.current = queueRef.current
        .catch(() => undefined)
        .then(async () => {
          let lastError;
          for (let attempt = 0; attempt < 3; attempt += 1) {
            try {
              await saveSnapshot(value);
              if (version === versionRef.current) setStatus("saved");
              return;
            } catch (error) {
              lastError = error;
              if (attempt < 2) await new Promise((resolve) => setTimeout(resolve, 500 * (attempt + 1)));
            }
          }
          if (version === versionRef.current) setStatus("error");
          throw lastError;
        })
        .catch(() => undefined);
    }, delay);

    return () => clearTimeout(timer);
  }, [enabled, value, delay]);

  return status;
}

export function AutoSaveStatus({ status }) {
  const labels = {
    saving: "Salvando na nuvem…",
    saved: "Alterações salvas na nuvem",
    error: "Falha ao salvar. Faça uma alteração para tentar novamente.",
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
