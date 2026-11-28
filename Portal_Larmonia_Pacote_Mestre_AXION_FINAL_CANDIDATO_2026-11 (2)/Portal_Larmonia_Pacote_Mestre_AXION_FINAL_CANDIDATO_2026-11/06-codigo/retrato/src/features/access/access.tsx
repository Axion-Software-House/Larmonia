"use client";
/*
 * Telas de acesso no padrão Stitch (A01 login, A02 primeiro acesso, A03 recuperar acesso).
 * Protótipo: nenhuma senha é verificada, enviada ou guardada. A autenticação real
 * pertence ao backend (06-CONTRATO-BACKEND-EMUSYS.md: "Identidade/permissões").
 */
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  MailCheck,
  Circle,
} from "lucide-react";
import { PortalLink } from "@/components/atoms/portal-link";
import { Button } from "@/components/atoms/button";
import { usePortal } from "@/infrastructure/portal-provider";
import { areaEntries } from "@/domain/areas";
import { data, History } from "@/features/institutional/shared";
import { obj } from "@/domain/records";

const emailOk = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());
const passwordRules = (v: string) => [
  { ok: v.length >= 8, text: "Pelo menos 8 caracteres" },
  { ok: /[A-Za-zÀ-ÿ]/.test(v) && /\d/.test(v), text: "Letras e números" },
];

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
      <div className="access-staff" aria-hidden />
      <main id="main" className="access-main">
        <section className="access-card" aria-labelledby="page-title">
          <div className="access-brand">
            <span className="brand-mark">
              <img
                src="/nova/logo-larmonia-recorte.png"
                alt="Larmonia — música para a vida"
                width="184"
                height="44"
              />
            </span>
          </div>
          {children}
        </section>
        {below}
        <p className="access-help">
          Precisa de ajuda?{" "}
          <PortalLink screen="S-11" params={{ requester: "compartilhado" }}>
            Fale com o suporte
          </PortalLink>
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
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  autoComplete: string;
  describedBy?: string;
  aside?: ReactNode;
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
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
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
          placeholder="nome@exemplo.com"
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
      {passwordRules(value).map((r) => (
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

/* ---------------- S-01 · Acesso ao Portal ---------------- */
export function LoginScreen() {
  const q = useSearchParams();
  if (q.get("modo") === "primeiro-acesso") return <FirstAccess />;
  return <Login />;
}

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [demo, setDemo] = useState(false);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!emailOk(email)) {
      setError("Informe o e-mail institucional completo, por exemplo nome@exemplo.com.");
      return;
    }
    if (!password) {
      setError("Informe sua senha.");
      return;
    }
    // Nada é verificado nem guardado nesta versão.
    setPassword("");
    setError("");
    setDemo(true);
    requestAnimationFrame(() =>
      document.getElementById("demo-areas")?.focus(),
    );
  };
  return (
    <AccessLayout
      title="Acesso ao Portal"
      below={
        <section
          className="access-demo"
          id="demo-areas"
          tabIndex={-1}
          aria-labelledby="demo-title"
        >
          <h2 id="demo-title">Versão de demonstração</h2>
          <p>
            Escolha uma área para conferir as telas. O seletor não concede
            permissões reais e não utiliza senha.
          </p>
          <div className="access-areas">
            {areaEntries
              .filter((a) => a.profile !== "compartilhado")
              .map((a) => (
                <PortalLink key={a.profile} screen={a.screen} className="access-area">
                  {a.name} →
                </PortalLink>
              ))}
          </div>
        </section>
      }
    >
      <h1 id="page-title" tabIndex={-1}>
        Boas-vindas
      </h1>
      <p className="access-lead">
        Entre com o e-mail institucional para acompanhar as jornadas.
      </p>
      <form className="access-form" onSubmit={submit} noValidate>
        <EmailField id="login-email" label="E-mail institucional" value={email} onChange={setEmail} />
        <PasswordField
          id="login-password"
          label="Senha"
          value={password}
          onChange={setPassword}
          autoComplete="current-password"
          aside={
            <PortalLink screen="S-04" className="access-link">
              Esqueceu a senha?
            </PortalLink>
          }
        />
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        {demo && (
          <p className="callout neutral" role="status">
            Nesta versão de demonstração não há verificação de senha. Escolha
            abaixo a área que deseja conferir.
          </p>
        )}
        <Button type="submit" variant="primary" className="access-submit">
          Entrar
          <ArrowRight size={20} aria-hidden />
        </Button>
      </form>
      <p className="access-alt">
        Primeiro acesso?{" "}
        <PortalLink screen="S-01" params={{ modo: "primeiro-acesso" }}>
          Ativar minha conta
        </PortalLink>
      </p>
    </AccessLayout>
  );
}

