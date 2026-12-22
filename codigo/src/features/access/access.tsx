"use client";
/*
 * S-01 Acesso ao Portal e S-04 Recuperar acesso.
 *
 * RECONSTRUÇÃO (VT-09, VIS_TAREFAS_AXION_V1.6 §3.8): as referências Stitch
 * A01 a A03 não estão no pacote. Estas telas foram reconstruídas pelos padrões
 * aprovados e pelo DS-LARMONIA; não são a recuperação das referências originais.
 * As etapas do segundo fator (ativar o autenticador, digitar o código, códigos
 * de reserva) são CRIAÇÃO no mesmo padrão, sem referência Stitch.
 * Registro: docs/RECONSTRUCAO-TELAS-S.md.
 *
 * F1.3 (AU-1): ligadas ao servidor de identidade. Senha e código vão direto
 * ao servidor e não ficam no navegador; a sessão fica no cookie HttpOnly. O
 * usuário não escolhe perfil nem privilégios ao entrar: a área vem das
 * competências da conta (catálogo S-01). Direção e Coordenação ativam o
 * segundo fator na primeira entrada (D5).
 */
import {
  Suspense,
  useEffect,
  useState,
  useTransition,
  type FormEvent,
  type ReactNode,
} from "react";
import Link from "next/link";
import { limparCacheLeituras } from "@/infrastructure/api-portal";
import { PageLoading } from "@/components/molecules/page-loading";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  KeyRound,
  LockKeyhole,
  Mail,
  MailCheck,
  Circle,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/atoms/button";
import { hrefFor } from "@/domain/navigation";
import {
  chaveLegivel,
  destinoAposEntrada,
  regrasSenha,
  telaInicial,
} from "@/domain/acesso";
import {
  ErroAcesso,
  confirmarSegundoFator,
  definirSenha,
  entrar,
  iniciarSegundoFator,
  pedirRecuperacao,
  situacaoSessao,
  usarCodigoReserva,
  verificarCodigo,
  type NovoSegundoFator,
  type SituacaoSessao,
} from "@/infrastructure/acesso-cliente";

const emailOk = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());
const mensagemDe = (e: unknown) =>
  e instanceof ErroAcesso
    ? e.message
    : "Não foi possível concluir agora. Tente de novo em instantes.";
const LINK_INVALIDO = "O link expirou ou já foi usado. Peça um novo.";

/** Destinos dos links enviados por e-mail (convite e recuperação). */
export const DESTINO_CONVITE = "/login/?modo=primeiro-acesso";
export const DESTINO_RECUPERACAO = "/compartilhado/s-04/";

function AccessLayout({
  title,
  children,
  below,
}: {
  title: string;
  children: ReactNode;
  below?: ReactNode;
}) {
  useEffect(() => {
    document.title = title + " | Portal Larmonia";
  }, [title]);
  return (
    <div className="access-page">
      <a className="skip-link" href="#main">
        Ir para o conteúdo
      </a>
      {/* Palco da marca: decorativo (o nome acessível está no cartão). O
          símbolo da logo vem em camadas para o movimento sutil de cada parte. */}
      <div className="access-stage" aria-hidden>
        <div className="access-aurora">
          <i />
          <i />
          <i />
        </div>
        <div className="access-staff" />
        <div className="access-stage-inner">
          <div className="access-symbol">
            <span className="access-halo" />
            <img className="access-symbol-s" src="/marca/marca-s.png" alt="" width="640" height="640" />
            <img className="access-symbol-dots" src="/marca/marca-pontos.png" alt="" width="640" height="640" />
            <img className="access-symbol-star" src="/marca/marca-estrela.png" alt="" width="640" height="640" />
          </div>
          <p className="access-stage-eyebrow">Portal Larmonia</p>
          <p className="access-stage-title">Jornada Musical</p>
          <p className="access-stage-lead">
            Cada aluno, cada aula e cada conquista acompanhados em um só lugar.
          </p>
        </div>
        <span className="access-spark access-spark-1" />
        <span className="access-spark access-spark-2" />
        <span className="access-spark access-spark-3" />
      </div>
      <main id="main" className="access-main">
        <section className="access-card" aria-labelledby="page-title">
          <div className="access-brand">
            <span className="brand-mark">
              <img
                src="/logo-larmonia-recorte.png"
                alt="Larmonia — música para a vida"
                width="184"
                height="44"
              />
            </span>
          </div>
          {children}
        </section>
        {below}
        {/* O suporte técnico fica no "Perfil e suporte", depois da entrada
            (09/12/2026). Antes de entrar, a ajuda é pela Coordenação. */}
        <p className="access-help">
          Precisa de ajuda para entrar? Fale com a Coordenação.
        </p>
      </main>
    </div>
  );
}

