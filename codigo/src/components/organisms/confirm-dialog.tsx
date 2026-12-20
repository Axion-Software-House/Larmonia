"use client";
/**
 * Conferência antes de registrar, no modal do padrão novo (09/12/2026).
 *
 * As telas S de estado (S-03, S-07 a S-10) são a vitrine; no uso real elas
 * aparecem aqui, como etapas deste mesmo modal, de acordo com o resultado
 * do envio (src/domain/estado-envio.ts):
 *   sem conexão → S-08 · E-TMP → S-07 · E-PERM → S-03 · E-VER → S-09 ·
 *   E-DUP → S-10 (ação já registrada).
 * Em todos os casos nada é enviado e o rascunho continua guardado; quem
 * chama não muda (title, children, onClose, onConfirm).
 */
import { useEffect, useState, type ReactNode } from "react";
import { Icon } from "@/components/atoms/icon";
import { Modal } from "./modal";
import { classificarErro, type EstadoEnvio } from "@/domain/estado-envio";

type Tone = "blue" | "coral" | "yellow" | "green";
type Fase = "review" | EstadoEnvio;

const HEADS: Record<
  EstadoEnvio,
  { icon: string; tone: Tone; eyebrow: string; title: string; lead: string }
> = {
  offline: {
    icon: "wifi_off",
    tone: "yellow",
    eyebrow: "Conexão",
    title: "Conexão interrompida",
    lead: "O envio não foi confirmado pelo servidor. Seu rascunho continua guardado neste dispositivo.",
  },
  "E-TMP": {
    icon: "error",
    tone: "coral",
    eyebrow: "Falha temporária",
    title: "Não foi possível concluir agora",
    lead: "Houve uma falha temporária no servidor. Nada foi enviado.",
  },
  "E-PERM": {
    icon: "lock",
    tone: "yellow",
    eyebrow: "Acesso",
    title: "Sem permissão para esta ação",
    lead: "Seu perfil não pode concluir este registro, ou o vínculo que dava acesso não está mais vigente. Nada foi enviado.",
  },
  "E-VER": {
    icon: "difference",
    tone: "blue",
    eyebrow: "Conflito de versão",
    title: "Este registro mudou enquanto você editava",
    lead: "Outra pessoa salvou uma versão mais recente. Nada foi sobrescrito: as duas versões estão preservadas.",
  },
  "E-DUP": {
    icon: "check_circle",
    tone: "green",
    eyebrow: "Confirmação",
    title: "Esta ação já estava registrada",
    lead: "A mesma ação já tinha sido processada. Mostramos o resultado original, sem gravar de novo.",
  },
};

function Facts({
  items,
}: {
  items: { icon: string; tone: Tone; label: string; value: ReactNode }[];
}) {
  return (
    <dl className="ds-state-facts">
      {items.map((f) => (
        <div key={f.label} className={`ds-state-fact tone-${f.tone}`}>
          <span className="ds-state-fact-icon" aria-hidden>
            <Icon name={f.icon} size={18} />
          </span>
          <dt>{f.label}</dt>
          <dd>{f.value}</dd>
        </div>
      ))}
    </dl>
  );
}

function useOnline() {
  const [online, setOnline] = useState(true);
  useEffect(() => {
    const sync = () => setOnline(navigator.onLine);
    sync();
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
    return () => {
      window.removeEventListener("online", sync);
      window.removeEventListener("offline", sync);
    };
  }, []);
  return online;
}

