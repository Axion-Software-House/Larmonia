"use client";
import { useState } from "react";
import { usePortal } from "@/infrastructure/portal-provider";
import { data } from "./shared";
import { obj, str, stamp } from "@/domain/records";
export function Evidence({
  recordKey,
  readOnly = false,
}: {
  recordKey: string;
  readOnly?: boolean;
}) {
  const { state, update } = usePortal();
  const [error, setError] = useState("");
  const saved = obj(data(state)["attachment:" + recordKey]);
  return (
    <div className="topic">
      {!readOnly && (
        <label className="field">
          Anexar comprovante ou evidência
          <input
            type="file"
            accept=".pdf,.png,.jpg,.jpeg,.txt"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              if (
                file.size > 2 * 1024 * 1024 ||
                ![
                  "application/pdf",
                  "image/png",
                  "image/jpeg",
                  "text/plain",
                ].includes(file.type)
              ) {
                setError("Use PDF, PNG, JPG ou TXT de até 2 MB.");
                return;
              }
              try {
                const content = await new Promise<string>((resolve, reject) => {
                  const reader = new FileReader();
                  reader.onload = () => resolve(String(reader.result));
                  reader.onerror = reject;
                  reader.readAsDataURL(file);
                });
                update((s) => ({
                  ...s,
                  institutional: {
                    ...data(s),
                    ["attachment:" + recordKey]: {
                      name: file.name,
                      type: file.type,
                      content,
                      at: stamp(),
                      previous: data(s)["attachment:" + recordKey],
                    },
                  },
                }));
                setError("");
              } catch {
                setError("Não foi possível guardar o anexo nesta sessão.");
              }
            }}
          />
        </label>
      )}
      <small>Arquivo guardado somente nesta sessão do navegador.</small>
      {error && <p role="alert">{error}</p>}
      {saved.content ? (
        <p>
          <a href={str(saved.content)} download={str(saved.name)}>
            Baixar {str(saved.name)}
          </a>
        </p>
      ) : null}
    </div>
  );
}