function PasswordField({
  id,
  label,
  value,
  onChange,
  autoComplete,
  describedBy,
  aside,
  placeholder,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  autoComplete: string;
  describedBy?: string;
  aside?: ReactNode;
  /** Instrução curta no padrão dos campos de acesso ("Digite…", "Crie…"). */
  placeholder: string;
}) {
  const [show, setShow] = useState(false);
  return (
    <div className="field access-field">
      <span className="access-label-row">
        <label htmlFor={id}>{label}</label>
        {aside}
      </span>
      <span className="access-input">
        <LockKeyhole size={20} aria-hidden />
        <input
          id={id}
          type={show ? "text" : "password"}
          placeholder={placeholder}
          value={value}
          autoComplete={autoComplete}
          required
          aria-describedby={describedBy}
          onChange={(e) => onChange(e.target.value)}
        />
        <button
          type="button"
          className="access-eye"
          aria-pressed={show}
          aria-label={show ? "Ocultar senha" : "Mostrar senha"}
          onClick={() => setShow(!show)}
        >
          {show ? <EyeOff size={20} /> : <Eye size={20} />}
        </button>
      </span>
    </div>
  );
}

function EmailField({
  id,
  label,
  value,
  onChange,
  placeholder,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
}) {
  return (
    <div className="field access-field">
      <label htmlFor={id}>{label}</label>
      <span className="access-input">
        <Mail size={20} aria-hidden />
        <input
          id={id}
          type="email"
          inputMode="email"
          autoComplete="username"
          placeholder={placeholder}
          value={value}
          required
          onChange={(e) => onChange(e.target.value)}
        />
      </span>
    </div>
  );
}

/** Código do autenticador (6 dígitos) ou código de reserva. */
function CodeField({
  id,
  label,
  value,
  onChange,
  reserva,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  reserva?: boolean;
}) {
  const placeholder = reserva ? "Digite um código de reserva" : "Digite os 6 números";
  return (
    <div className="field access-field">
      <label htmlFor={id}>{label}</label>
      <span className="access-input">
        <KeyRound size={20} aria-hidden />
        <input
          id={id}
          type="text"
          inputMode={reserva ? "text" : "numeric"}
          autoComplete="one-time-code"
          pattern={reserva ? undefined : "[0-9]*"}
          maxLength={reserva ? 32 : 6}
          placeholder={placeholder}
          value={value}
          required
          onChange={(e) => onChange(e.target.value)}
        />
      </span>
    </div>
  );
}

function Rules({ id, value }: { id: string; value: string }) {
  return (
    <ul className="access-rules" id={id} aria-live="polite">
      {regrasSenha(value).map((r) => (
        <li key={r.text} className={r.ok ? "ok" : ""}>
          {r.ok ? <Check size={16} aria-hidden /> : <Circle size={16} aria-hidden />}
          {r.text}
          <span className="sr-only">{r.ok ? " (atendido)" : " (pendente)"}</span>
        </li>
      ))}
    </ul>
  );
}

function Steps({ step, total }: { step: number; total: number }) {
  return (
    <div className="access-steps">
      <span className="access-dots" aria-hidden>
        {Array.from({ length: total }, (_, i) => (
          <i key={i} className={i < step ? "on" : ""} />
        ))}
      </span>
      <span>
        Etapa {step} de {total}
      </span>
    </div>
  );
}

function ErrorText({ text }: { text: string }) {
  return text ? (
    <p className="error" role="alert">
      {text}
    </p>
  ) : null;
}

function useFocoNoTitulo(chave: unknown) {
  useEffect(() => {
    document.getElementById("page-title")?.focus();
  }, [chave]);
}

/* ---------------- S-01 · Acesso ao Portal ---------------- */
/**
 * S-01. O `modo` vem da página (lido no servidor): sem `useSearchParams`
 * aqui, o formulário de entrada já sai pronto do servidor, sem tela de
 * carregamento. O primeiro acesso lê o endereço e fica no próprio Suspense.
 */