export function ConfirmDialog({
  title,
  children,
  onClose,
  onConfirm,
  confirmLabel = "Confirmar registro",
  confirmIcon = "check_circle",
  backLabel = "Voltar à edição",
  backIcon = "edit",
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  confirmLabel?: string;
  confirmIcon?: string;
  /** Quando não há formulário por trás (ex.: Assumir), "Cancelar". */
  backLabel?: string;
  backIcon?: string;
}) {
  const [fase, setFase] = useState<Fase>("review");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [stillOffline, setStillOffline] = useState(false);
  const online = useOnline();

  const confirm = async () => {
    setError("");
    setStillOffline(false);
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      if (fase === "offline") setStillOffline(true);
      setFase("offline");
      return;
    }
    setBusy(true);
    try {
      await onConfirm();
      onClose();
    } catch (e) {
      const estado = classificarErro(e);
      if (estado) setFase(estado);
      else {
        setFase("review");
        setError(e instanceof Error ? e.message : "Não foi possível salvar.");
      }
    } finally {
      setBusy(false);
    }
  };
  const back = () => {
    setFase("review");
    setError("");
  };

  const head =
    fase === "review"
      ? {
          icon: "fact_check",
          tone: "blue" as Tone,
          eyebrow: "Conferência",
          title,
          lead: "Confira os dados antes de confirmar. Nada é enviado até você confirmar.",
        }
      : HEADS[fase];

  const kept = {
    icon: "save",
    tone: "green" as Tone,
    label: "Rascunho",
    value: "Guardado neste dispositivo",
  };
  const notSent = {
    icon: "cloud_off",
    tone: "coral" as Tone,
    label: "Envio",
    value: "Não realizado",
  };

  return (
    <Modal
      icon={head.icon}
      tone={head.tone}
      eyebrow={head.eyebrow}
      title={head.title}
      lead={head.lead}
      onClose={onClose}
      closeLabel="Fechar conferência"
      className={`ds-confirm is-${fase.toLowerCase()}`}
    >
      {fase === "review" && (
        <>
          <div className="dialog-body ds-confirm-list">{children}</div>
          {error && (
            <p className="error ds-confirm-error" role="alert">
              {error}
            </p>
          )}
        </>
      )}

      {fase === "offline" && (
        <>
          <Facts
            items={[
              kept,
              {
                icon: "schedule",
                tone: "yellow",
                label: "Envio",
                value: "Não confirmado",
              },
              online
                ? {
                    icon: "wifi",
                    tone: "blue",
                    label: "Conexão agora",
                    value: "Disponível",
                  }
                : {
                    icon: "wifi_off",
                    tone: "coral",
                    label: "Conexão agora",
                    value: "Sem conexão",
                  },
            ]}
          />
          {stillOffline && !online && (
            <p className="ds-state-status" role="status">
              Ainda sem conexão. Seu rascunho continua guardado.
            </p>
          )}
        </>
      )}

      {fase === "E-TMP" && (
        <Facts
          items={[
            notSent,
            kept,
            {
              icon: "refresh",
              tone: "blue",
              label: "Ao tentar de novo",
              value: "Os dados conferidos são reenviados",
            },
          ]}
        />
      )}

      {fase === "E-PERM" && (
        // Sem botão de pedir acesso: ninguém concede acesso a si mesmo (S-03).
        <Facts
          items={[
            notSent,
            kept,
            {
              icon: "support_agent",
              tone: "blue",
              label: "Quem pode ajudar",
              value: "Coordenação do núcleo ou suporte técnico",
            },
          ]}
        />
      )}

      {fase === "E-VER" && (
        <>
          <div className="ds-state-compare">
            <div className="ds-state-fact tone-blue">
              <span className="ds-state-fact-icon" aria-hidden>
                <Icon name="history" size={18} />
              </span>
              <strong>Versão atual</strong>
              <p>Salva por outra pessoa. Fica no histórico do registro.</p>
            </div>
            <div className="ds-state-fact tone-yellow">
              <span className="ds-state-fact-icon" aria-hidden>
                <Icon name="edit_note" size={18} />
              </span>
              <strong>Seu rascunho</strong>
              <p>Não enviado. Continua guardado neste dispositivo.</p>
            </div>
          </div>
          <ol className="ds-state-steps">
            <li>Abra a versão atual e leia o que mudou.</li>
            <li>Reaplique os seus ajustes sobre ela.</li>
            <li>Confira e confirme de novo.</li>
          </ol>
        </>
      )}

      {fase === "E-DUP" && (
        <Facts
          items={[
            {
              icon: "flag",
              tone: "green",
              label: "Situação",
              value: "Registrado anteriormente",
            },
            {
              icon: "block",
              tone: "blue",
              label: "Gravação nova",
              value: "Não feita",
            },
          ]}
        />
      )}

      {fase !== "review" && fase !== "offline" && (
        <p className="ds-state-code">
          <Icon name="tag" size={16} />
          Código {fase}
        </p>
      )}

      <div className="ds-confirm-actions">
        {fase === "review" && (
          <>
            <button type="button" className="ds-confirm-btn" onClick={onClose}>
              <Icon name={backIcon} size={18} />
              {backLabel}
            </button>
            <button
              type="button"
              className="ds-confirm-btn is-primary"
              disabled={busy}
              onClick={confirm}
            >
              <Icon name={confirmIcon} size={18} />
              {confirmLabel}
            </button>
          </>
        )}
        {(fase === "offline" || fase === "E-TMP") && (
          <>
            <button type="button" className="ds-confirm-btn" onClick={back}>
              <Icon name="arrow_back" size={18} />
              Voltar à conferência
            </button>
            <button
              type="button"
              className="ds-confirm-btn is-primary"
              disabled={busy}
              onClick={confirm}
            >
              <Icon name={fase === "offline" ? "sync" : "refresh"} size={18} />
              {fase === "offline"
                ? "Tentar enviar de novo"
                : "Tentar novamente"}
            </button>
          </>
        )}
        {fase === "E-PERM" && (
          <button
            type="button"
            className="ds-confirm-btn is-primary"
            onClick={onClose}
          >
            <Icon name="close" size={18} />
            Fechar
          </button>
        )}
        {fase === "E-VER" && (
          <>
            <button type="button" className="ds-confirm-btn" onClick={onClose}>
              <Icon name="edit_note" size={18} />
              Manter rascunho e voltar
            </button>
            <button
              type="button"
              className="ds-confirm-btn is-primary"
              // Recarrega a tela: a versão atual vem do servidor e o
              // rascunho continua guardado (use-draft).
              onClick={() => window.location.reload()}
            >
              <Icon name="visibility" size={18} />
              Abrir versão atual
            </button>
          </>
        )}
        {fase === "E-DUP" && (
          <button
            type="button"
            className="ds-confirm-btn is-primary"
            onClick={onClose}
          >
            <Icon name="check" size={18} />
            Concluir
          </button>
        )}
      </div>
    </Modal>
  );
}
