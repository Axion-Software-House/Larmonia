/**
 * S-02 · Avisos do portal (fonte única para a tela de Notificações e para o
 * painel do sino no shell). Professor: o que é dele (mesma fonte da P-01 e
 * da P-11, AUD-01); Coordenação: pedidos que aguardam ação dela (fila da
 * C-02); Direção: sem fonte de avisos própria no protótipo (sem inventar).
 * Marcar como lido não resolve a pendência.
 */
import { people, occurrences, personById } from "@/data/catalog";
import { usePortal } from "@/infrastructure/portal-provider";
import { schedule } from "@/domain/selectors";
import { teacherAttention } from "@/domain/responsibility";
import { actor } from "@/domain/support";
import { author, obj, stamp } from "@/domain/records";
import type { Profile } from "@/domain/models";
import { data } from "./shared";

export interface Notice {
  id: string;
  kicker: string;
  name: string;
  meta?: string;
  icon: string;
  tone: "orange" | "blue" | "yellow";
  action: string;
  screen: string;
  params: Record<string, string | undefined>;
}
const teacherIcon = (screen: string, pending: boolean) =>
  screen === "P-04" || screen === "P-10"
    ? (["edit_note", "orange"] as const)
    : screen === "P-09"
      ? (["description", "orange"] as const)
      : screen === "P-08"
        ? (["tune", "yellow"] as const)
        : screen === "P-07"
          ? (["celebration", "yellow"] as const)
          : pending
            ? (["forum", "blue"] as const)
            : (["lightbulb", "blue"] as const);

export function useNotices(profile: Profile): Notice[] {
  const { state } = usePortal();
  if (profile === "professor") {
    // Mesma fonte da P-01 e da P-11: só o que é do professor (AUD-01).
    const rows = schedule(state, occurrences);
    return teacherAttention(state, people, rows, author).map((a) => {
      const [name, ...rest] = a.note.split(" · ");
      const [icon, tone] = teacherIcon(a.screen, a.pending);
      return {
        id: "p:" + a.id,
        kicker: a.title,
        name,
        meta: rest.join(" · "),
        icon,
        tone,
        action: a.pending ? "Resolver" : "Abrir",
        screen: a.screen,
        params: { j: a.person, o: a.occurrence, s: a.support },
      };
    });
  }
  if (profile === "coordenacao")
    // Pedidos que aguardam ação da Coordenação (mesma fila da C-02).
    return state.supports
      .filter((r) => actor(r) === "Ação da coordenação")
      .map((r) => {
        const p = personById(r.person);
        return {
          id: "c:" + r.id,
          kicker: "Pedido de apoio · " + r.state,
          name: p ? p.name + " · " + p.instrument : "Jornada",
          meta: r.kind,
          icon: "forum",
          tone: "blue" as const,
          action: "Analisar",
          screen: "C-03",
          params: { s: r.id },
        };
      });
  // Direção: não há fonte de avisos própria no protótipo (sem inventar).
  return [];
}

/** Leituras dos avisos nesta sessão e a ação de marcar como lido. */
export function useNoticeReads() {
  const { state, update } = usePortal();
  const reads = obj(data(state).notificationReads) as Record<string, string>;
  const markRead = (ids: string[]) =>
    update((s) => {
      const current = obj(data(s).notificationReads);
      const at = stamp();
      return {
        ...s,
        institutional: {
          ...data(s),
          notificationReads: {
            ...current,
            ...Object.fromEntries(ids.map((id) => [id, at])),
          },
        },
      };
    });
  return { reads, markRead };
}
