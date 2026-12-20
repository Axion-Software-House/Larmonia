"use client";
import { profileRequester } from "@/features/institutional/staff-profile";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { people, occurrences } from "@/data/catalog";
import { usePortal } from "@/infrastructure/portal-provider";
import { useLeitura } from "@/infrastructure/api-portal";
import { PortalShell } from "./portal-shell";
import { NotificationsBell } from "@/features/institutional/notifications-bell";
import { ProfessorHome, Students } from "@/features/professor/overview";
import { Journey } from "@/features/professor/journey";
import { TeacherSupport } from "@/features/professor/support";
import { SupportQueue } from "@/features/coordenacao/overview";
import { CoordinationHome } from "@/features/coordenacao/home-view";
import { SupportDetail } from "@/features/coordenacao/support-detail";
import {
  LessonRecord,
  MomentRecord,
  ReportRecord,
} from "@/features/professor/records";
import { TimelineView } from "@/features/professor/timeline-view";
import { IssueView } from "@/features/professor/issue-view";
import { ProfileView } from "@/features/professor/profile-view";
import { EvolutionView } from "@/features/professor/evolution-view";
import { AgendaView } from "@/features/professor/agenda-view";
import { PlanView } from "@/features/professor/plan-view";
import { LearningMap } from "@/features/professor/learning";
import { TeacherExperiences } from "@/features/professor/experience-view";
import { PendingView } from "@/features/professor/pending-view";
import { OrientationsView } from "@/features/professor/orientations-view";
import { Management } from "@/features/coordenacao/management";
import { hrefFor, type RouteParams } from "@/domain/navigation";
import { ExtendedScreen } from "@/features/institutional/screens";
import { systemRequester } from "@/features/institutional/system-screens";
import { LoginScreen, RecoveryScreen } from "@/features/access/access";
import { screenProfile } from "@/domain/areas";
import catalog from "@/data/screen-catalog.json";
const titles: Record<string, string> = {
  "P-01": "Olá!",
  "P-02": "Meus alunos",
  "P-03": "Jornada do aluno",
  "P-06": "Pedido de apoio",
  "P-18": "Agenda",
  "P-19": "Planejar aula",
  "C-01": "Início da coordenação",
  "C-02": "Central de pedidos",
  "C-03": "Análise do pedido",
  "P-04": "Registrar aula",
  "P-05": "Momento Atual",
  "P-07": "Experiências",
  "P-08": "Mapa de nivelamento",
  "P-09": "Relatório semestral",
  "P-10": "Aula de substituição",
  "P-11": "Pendências e rascunhos",
  "P-12": "Orientações",
  "P-13": "Linha do tempo",
  "P-14": "Informar inconsistência",
  "P-15": "Perfil e suporte",
  "P-16": "Evolução da criança",
  "P-17": "Orientações pedagógicas",
  "C-04": "Professores",
  "C-05": "Alunos e jornadas",
  "C-06": "Ciclos e orientações",
  "C-07": "Relatórios",
  "C-08": "Mapas e evolução",
  "C-09": "Experiências",
  "C-10": "Inconsistências",
  "C-11": "Núcleo Singular",
  "C-12": "Recital Larmonia",
  "C-13": "Encontros Musicais",
  "C-14": "Substituições e transições",
  "F-01": "Formação MIL",
};
export function ScreenPage({ screen }: { screen: string }) {
  const q = useSearchParams();
  const router = useRouter();
  const legacyGuidance = screen === "P-17";
  if (legacyGuidance) screen = "P-03";
  const { state, update } = usePortal();
  const sessaoNome = useLeitura<{ nome?: string | null }>("/api/sessao/").dados?.nome;
  const primeiroNome = (sessaoNome || "").trim().split(/\s+/)[0] || "";
  const saudacao = primeiroNome ? `Olá, ${primeiroNome}.` : titles["P-01"];
  const j = q.get("j") || state.person;
  const s = q.get("s") || undefined;
  const occurrence = q.get("o");
  const group = q.get("g");
  useEffect(() => {
    if (!people.some((p) => p.id === j)) return;
    const selected = occurrences.find(
      (o) => o.id === occurrence && o.members.includes(j),
    );
    const selectedGroup = occurrences.find(
      (o) => o.id === group && o.members.includes(j),
    );
    if (
      state.person === j &&
      (!selected || state.occurrence === selected.id) &&
      state.professor.group === (selectedGroup?.id || null)
    )
      return;
    try {
      update((current) => ({
        ...current,
        person: j,
        occurrence: selected?.id || current.occurrence,
        professor: { ...current.professor, group: selectedGroup?.id || null },
      }));
    } catch {}
  }, [
    j,
    occurrence,
    group,
    state.person,
    state.occurrence,
    state.professor.group,
  ]);
  useEffect(() => {
    if (legacyGuidance) {
      router.replace(
        hrefFor("P-17", {
          ...Object.fromEntries(q.entries()),
          j,
        } as RouteParams),
      );
      return;
    }
    if (screen === "P-03" && q.get("secao") === "orientacoes") {
      const block = document.getElementById("orientacoes-pedagogicas");
      if (block instanceof HTMLDetailsElement) {
        block.open = true;
        block.scrollIntoView({ block: "start" });
      }
    }
  }, [legacyGuidance, screen, q, j, router]);
  // Telas de acesso (padrão Stitch A01–A03) ficam fora do menu do portal.
  if (screen === "S-01")
    return <LoginScreen modo={q.get("modo") ?? undefined} />;
  if (screen === "S-04") return <RecoveryScreen />;
  // S-02, S-03, S-05 a S-10 abrem no shell da área de origem (VT-01 a VT-08).
  const systemState = /^S-(0[235-9]|10)$/.test(screen);
  // Formação MIL (F-01 a F-09) abre no menu do Professor, como sub-links de
  // "Formação MIL", sem menu lateral próprio (07/12/2026).
  const ownProfile = screenProfile(screen);
  const shellProfile = systemState
    ? systemRequester(q.get("requester"))
    : screen === "S-11" || screen === "F-12"
      ? // Perfil e suporte e Área do ministrante (11/12/2026) abrem no menu
        // da área de quem os abriu.
        profileRequester(q.get("requester"), q.get("acting") === "direcao")
      : ownProfile === "formacao"
        ? "professor"
        : // A Direção percorre a Área Técnica e a Conferência administrativa
          // sem trocar de menu lateral (09/12/2026); autoria segue `acting`.
          // O mesmo vale para a Gestão da formação (F-11), página única da
          // Coordenação e da Direção (10/12/2026).
          q.get("acting") === "direcao" &&
            (ownProfile === "tecnico" ||
              ownProfile === "atendimento" ||
              screen === "F-11")
          ? "direcao"
          : ownProfile;
  return (
    <PortalShell
      profile={shellProfile}
      bell={<NotificationsBell profile={shellProfile} />}
      screen={screen}
      customHeading={
        [
          "P-01",
          "P-02",
          "P-03",
          "P-04",
          "P-05",
          "P-06",
          "P-07",
          "P-08",
          "P-09",
          "P-10",
          "P-11",
          "P-12",
          "P-13",
          "P-14",
          "P-15",
          "P-16",
          "P-18",
          "P-19",
          "C-01",
          "C-02",
          "C-03",
          "C-04",
          "C-05",
          "C-06",
          "C-07",
          "C-08",
          "C-09",
          "C-10",
          "C-11",
          "C-12",
          "C-13",
          "C-14",
          "D-01",
          "D-02",
          "D-03",
          "D-04",
          // Cabeçalho próprio (ScreenHero) desde 07/12/2026.
          "D-05",
          "A-01",
          "T-01",
          "T-02",
          "T-03",
          "T-04",
          "S-11",
          // Formação MIL do professor em formato de turma (08/12/2026).
          "F-01",
          "F-02",
          "F-03",
          "F-04",
          "F-05",
          "F-06",
          "F-07",
          "F-08",
          "F-09",
          // Gestão da formação no padrão leve, única para Coordenação e
          // Direção (10/12/2026).
          "F-11",
          // Área do ministrante no padrão leve da F-11 (11/12/2026).
          "F-12",
        ].includes(screen) &&
          !(
            screen === "C-05" &&
            q.get("j") &&
            !people.some((p) => p.id === q.get("j")) &&
            !/^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(q.get("j") || "")
          ) || systemState
      }
      title={
        titles[screen] ||
        catalog.find((s) => s.id === screen)?.title ||
        "Portal Larmonia"
      }
    >
      {screen === "P-01" ? (
        <ProfessorHome title={saudacao} />
      ) : screen === "P-02" ? (
        <Students />
      ) : screen === "P-18" ? (
        <AgendaView />
      ) : screen === "P-03" ? (
        <Journey
          key={j + "-" + q.get("g")}
          personId={j}
          occurrenceId={q.get("o") || undefined}
          groupId={q.get("g") || undefined}
        />
      ) : screen === "P-06" ? (
        <TeacherSupport
          key={j + "-" + s + "-" + q.get("novo")}
          personId={j}
          supportId={s}
          isNew={q.get("novo") === "1"}
        />
      ) : screen === "C-01" ? (
        <CoordinationHome />
      ) : screen === "C-02" ? (
        <SupportQueue />
      ) : screen === "C-03" ? (
        <SupportDetail supportId={s} />
      ) : screen.startsWith("C-") ? (
        <Management
          key={screen + j}
          screen={screen}
          personId={j}
          selected={!!q.get("j")}
        />
      ) : screen === "P-04" || screen === "P-10" ? (
        <LessonRecord
          key={j + occurrence}
          personId={j}
          occurrenceId={occurrence || undefined}
          groupId={q.get("g") || undefined}
          substitution={screen === "P-10"}
        />
      ) : screen === "P-19" ? (
        <PlanView
          key={j + (occurrence || "")}
          personId={j}
          occurrenceId={occurrence || undefined}
          groupId={q.get("g") || undefined}
        />
      ) : screen === "P-05" ? (
        <MomentRecord key={j} personId={j} />
      ) : screen === "P-07" ? (
        <TeacherExperiences key={j} personId={j} />
      ) : screen === "P-08" ? (
        <LearningMap key={j} personId={j} />
      ) : screen === "P-09" ? (
        <ReportRecord key={j} personId={j} />
      ) : screen === "P-11" ? (
        <PendingView />
      ) : screen === "P-12" ? (
        <OrientationsView />
      ) : screen === "P-13" ? (
        <TimelineView key={j} personId={j} />
      ) : screen === "P-14" ? (
        <IssueView key={j} personId={j} />
      ) : screen === "P-15" ? (
        <ProfileView />
      ) : screen === "P-16" ? (
        <EvolutionView key={j} personId={j} />
      ) : /^[DATFS]-/.test(screen) ? (
        <ExtendedScreen key={screen} screen={screen} />
      ) : null}
    </PortalShell>
  );
}
