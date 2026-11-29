"use client";
import { useCallback, useEffect, useState } from "react";
export function useDraft<T>(key: string, initial: T) {
  const [value, setValue] = useState(initial);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem("larmonia-next-draft:" + key);
      if (raw) setValue(JSON.parse(raw) as T);
      setReady(true);
    } catch {
      setError("Não foi possível recuperar o rascunho.");
    }
  }, [key]);
  const save = useCallback(
    (next: T) => {
      setValue(next);
      try {
        sessionStorage.setItem(
          "larmonia-next-draft:" + key,
          JSON.stringify(next),
        );
        setError("");
      } catch {
        setError("Rascunho não salvo. Mantenha esta página aberta.");
      }
    },
    [key],
  );
  const clear = (reset = true) => {
    sessionStorage.removeItem("larmonia-next-draft:" + key);
    if (reset) setValue(initial);
  };
  return { value, save, clear, ready, error };
}
