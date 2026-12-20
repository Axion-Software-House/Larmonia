"use client";
/**
 * Suporte de funcionamento do Portal (T-04; P-15 e S-11), ligado ao servidor
 * em 11/12/2026 (`/api/chamados/`). Mesmos formulários, campos e ações do
 * protótipo; as regras (quem vê, quem responde, quando a solução pode ser
 * confirmada, versão e chave de operação) são do servidor
 * (src/server/servicos/chamados.ts).
 */
import { LifeBuoy as LifeBuoyIcon } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useActingAuthor } from "@/infrastructure/use-acting-author";
import { enviarApi, novaChave } from "@/infrastructure/api-portal";
import { RecordForm } from "@/components/organisms/record-form";
import { Collection } from "@/components/organisms/collection";
import { Section } from "@/components/molecules/section";
import { list, str, strings } from "@/domain/records";
import { ASSUNTOS_CHAMADO_TELA, useChamados } from "./chamados";

const ROLES = ["professor", "coordenacao", "direcao", "atendimento", "tecnico"];

export function TechnicalSupport({ technician = false, professor = false }: { technician?: boolean; professor?: boolean }) {
  const q = useSearchParams();
  const acting = useActingAuthor();
  const pedida = q.get("requester") || "professor";
  const role = professor ? "professor" : acting.direction ? "direcao" : ROLES.includes(pedida) ? pedida : "professor";
  // T-04 e acompanhamento da Direção: todos (o servidor confere Técnico ou Direção).
  const todos = technician || role === "direcao";
  const { tickets, podeResponder, recarregar, erro, dados } = useChamados(todos ? { todos: true } : { area: role });
  return <div className="td-ops td-support">
    <p className="callout neutral">Suporte de funcionamento do portal. Os chamados ficam registrados no Portal e chegam à Área Técnica.</p>
    {!technician && <Section title="Informar problema técnico"><RecordForm id={`technical-new:${role}`} fields={[
      {name:"kind",label:"Assunto",options:[...ASSUNTOS_CHAMADO_TELA]},
      {name:"screen",label:"Tela ou percurso afetado",type:"text",required:true,placeholder:"Ex.: Agenda do professor, botão Salvar"},
      {name:"occurredAt",label:"Quando ocorreu?",type:"text",required:true,placeholder:"Ex.: hoje, por volta das 14h"},
      {name:"text",label:"O que aconteceu e o que você esperava?",required:true,placeholder:"Ex.: cliquei em Salvar e nada aconteceu; eu esperava ver a confirmação"},
    ]} onSubmit={async v => {
      await enviarApi("/api/chamados/", { chaveOperacao: novaChave(), area: role, assunto: v.kind, tela: v.screen, ocorrido: v.occurredAt, texto: v.text });
      recarregar();
    }} /></Section>}
    <Section title={technician ? "Ocorrências técnicas" : role === "direcao" ? "Acompanhamento dos chamados" : "Meus chamados"}>
      {erro && dados === undefined ? <p className="callout warning">{erro}</p> :
      <Collection id={technician ? "tech-queue" : `tech-mine-${role}`} media={() => <LifeBuoyIcon size={20} />} items={tickets} getId={t=>str(t.id)} label="chamados"
        searchLabel="Buscar protocolo, assunto ou tela" search={t=>`${t.id} ${t.kind} ${t.screen} ${t.text} ${t.author}`}
        filters={[{key:"state",label:"Situação",value:t=>str(t.state)},{key:"kind",label:"Assunto",value:t=>str(t.kind)}]}
        renderRow={t=><div><strong>{str(t.kind)}</strong><p>{str(t.screen) || "Tela não informada"} · {str(t.state)}</p><small>{str(t.id).slice(0, 8).toUpperCase()} · {str(t.at)}</small></div>}
        renderDetail={t=><>
          <h3>{str(t.kind)}</h3><p>Protocolo: {str(t.id).slice(0, 8).toUpperCase()} · {str(t.state)}</p>
          <p>{str(t.author) || "Autoria não informada"} · {str(t.screen)} · {str(t.occurredAt)}</p><p className="preserve-lines">{str(t.text)}</p>
          {strings(t.complements).map((c,i)=><p key={i}>{c}</p>)}
          {list(t.history).map((h,i)=><div className="topic" key={i}><strong>{str(h.author)} · {str(h.at)}</strong><p>{str(h.state)}</p><p className="preserve-lines">{str(h.text)}</p></div>)}
          {technician && podeResponder ? <RecordForm key={str(t.id)+t.version} id={`tech-response:${t.id}:${t.version || 0}`} fields={[
            {name:"state",label:"Situação",options:["Em análise técnica","Aguardando informação","Correção disponibilizada","Resolvido"]},
            {name:"text",label:"Retorno ao solicitante e orientação para conferência",required:true,placeholder:"Ex.: a correção foi disponibilizada; confira abrindo a tela de novo"},
          ]} onSubmit={async v => {
            await enviarApi(`/api/chamados/${str(t.id)}/retorno/`, { chaveOperacao: novaChave(), versaoEsperada: Number(t.version || 0), situacao: v.state, texto: v.text });
            recarregar();
          }} /> : t.proprio ? <RecordForm key={str(t.id)+t.version} id={`tech-reply:${t.id}:${t.version || 0}`} fields={[
            {name:"action",label:"Retorno",options:["Acrescentar informação","O problema continua","Confirmar solução"]},
            {name:"text",label:"Descreva sua conferência",required:true,placeholder:"Ex.: testei de novo e o problema continua na mesma tela"},
          ]} onSubmit={async v => {
            await enviarApi(`/api/chamados/${str(t.id)}/conferencia/`, { chaveOperacao: novaChave(), versaoEsperada: Number(t.version || 0), acao: v.action, texto: v.text });
            recarregar();
          }} /> : <p>Acompanhamento pela Direção. O solicitante registra a confirmação.</p>}
        </>}
      />}
    </Section>
  </div>;
}
