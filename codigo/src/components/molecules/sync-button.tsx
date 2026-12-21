/**
 * Botão de ícone para sincronizar com o Emusys (menu lateral da Direção e da
 * Coordenação). Só apresentação: o estado e a ação vêm de quem usa
 * (`useSincronizacaoEmusys`). As setas giram enquanto sincroniza; a última
 * sincronização aparece ao passar o mouse e é lida pelo leitor de tela.
 */
import { Icon } from "@/components/atoms/icon";

export type FaseSync =
  | "lendo"
  | "pronto"
  | "carregando"
  | "sucesso"
  | "erro"
  | "inativa";

function descrever(
  fase: FaseSync,
  ultima: string | null,
  aviso: string,
): string {
  const quando = `Última sincronização: ${ultima ?? "ainda não houve"}.`;
  const base =
    fase === "inativa"
      ? "Sincronização com o Emusys inativa neste ambiente."
      : fase === "carregando"
        ? "Sincronizando com o Emusys…"
        : fase === "erro"
          ? `Não foi possível sincronizar agora. Tente de novo. ${quando}`
          : fase === "sucesso"
            ? `Dados atualizados com o Emusys. ${quando}`
            : fase === "lendo"
              ? "Conferindo a sincronização com o Emusys…"
              : `Sincronizar com o Emusys. ${quando}`;
  return aviso ? `${base} ${aviso}` : base;
}

export function SyncButton({
  fase,
  ultima,
  aviso,
  onSync,
}: {
  fase: FaseSync;
  ultima: string | null;
  aviso: string;
  onSync: () => void;
}) {
  const texto = descrever(fase, ultima, aviso);
  const girando = fase === "carregando";
  return (
    <>
      <button
        type="button"
        className={`ds-nav-toggle ds-nav-sync${girando ? " is-girando" : ""}${fase === "erro" ? " is-erro" : ""}`}
        aria-label={texto}
        title={texto}
        aria-busy={girando}
        disabled={fase === "lendo" || girando || fase === "inativa"}
        onClick={onSync}
      >
        <Icon name={fase === "erro" ? "sync_problem" : "sync"} size={20} />
      </button>
      <span className="visually-hidden" role="status" aria-live="polite">
        {fase === "sucesso" || fase === "erro" ? texto : ""}
      </span>
    </>
  );
}
