"use client";
import { LifeBuoy as LifeBuoyIcon } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { usePortal } from "@/infrastructure/portal-provider";
import { useActingAuthor } from "@/infrastructure/use-acting-author";
import { RecordForm } from "@/components/organisms/record-form";
import { Collection } from "@/components/organisms/collection";
import { Section } from "@/components/molecules/section";
import { list, str, strings, stamp, uid } from "@/domain/records";
import type { PortalState } from "@/domain/models";

export function changeTicket(s: PortalState, id: string, expected: number, text: string, author: string, status?: string) {
  const ticket = list(s.professor.supportTickets).find(t => t.id === id);
  if (!ticket || Number(ticket.version || 0) !== expected) throw Error("O chamado mudou. Reabra antes de registrar.");
  if (!text.trim()) throw Error("Descreva o retorno.");
  return { ...s, professor: { ...s.professor, supportTickets: list(s.professor.supportTickets).map(t => t.id === id ? {
    ...t, version: expected + 1, state: status || "Aguardando análise técnica", updatedAt: stamp(),
    history: [...list(t.history), { text: text.trim(), author, at: stamp(), state: status || "Aguardando análise técnica" }],
  } : t) } };
}
export function TechnicalSupport({ technician = false, professor = false }: { technician?: boolean; professor?: boolean }) {
  const { state } = usePortal();
  const q = useSearchParams();
  const acting = useActingAuthor();
  const role = professor ? "professor" : acting.direction ? "direcao" : q.get("requester") || "professor";
  const names: Record<string,string> = {professor:"Prof(a) Marina Alves", coordenacao:"Coordenação", direcao:"Priscilla · Direção (demonstração)", atendimento:"Atendimento", formacao:"Equipe de formação", ministrante:"Ministrante interno", tecnico:"Técnico"};
  const author = names[role] || "Equipe interna";
  const tickets = list(state.professor.supportTickets).filter(t => technician || role === "direcao" || (str(t.requester) || "professor") === role);
  return <div className="td-ops td-support">
    <p className="callout neutral">Suporte de funcionamento do portal. Os chamados desta demonstração ficam nesta sessão; não são enviados ao programador.</p>
    {!technician && <Section title="Informar problema técnico"><RecordForm id={`technical-new:${role}`} fields={[
      {name:"kind",label:"Assunto",options:["Navegação ou botão","Registro ou rascunho não salvo","Pedido ou resposta não chegou","Acesso ou permissão","Integração com Emusys","Relatório ou exportação","Formação MIL","Outro problema"]},
      {name:"screen",label:"Tela ou percurso afetado",type:"text",required:true,placeholder:"Ex.: Agenda do professor, botão Salvar"},
      {name:"occurredAt",label:"Quando ocorreu?",type:"text",required:true,placeholder:"Ex.: hoje, por volta das 14h"},
      {name:"text",label:"O que aconteceu e o que você esperava?",required:true,placeholder:"Ex.: cliquei em Salvar e nada aconteceu; eu esperava ver a confirmação"},
    ]} onSave={(s,v) => ({...s,professor:{...s.professor,supportTickets:[{...v,id:uid(),requester:role,author,at:stamp(),state:"Aguardando análise técnica",version:1,history:[]},...list(s.professor.supportTickets)]}})} /></Section>}
    <Section title={technician ? "Ocorrências técnicas" : role === "direcao" ? "Acompanhamento dos chamados" : "Meus chamados"}>
      <Collection id={technician ? "tech-queue" : `tech-mine-${role}`} media={() => <LifeBuoyIcon size={20} />} items={tickets} getId={t=>str(t.id)} label="chamados"
        searchLabel="Buscar protocolo, assunto ou tela" search={t=>`${t.id} ${t.kind} ${t.screen} ${t.text} ${t.author}`}
        filters={[{key:"state",label:"Situação",value:t=>str(t.state)},{key:"kind",label:"Assunto",value:t=>str(t.kind)}]}
        renderRow={t=><div><strong>{str(t.kind)}</strong><p>{str(t.screen) || "Tela não informada"} · {str(t.state)}</p><small>{str(t.id)} · {str(t.at) || str(t.date)}</small></div>}
        renderDetail={t=><>
          <h3>{str(t.kind)}</h3><p>Protocolo: {str(t.id)} · {str(t.state)}</p>
          <p>{str(t.author) || "Autoria não informada"} · {str(t.screen)} · {str(t.occurredAt)}</p><p className="preserve-lines">{str(t.text)}</p>
          {strings(t.complements).map((c,i)=><p key={i}>{c}</p>)}
          {list(t.history).map((h,i)=><div className="topic" key={i}><strong>{str(h.author)} · {str(h.at)}</strong><p>{str(h.state)}</p><p className="preserve-lines">{str(h.text)}</p></div>)}
          {technician ? <RecordForm key={str(t.id)+t.version} id={`tech-response:${t.id}:${t.version || 0}`} fields={[
            {name:"state",label:"Situação",options:["Em análise técnica","Aguardando informação","Correção disponibilizada","Resolvido"]},
            {name:"text",label:"Retorno ao solicitante e orientação para conferência",required:true,placeholder:"Ex.: a correção foi disponibilizada; confira abrindo a tela de novo"},
          ]} onSave={(s,v)=>changeTicket(s,str(t.id),Number(t.version || 0),v.text,"Técnico",v.state)} /> : (str(t.requester) || "professor") === role ? <RecordForm key={str(t.id)+t.version} id={`tech-reply:${t.id}:${t.version || 0}`} fields={[
            {name:"action",label:"Retorno",options:["Acrescentar informação","O problema continua","Confirmar solução"]},
            {name:"text",label:"Descreva sua conferência",required:true,placeholder:"Ex.: testei de novo e o problema continua na mesma tela"},
          ]} onSave={(s,v)=>{
            if(v.action === "Confirmar solução" && !["Correção disponibilizada","Resolvido"].includes(str(t.state))) throw Error("Aguarde o retorno técnico antes de confirmar a solução.");
            return changeTicket(s,str(t.id),Number(t.version || 0),v.text,author,v.action === "Confirmar solução" ? "Resolvido" : undefined);
          }} /> : <p>Acompanhamento pela Direção. O solicitante registra a confirmação.</p>}
        </>}
      />
    </Section>
  </div>;
}