export function LoginScreen({
  modo,
  voltar,
}: {
  modo?: string;
  voltar?: string;
}) {
  if (modo === "primeiro-acesso")
    return (
      <Suspense fallback={<PageLoading />}>
        <FirstAccess />
      </Suspense>
    );
  return <Login voltar={voltar} />;
}

type EtapaEntrada = "senha" | "codigo" | "reserva" | "chave" | "codigos";

function Login({ voltar }: { voltar?: string }) {
  const router = useRouter();
  const [etapa, setEtapa] = useState<EtapaEntrada>("senha");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [codigo, setCodigo] = useState("");
  const [novo, setNovo] = useState<NovoSegundoFator | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  // Acesso aceito: o formulário sai na hora e dá lugar ao carregamento do
  // portal até a área abrir. `navegando` termina junto com a navegação; se o
  // servidor devolver a pessoa ao acesso, o formulário reaparece.
  const [entrando, setEntrando] = useState(false);
  const [navegando, iniciarNavegacao] = useTransition();
  useFocoNoTitulo(etapa);

  const irParaArea = async (lida?: SituacaoSessao) => {
    setEntrando(true);
    const s = lida ?? (await situacaoSessao());
    if (!s.autenticado) throw new ErroAcesso("Entre novamente para continuar.");
    iniciarNavegacao(() =>
      router.push(
        destinoAposEntrada(voltar) ?? hrefFor(telaInicial(s.competencias ?? [])),
      ),
    );
  };
  const executar = async (fn: () => Promise<void>) => {
    setError("");
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      setError(mensagemDe(e));
    } finally {
      setBusy(false);
      setEntrando(false);
    }
  };
  const mudar = (e: EtapaEntrada) => {
    setCodigo("");
    setError("");
    setEtapa(e);
  };

  const submitSenha = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    // Preenchimento automático do navegador: o valor está no campo, mas nem
    // sempre chegou ao estado (sem evento de digitação). Lê o campo.
    const campo = (id: string) =>
      e.currentTarget.querySelector<HTMLInputElement>("#" + id)?.value ?? "";
    const emailLido = campo("login-email") || email;
    const senha = campo("login-password") || password;
    if (emailLido !== email) setEmail(emailLido);
    if (!emailOk(emailLido))
      return setError("Informe o e-mail institucional completo, por exemplo nome@exemplo.com.");
    if (!senha) return setError("Informe sua senha.");
    void executar(async () => {
      try {
        const resultadoEntrada = await entrar(emailLido.trim(), senha);
        // BC-X-02: nada lido antes da entrada vale para a nova sessão.
        limparCacheLeituras();
        if (resultadoEntrada === "codigo") {
          setPassword("");
          return mudar("codigo");
        }
        setEntrando(true);
        const s = await situacaoSessao();
        // D5: Direção e Coordenação ativam o segundo fator antes de operar.
        if (s.autenticado && s.segundoFatorExigido && !s.segundoFatorAtivo) {
          setNovo(await iniciarSegundoFator(senha));
          setPassword("");
          return mudar("chave");
        }
        await irParaArea(s);
      } catch (e) {
        setPassword("");
        throw e;
      }
    });
  };
  const submitCodigo = (e: FormEvent) => {
    e.preventDefault();
    if (!codigo.trim()) return setError("Informe o código.");
    void executar(async () => {
      if (etapa === "reserva") await usarCodigoReserva(codigo);
      else await verificarCodigo(codigo);
      await irParaArea();
    });
  };
  const submitAtivacao = (e: FormEvent) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(codigo.trim()))
      return setError("Informe os 6 números mostrados no aplicativo.");
    void executar(async () => {
      await confirmarSegundoFator(codigo);
      mudar("codigos");
    });
  };

  if (entrando || navegando)
    return (
      <main id="main">
        <PageLoading label="Acesso confirmado. Abrindo o portal…" />
      </main>
    );

  if (etapa === "codigo" || etapa === "reserva") {
    const reserva = etapa === "reserva";
    return (
      <AccessLayout title="Confirmar acesso">
        <span className="access-done" aria-hidden>
          <ShieldCheck size={30} />
        </span>
        <h1 id="page-title" tabIndex={-1}>
          {reserva ? "Código de reserva" : "Confirme que é você"}
        </h1>
        <p className="access-lead">
          {reserva
            ? "Digite um dos códigos de reserva que você guardou. Cada código vale uma vez."
            : "Abra o aplicativo autenticador e digite o código de 6 números do Portal Larmonia."}
        </p>
        <form className="access-form" onSubmit={submitCodigo} noValidate>
          <CodeField
            id="login-code"
            label={reserva ? "Código de reserva" : "Código do aplicativo"}
            value={codigo}
            onChange={setCodigo}
            reserva={reserva}
          />
          <ErrorText text={error} />
          <Button
            type="submit"
            variant="primary"
            className="access-submit"
            disabled={busy}
            aria-busy={busy || undefined}
          >
            {busy ? "Confirmando…" : "Confirmar"}
            <ArrowRight size={20} aria-hidden />
          </Button>
        </form>
        <div className="access-actions">
          <Button onClick={() => mudar(reserva ? "codigo" : "reserva")}>
            {reserva ? "Usar o código do aplicativo" : "Estou sem o aplicativo"}
          </Button>
        </div>
        <Link href={hrefFor("S-01")} className="access-back">
          <ArrowLeft size={18} aria-hidden />
          Voltar ao acesso
        </Link>
      </AccessLayout>
    );
  }

  if (etapa === "chave" && novo) {
    return (
      <AccessLayout title="Proteger o acesso">
        <Steps step={1} total={2} />
        <h1 id="page-title" tabIndex={-1}>
          Proteja seu acesso
        </h1>
        <p className="access-lead">
          Sua conta exige um segundo passo de segurança. Instale um aplicativo
          autenticador no celular e adicione o Portal Larmonia.
        </p>
        <div className="access-key">
          <span>Chave para digitar no aplicativo</span>
          <code aria-label="Chave do autenticador">{chaveLegivel(novo.chave)}</code>
          <a className="access-link" href={novo.uri}>
            Abrir no aplicativo autenticador deste aparelho
          </a>
        </div>
        <form className="access-form" onSubmit={submitAtivacao} noValidate>
          <CodeField
            id="setup-code"
            label="Código de 6 números mostrado no aplicativo"
            value={codigo}
            onChange={setCodigo}
          />
          <ErrorText text={error} />
          <Button
            type="submit"
            variant="primary"
            className="access-submit"
            disabled={busy}
            aria-busy={busy || undefined}
          >
            {busy ? "Confirmando…" : "Confirmar e continuar"}
            <ArrowRight size={20} aria-hidden />
          </Button>
        </form>
      </AccessLayout>
    );
  }

  if (etapa === "codigos" && novo) {
    return (
      <AccessLayout title="Códigos de reserva">
        <Steps step={2} total={2} />
        <span className="access-done" aria-hidden>
          <Check size={30} />
        </span>
        <h1 id="page-title" tabIndex={-1}>
          Guarde os códigos de reserva
        </h1>
        <p className="access-lead">
          Se você ficar sem o aplicativo, use um destes códigos para entrar.
          Cada um vale uma vez. Guarde em lugar seguro: eles não aparecem de novo.
        </p>
        <ul className="access-codes" aria-label="Códigos de reserva">
          {novo.codigosReserva.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
        <ErrorText text={error} />
        <Button
          variant="primary"
          className="access-submit"
          disabled={busy}
          onClick={() =>
            void executar(async () => {
              setNovo(null);
              await irParaArea();
            })
          }
        >
          Guardei os códigos
          <ArrowRight size={20} aria-hidden />
        </Button>
      </AccessLayout>
    );
  }

  return (
    <AccessLayout title="Acesso ao Portal">
      <h1 id="page-title" tabIndex={-1}>
        Boas-vindas
      </h1>
      <p className="access-lead">
        Entre com o e-mail institucional para acompanhar as jornadas.
      </p>
      <form className="access-form" onSubmit={submitSenha} noValidate>
        <EmailField
          id="login-email"
          label="E-mail institucional"
          value={email}
          onChange={setEmail}
          placeholder="Digite seu e-mail institucional"
        />
        <PasswordField
          id="login-password"
          label="Senha"
          placeholder="Digite sua senha"
          value={password}
          onChange={setPassword}
          autoComplete="current-password"
          aside={
            <Link href={hrefFor("S-04")} className="access-link">
              Esqueceu a senha?
            </Link>
          }
        />
        <ErrorText text={error} />
        <Button
          type="submit"
          variant="primary"
          className="access-submit"
          disabled={busy}
          aria-busy={busy || undefined}
        >
          {busy ? "Entrando…" : "Entrar"}
          <ArrowRight size={20} aria-hidden />
        </Button>
      </form>
      {/* Sem link "Primeiro acesso" aqui: a conta é criada pela escola
          (LF-01B) e o primeiro acesso começa pelo link do convite, que abre
          ?modo=primeiro-acesso com o valor temporário. */}
    </AccessLayout>
  );
}