function FirstAccess() {
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    document.getElementById("page-title")?.focus();
  }, [step]);
  const next = (e: FormEvent) => {
    e.preventDefault();
    if (step === 1) {
      if (!emailOk(email)) return setError("Informe o e-mail em que você recebeu o convite.");
    }
    if (step === 2) {
      if (passwordRules(password).some((r) => !r.ok))
        return setError("A senha precisa atender às duas regras.");
      if (password !== confirm) return setError("As duas senhas precisam ser iguais.");
      setPassword("");
      setConfirm("");
    }
    setError("");
    setStep(step + 1);
  };
  return (
    <AccessLayout title="Primeiro acesso">
      <Steps step={step} total={3} />
      {step === 1 && (
        <>
          <h1 id="page-title" tabIndex={-1}>
            Confirme seu e-mail
          </h1>
          <p className="access-lead">
            Use o e-mail em que você recebeu o convite da escola.
          </p>
        </>
      )}
      {step === 2 && (
        <>
          <h1 id="page-title" tabIndex={-1}>
            Crie sua senha
          </h1>
          <p className="access-lead">Uma senha só sua, fácil de lembrar.</p>
        </>
      )}
      {step === 3 && (
        <>
          <span className="access-done" aria-hidden>
            <Check size={30} />
          </span>
          <h1 id="page-title" tabIndex={-1}>
            Conta pronta
          </h1>
          <p className="access-lead">
            Na versão real, sua área abre conforme o seu vínculo com a escola.
            Nesta demonstração nada foi gravado.
          </p>
          <PortalLink screen="S-01" className="button primary access-submit">
            Ir para o acesso
            <ArrowRight size={20} aria-hidden />
          </PortalLink>
        </>
      )}
      {step < 3 && (
        <form className="access-form" onSubmit={next} noValidate>
          {step === 1 && (
            <EmailField id="invite-email" label="E-mail do convite" value={email} onChange={setEmail} />
          )}
          {step === 2 && (
            <>
              <PasswordField
                id="new-password"
                label="Nova senha"
                value={password}
                onChange={setPassword}
                autoComplete="new-password"
                describedBy="new-password-rules"
              />
              <Rules id="new-password-rules" value={password} />
              <PasswordField
                id="confirm-password"
                label="Confirme a nova senha"
                value={confirm}
                onChange={setConfirm}
                autoComplete="new-password"
              />
            </>
          )}
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <Button type="submit" variant="primary" className="access-submit">
            Próximo passo
            <ArrowRight size={20} aria-hidden />
          </Button>
        </form>
      )}
      <PortalLink screen="S-01" className="access-back">
        <ArrowLeft size={18} aria-hidden />
        Voltar ao acesso
      </PortalLink>
    </AccessLayout>
  );
}

/* ---------------- S-04 · Recuperar acesso ---------------- */
export function RecoveryScreen() {
  const { state } = usePortal();
  const [step, setStep] = useState<"email" | "sent" | "reset" | "done">("email");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const current = data(state)["recovery-request"];
  useEffect(() => {
    document.getElementById("page-title")?.focus();
  }, [step]);
  const send = (e: FormEvent) => {
    e.preventDefault();
    if (!emailOk(email)) return setError("Informe um e-mail válido.");
    // D1 (Etapa 5, ESC-51): a recuperação de acesso pertence ao futuro
    // serviço de identidade e não grava o e-mail como registro institucional.
    // A confirmação é genérica (não revela se a conta existe). Nenhum envio.
    setError("");
    setStep("sent");
  };
  const reset = (e: FormEvent) => {
    e.preventDefault();
    if (passwordRules(password).some((r) => !r.ok))
      return setError("A senha precisa atender às duas regras.");
    if (password !== confirm) return setError("As duas senhas precisam ser iguais.");
    setPassword("");
    setConfirm("");
    setError("");
    setStep("done");
  };
  const stepNumber = { email: 1, sent: 2, reset: 3, done: 3 }[step];
  return (
    <AccessLayout
      title="Recuperar acesso"
      below={
        current !== undefined ? (
          <details className="access-log">
            <summary>Versão de teste · pedidos registrados</summary>
            <History record={obj(current)} />
          </details>
        ) : undefined
      }
    >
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
            <div className="field access-field">
              <label htmlFor="recovery-email">E-mail da conta</label>
              <span className="access-input">
                <Mail size={20} aria-hidden />
                <input
                  id="recovery-email"
                  type="email"
                  inputMode="email"
                  autoComplete="username"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </span>
            </div>
            {error && (
              <p className="error" role="alert">
                {error}
              </p>
            )}
            <Button type="submit" variant="primary" className="access-submit">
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
            alguns minutos. Olhe também a caixa de spam.
          </p>
          <p className="callout neutral">
            Demonstração: o pedido foi registrado, mas nenhuma mensagem é
            enviada.
          </p>
          <div className="access-actions">
            <Button variant="primary" className="access-submit" onClick={() => setStep("reset")}>
              Abrir o link recebido (simulação)
            </Button>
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
              value={password}
              onChange={setPassword}
              autoComplete="new-password"
              describedBy="reset-password-rules"
            />
            <Rules id="reset-password-rules" value={password} />
            <PasswordField
              id="reset-confirm"
              label="Confirme a nova senha"
              value={confirm}
              onChange={setConfirm}
              autoComplete="new-password"
            />
            {error && (
              <p className="error" role="alert">
                {error}
              </p>
            )}
            <Button type="submit" variant="primary" className="access-submit">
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
            Demonstração: nenhuma senha foi gravada. Na versão real, você já
            poderia entrar com a nova senha.
          </p>
        </>
      )}
      <PortalLink screen="S-01" className="access-back">
        <ArrowLeft size={18} aria-hidden />
        Voltar ao acesso
      </PortalLink>
    </AccessLayout>
  );
}
