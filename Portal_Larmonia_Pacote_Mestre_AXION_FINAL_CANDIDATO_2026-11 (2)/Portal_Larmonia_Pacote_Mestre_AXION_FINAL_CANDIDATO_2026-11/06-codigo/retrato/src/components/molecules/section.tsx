import type { ReactNode } from "react";
import {
  ChevronDown,
  Inbox,
  ShieldCheck,
  CircleCheck,
  ArrowLeftRight,
  Sparkles,
  Users,
  Route,
  MessageSquareText,
  PenLine,
  NotebookPen,
  Mic,
  HeartHandshake,
  BookOpenText,
  Compass,
  Music2,
  CircleUserRound,
  Send,
  IdCard,
  Library,
  LifeBuoy,
  History,
  Info,
  GraduationCap,
  Plug,
  FileCheck,
  ClipboardCheck,
  CalendarDays,
  MessagesSquare,
  UserRoundCheck,
  BookOpen,
  CircleX,
  Search,
  KeyRound,
  Megaphone,
  Layers,
  RefreshCcw,
  LoaderCircle,
  BellRing,
  Landmark,
  Lock,
  Settings,
  type LucideIcon,
} from "lucide-react";
/** Ícones por título de seção (padrão Stitch). Só aparência; títulos sem ícone seguem iguais. */
const sectionIcons: Record<string, LucideIcon> = {
  "Validar exceções do mapa": ShieldCheck,
  "Tudo em dia": CircleCheck,
  "Transições da jornada": ArrowLeftRight,
  "Síntese qualitativa · Marina Alves": Sparkles,
  "Sua carteira": Users,
  "Rotina e desenvolvimento": Route,
  "Reflexão recebida": MessageSquareText,
  Rascunhos: PenLine,
  "Qual aula deseja registrar?": NotebookPen,
  "Próximos passos": Route,
  "Preparar apresentação": Mic,
  "Plano de suporte da jornada": HeartHandshake,
  "Percursos de acompanhamento": Compass,
  "Participação, aprendizagem e aplicação": BookOpenText,
  Participantes: Users,
  "Orientações pedagógicas": BookOpenText,
  "Orientar continuidade": Route,
  "Ofertas e acompanhamento": Music2,
  "Ofertas de encontros e sessões": Music2,
  "Minha conta": CircleUserRound,
  "Meus encaminhamentos": Send,
  "Matrículas e vínculos": IdCard,
  Materiais: Library,
  "Informar problema técnico": LifeBuoy,
  "Histórico do plano": History,
  "Funcionamento da demonstração": Info,
  "Formações externas para validar": GraduationCap,
  "Estado da integração": Plug,
  "Entrega do relatório": FileCheck,
  "Encaminhamento formativo": Send,
  Devolutiva: ClipboardCheck,
  "Datas e disponibilidade docente": CalendarDays,
  "Conversa e orientações": MessagesSquare,
  "Continuidade e docentes responsáveis": UserRoundCheck,
  "Continuar minha formação": BookOpen,
  "Conteúdo indisponível para este vínculo": CircleX,
  "Contexto do acompanhamento": Search,
  "Confirmação e próximo passo": CircleCheck,
  "Conferência da integração": Plug,
  "Conferir antes de continuar": ShieldCheck,
  "Concessões registradas": KeyRound,
  "Comunicados do Mural": Megaphone,
  "Cobertura das matrizes do portal": Layers,
  "Ciclos de acompanhamento": RefreshCcw,
  Carregamento: LoaderCircle,
  "Avisos e próximos passos": BellRing,
  "Aulas do grupo": CalendarDays,
  Apresentações: Mic,
  "Acompanhamento institucional": Landmark,
  "Acesso à demonstração": Lock,
  "Regras e vigência": Settings,
  "Registros da jornada": History,
  "Linha do tempo e histórico": History,
  "Pedidos para acompanhar": Inbox,
  "Meus chamados": LifeBuoy,
};
export function Section({
  title,
  children,
  action,
  className = "",
}: {
  title: ReactNode;
  children: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <section className={`surface ${className}`}>
      <div className="section-head">
        <h2>
          {typeof title === "string" && sectionIcons[title]
            ? (() => {
                const Icon = sectionIcons[title];
                return <Icon size={21} aria-hidden />;
              })()
            : null}
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}
export function Disclosure({
  id,
  title,
  children,
  meta,
  open = false,
  icon,
  tone = "",
}: {
  title: ReactNode;
  children: ReactNode;
  meta?: ReactNode;
  id?: string;
  open?: boolean;
  /** Ícone decorativo opcional (padrão Stitch). */
  icon?: ReactNode;
  tone?: "" | "orange" | "yellow" | "green" | "red" | "neutral";
}) {
  return (
    <details id={id} className="disclosure" open={open || undefined}>
      <summary>
        <span className="disclosure-head">
          {icon && (
            <span className={`icon-chip ${tone}`} aria-hidden>
              {icon}
            </span>
          )}
          <span>
            <strong>{title}</strong>
            {meta && <small>{meta}</small>}
          </span>
        </span>
        <ChevronDown aria-hidden size={18} />
      </summary>
      <div className="disclosure-body">{children}</div>
    </details>
  );
}
export function Empty({ children }: { children: ReactNode }) {
  return (
    <p className="empty">
      <span className="empty-icon" aria-hidden>
        <Inbox size={22} />
      </span>
      <span className="empty-text">{children}</span>
    </p>
  );
}