/* Primeiro acesso: chega pelo link do convite (LF-01B), com `token`. */
function FirstAccess() {
  const q = useSearchParams();
  const token = q.get("token") ?? "";
  const linkInvalido = q.get("error") === "INVALID_TOKEN";
  const [step, setStep] = useState(1);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useFocoNoTitulo(step);
  const next = (e: FormEvent) => {
    e.preventDefault();
    if (regrasSenha(password).some((r) => !r.ok))
      return setError("A senha precisa atender às duas regras.");
    if (password !== confirm) return setError("As duas senhas precisam ser iguais.");
    setError("");
    setBusy(true);
    definirSenha(token, password)
      .then(() => setStep(2))
      .catch((e) => setError(mensagemDe(e)))
      .finally(() => {
        setPassword("");
        setConfirm("");
        setBusy(false);
      });
  };
  if (!token)
    return (
      <AccessLayout title="Primeiro acesso">
        <h1 id="page-title" tabIndex={-1}>
          Primeiro acesso
        </h1>
        <p className="access-lead">
          Abra o link do convite que a escola enviou para o seu e-mail. Ele
          vale por 1 hora.
        </p>
        {linkInvalido && (
          <p className="error" role="alert">
            O link expirou ou já foi usado. Peça um novo convite à escola.
          </p>
        )}
        <Link href={hrefFor("S-01")} className="access-back">
          <ArrowLeft size={18} aria-hidden />
          Voltar ao acesso
        </Link>
      </AccessLayout>
    );
  return (
    <AccessLayout title="Primeiro acesso">
      <Steps step={step} total={2} />
      {step === 1 ? (
        <>
          <h1 id="page-title" tabIndex={-1}>
            Crie sua senha
          </h1>
          <p className="access-lead">Uma senha só sua, fácil de lembrar.</p>
          <form className="access-form" onSubmit={next} noValidate>
            <PasswordField
              id="new-password"
              label="Nova senha"
              placeholder="Crie uma nova senha"
              value={password}
              onChange={setPassword}
              autoComplete="new-password"
              describedBy="new-password-rules"
            />
            <Rules id="new-password-rules" value={password} />
            <PasswordField
              id="confirm-password"
              label="Confirme a nova senha"
              placeholder="Repita a nova senha"
              value={confirm}
              onChange={setConfirm}
              autoComplete="new-password"
            />
            <ErrorText text={error} />
            <Button
              type="submit"
              variant="primary"
              className="access-submit"
              disabled={busy}
              aria-busy={busy || undefined}
            >
              Criar senha
              <ArrowRight size={20} aria-hidden />
            </Button>
          </form>
        </>
      ) : (
        <>
          <span className="access-done" aria-hidden>
            <Check size={30} />
          </span>
          <h1 id="page-title" tabIndex={-1}>
            Conta pronta
          </h1>
          <p className="access-lead">
            Agora entre com seu e-mail e a nova senha. Sua área abre conforme o
            seu vínculo com a escola.
          </p>
          <Link href={hrefFor("S-01")} className="button primary access-submit">
            Ir para o acesso
            <ArrowRight size={20} aria-hidden />
          </Link>
        </>
      )}
      {step === 1 && (
        <Link href={hrefFor("S-01")} className="access-back">
          <ArrowLeft size={18} aria-hidden />
          Voltar ao acesso
        </Link>
      )}
    </AccessLayout>
  );
}

