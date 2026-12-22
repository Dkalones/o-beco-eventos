import { createElement, useEffect, useRef, useState } from "react";

/**
 * Debounced cloud autosave for existing records.
 * Pending edits are flushed when the editor closes or unmounts.
 * New records intentionally remain on explicit submit so incomplete drafts
 * never become real rows in D1.
 */
export function useAutosave({ enabled, value, save, delay = 900 }) {
  const [status, setStatus] = useState("saved");
  const saveRef = useRef(save);
  const previousRef = useRef(null);
  const versionRef = useRef(0);
  const queueRef = useRef(Promise.resolve());
  const timerRef = useRef(null);
  const pendingRef = useRef(null);
  const enqueueSaveRef = useRef(null);

  saveRef.current = save;

  enqueueSaveRef.current = (pending) => {
    queueRef.current = queueRef.current
      .catch(() => undefined)
      .then(async () => {
        let lastError;
        for (let attempt = 0; attempt < 3; attempt += 1) {
          try {
            await pending.save(pending.value);
            if (pending.version === versionRef.current) setStatus("saved");
            return;
          } catch (error) {
            lastError = error;
            if (attempt < 2) {
              await new Promise((resolve) => setTimeout(resolve, 500 * (attempt + 1)));
            }
          }
        }
        if (pending.version === versionRef.current) setStatus("error");
        throw lastError;
      })
      .catch(() => undefined);
  };

  useEffect(() => {
    if (!enabled) {
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = null;
      if (pendingRef.current) {
        enqueueSaveRef.current(pendingRef.current);
        pendingRef.current = null;
      }
      previousRef.current = null;
      if (!pendingRef.current) setStatus("saved");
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
    pendingRef.current = {
      value,
      version,
      save: saveRef.current,
    };

    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      const pending = pendingRef.current;
      pendingRef.current = null;
      if (pending) enqueueSaveRef.current(pending);
    }, delay);
  }, [enabled, value, delay]);

  useEffect(() => () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = null;
    if (pendingRef.current) {
      enqueueSaveRef.current(pendingRef.current);
      pendingRef.current = null;
    }
  }, []);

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
  return createElement(
    "span",
    {
      role: "status",
      "aria-live": "polite",
      className: `text-[11px] font-medium ${colors[status] || colors.saved}`,
    },
    labels[status] || labels.saved,
  );
}