/* ---------------- S-04 · Recuperar acesso ---------------- */
export function RecoveryScreen() {
  const q = useSearchParams();
  const token = q.get("token") ?? "";
  const [step, setStep] = useState<"email" | "sent" | "reset" | "done">(
    token ? "reset" : "email",
  );
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState(
    q.get("error") === "INVALID_TOKEN" ? LINK_INVALIDO : "",
  );
  const [busy, setBusy] = useState(false);
  useFocoNoTitulo(step);
  const send = (e: FormEvent) => {
    e.preventDefault();
    if (!emailOk(email)) return setError("Informe um e-mail válido.");
    // D1 (Etapa 5, ESC-51): a recuperação pertence ao serviço de identidade e
    // não grava o e-mail como registro institucional. A confirmação é
    // genérica (não revela se a conta existe).
    setError("");
    setBusy(true);
    pedirRecuperacao(email.trim(), DESTINO_RECUPERACAO)
      .then(() => setStep("sent"))
      .catch((e) => setError(mensagemDe(e)))
      .finally(() => setBusy(false));
  };
  const reset = (e: FormEvent) => {
    e.preventDefault();
    if (regrasSenha(password).some((r) => !r.ok))
      return setError("A senha precisa atender às duas regras.");
    if (password !== confirm) return setError("As duas senhas precisam ser iguais.");
    setError("");
    setBusy(true);
    definirSenha(token, password)
      .then(() => setStep("done"))
      .catch((e) => setError(mensagemDe(e)))
      .finally(() => {
        setPassword("");
        setConfirm("");
        setBusy(false);
      });
  };
  const stepNumber = { email: 1, sent: 2, reset: 3, done: 3 }[step];
  return (
    <AccessLayout title="Recuperar acesso">
      <Steps step={stepNumber} total={3} />
      {step === "email" && (
        <>
          <h1 id="page-title" tabIndex={-1}>
            Recuperar acesso
          </h1>
          <p className="access-lead">
            Informe seu e-mail cadastrado. Se houver uma conta com ele, você
            recebe as instruções para criar uma nova senha.
          </p>
          <form className="access-form" onSubmit={send} noValidate>
            <EmailField
              id="recovery-email"
              label="E-mail da conta"
              value={email}
              onChange={setEmail}
              placeholder="Digite o e-mail da sua conta"
            />
            <ErrorText text={error} />
            <Button
              type="submit"
              variant="primary"
              className="access-submit"
              disabled={busy}
              aria-busy={busy || undefined}
            >
              Enviar instruções
            </Button>
          </form>
        </>
      )}
      {step === "sent" && (
        <>
          <span className="access-done" aria-hidden>
            <MailCheck size={30} />
          </span>
          <h1 id="page-title" tabIndex={-1}>
            Confira seu e-mail
          </h1>
          <p className="access-lead" role="status">
            Se existir uma conta com este e-mail, as instruções chegam em
            alguns minutos. O link vale por 1 hora. Olhe também a caixa de spam.
          </p>
          <div className="access-actions">
            <Button onClick={() => setStep("email")}>Usar outro e-mail</Button>
          </div>
        </>
      )}
      {step === "reset" && (
        <>
          <h1 id="page-title" tabIndex={-1}>
            Nova senha
          </h1>
          <p className="access-lead">Crie uma senha segura e fácil de lembrar.</p>
          <form className="access-form" onSubmit={reset} noValidate>
            <PasswordField
              id="reset-password"
              label="Nova senha"
              placeholder="Crie uma nova senha"
              value={password}
              onChange={setPassword}
              autoComplete="new-password"
              describedBy="reset-password-rules"
            />
            <Rules id="reset-password-rules" value={password} />
            <PasswordField
              id="reset-confirm"
              label="Confirme a nova senha"
              placeholder="Repita a nova senha"
              value={confirm}
              onChange={setConfirm}
              autoComplete="new-password"
            />
            <ErrorText text={error} />
            <Button
              type="submit"
              variant="primary"
              className="access-submit"
              disabled={busy}
              aria-busy={busy || undefined}
            >
              Redefinir senha
            </Button>
          </form>
        </>
      )}
      {step === "done" && (
        <>
          <span className="access-done" aria-hidden>
            <Check size={30} />
          </span>
          <h1 id="page-title" tabIndex={-1}>
            Senha redefinida
          </h1>
          <p className="access-lead">
            Já pode entrar com a nova senha. Por segurança, os acessos que
            estavam abertos foram encerrados.
          </p>
          <Link href={hrefFor("S-01")} className="button primary access-submit">
            Ir para o acesso
            <ArrowRight size={20} aria-hidden />
          </Link>
        </>
      )}
      {step !== "done" && (
        <Link href={hrefFor("S-01")} className="access-back">
          <ArrowLeft size={18} aria-hidden />
          Voltar ao acesso
        </Link>
      )}
    </AccessLayout>
  );
}
