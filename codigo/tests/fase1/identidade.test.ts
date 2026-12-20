// F1.3 · Identidade e sessões (AU-1, D1, D2, D5, LF-01B) sobre o banco
// descartável. Somente dados fictícios; segredo e senhas de teste.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { createOTP } from "@better-auth/utils/otp";
import { base32 } from "@better-auth/utils/base32";
import { criarBancoTeste, type BancoTeste } from "./banco.ts";
import { criarClientePrisma } from "../../src/server/db/prisma-cliente.ts";
import { criarAutenticacao, type Autenticacao } from "../../src/server/identidade/auth.ts";
import { caixaLocal } from "../../src/server/identidade/correio.ts";
import { exigirSessao, lerSessao, atorDaSessao } from "../../src/server/identidade/sessao.ts";
import {
  criarConta,
  alterarSituacao,
  encerrarCompetencia,
  redefinirSegundoFator,
} from "../../src/server/servicos/contas.ts";

const URL_BASE = "http://localhost:3000";
const CAMINHO = "/api/auth";
const SENHA = "senha-ficticia-123";

let db: BancoTeste;
let auth: Autenticacao;
let prisma: ReturnType<typeof criarClientePrisma>;
const caixa = caixaLocal();
const P: Record<string, string> = {};
const contas: Record<string, { id: string; email: string }> = {};
let chave = 0;
const pedido = (decididoPor: string) => ({
  chaveOperacao: "teste-lf01b-" + ++chave,
  decididoPor,
  referencia: "PEDIDO-FICTICIO-" + chave,
});

// --- cliente HTTP mínimo, com cookies e IP por chamada ----------------------
type Jarro = Map<string, string>;
const cookieDe = (j: Jarro) => [...j].map(([k, v]) => `${k}=${v}`).join("; ");
async function chamar(
  metodo: "GET" | "POST",
  rota: string,
  opts: { corpo?: unknown; jarro?: Jarro; ip?: string } = {},
) {
  const h = new Headers({ origin: URL_BASE, "x-forwarded-for": opts.ip ?? "10.0.0.1" });
  if (opts.corpo !== undefined) h.set("content-type", "application/json");
  if (opts.jarro?.size) h.set("cookie", cookieDe(opts.jarro));
  const r = await auth.handler(
    new Request(URL_BASE + CAMINHO + rota, {
      method: metodo,
      headers: h,
      body: opts.corpo === undefined ? undefined : JSON.stringify(opts.corpo),
    }),
  );
  for (const c of r.headers.getSetCookie()) {
    const [par] = c.split(";");
    const i = par.indexOf("=");
    const [k, v] = [par.slice(0, i), par.slice(i + 1)];
    if (opts.jarro) {
      if (v === "" || /max-age=0/i.test(c)) opts.jarro.delete(k);
      else opts.jarro.set(k, v);
    }
  }
  const texto = await r.text();
  let json: any = null;
  try {
    json = JSON.parse(texto);
  } catch {}
  return { status: r.status, json };
}
const cabecalhos = (j: Jarro) => new Headers({ cookie: cookieDe(j) });

/** Convite (LF-01B) e criação da primeira senha pelo link recebido. */
async function ativar(email: string, ip: string) {
  const r = await chamar("POST", "/request-password-reset", {
    corpo: { email, redirectTo: "/login/" },
    ip,
  });
  assert.equal(r.status, 200);
  const m = caixa.ultimaPara(email);
  assert.ok(m, "mensagem de acesso capturada");
  const token = new URL(m.link).pathname.split("/").pop()!;
  const s = await chamar("POST", "/reset-password", {
    corpo: { token, newPassword: SENHA },
    ip,
  });
  assert.equal(s.status, 200, JSON.stringify(s.json));
}

async function entrar(email: string, ip: string, senha = SENHA) {
  const jarro: Jarro = new Map();
  const r = await chamar("POST", "/sign-in/email", {
    corpo: { email, password: senha },
    jarro,
    ip,
  });
  return { ...r, jarro };
}

const codigoTotp = async (totpURI: string) =>
  createOTP(base32.decode(new URL(totpURI).searchParams.get("secret")!)).totp();

before(async () => {
  db = await criarBancoTeste();
  Object.assign(P, db.profissionais);
  P.direcao2 = (
    await db.app.query<{ id: string }>(
      `INSERT INTO profissional (nome_exibicao) VALUES ('Direção Fictícia 2') RETURNING id`,
    )
  ).rows[0].id;
  prisma = criarClientePrisma(db.app);
  auth = criarAutenticacao({
    prisma,
    pool: db.app,
    segredo: "segredo-de-teste-ficticio-0123456789abcdef",
    urlBase: URL_BASE,
    caminho: CAMINHO,
    correio: caixa,
  });
});
after(async () => {
  await prisma?.$disconnect();
  await db?.encerrar();
});

test("D2 · sem cadastro aberto: a rota de cadastro recusa e nada é gravado", async () => {
  const r = await chamar("POST", "/sign-up/email", {
    corpo: { name: "Alguém", email: "alguem@exemplo.invalid", password: SENHA },
    ip: "10.0.1.1",
  });
  assert.notEqual(r.status, 200);
  assert.equal((await db.app.query(`SELECT 1 FROM conta`)).rowCount, 0);
});

test("LF-01B · antes da Direção existir, só a carga inicial de Direção é aceita", async () => {
  await assert.rejects(
    criarConta(db.app, pedido(P.direcao), {
      profissionalId: P.titular,
      nome: "Prof(a) Marina Alves",
      email: "titular@exemplo.invalid",
      competencias: ["professor"],
    }),
    { codigo: "E-PERM" },
  );
  const r = await criarConta(db.app, pedido(P.direcao2), {
    profissionalId: P.direcao,
    nome: "Direção Fictícia",
    email: "Direcao1@Exemplo.invalid",
    competencias: ["direcao"],
  });
  contas.direcao = { id: r.contaId, email: "direcao1@exemplo.invalid" };
  const a = await db.admin.query(
    `SELECT ator_id, categoria, referencias FROM auditoria WHERE operacao = 'conta.lf-01b.criar'`,
  );
  assert.equal(a.rowCount, 1);
  assert.equal(a.rows[0].ator_id, P.direcao2);
  assert.equal(a.rows[0].categoria, "A");
  assert.equal(a.rows[0].referencias.cargaInicial, true);
  // Auditoria referencial: sem e-mail nem nome.
  const txt = JSON.stringify(a.rows[0].referencias);
  assert.ok(!/exemplo|Direção/i.test(txt), txt);
});

test("LF-01B · autoatribuição recusada; decisor sem Direção recusado; chave repetida não grava", async () => {
  await assert.rejects(
    criarConta(db.app, pedido(P.direcao2), {
      profissionalId: P.direcao2,
      nome: "Direção Fictícia 2",
      email: "direcao2@exemplo.invalid",
      competencias: ["direcao"],
    }),
    { codigo: "E-PERM" },
  );
  // Depois da carga inicial, só quem tem Direção vigente decide.
  await assert.rejects(
    criarConta(db.app, pedido(P.direcao2), {
      profissionalId: P.coordenacao,
      nome: "Coordenação Fictícia A",
      email: "coordenacao@exemplo.invalid",
      competencias: ["coordenacao"],
    }),
    { codigo: "E-PERM" },
  );
  const p = pedido(P.direcao);
  const dados = {
    profissionalId: P.direcao2,
    nome: "Direção Fictícia 2",
    email: "direcao2@exemplo.invalid",
    competencias: ["direcao" as const],
  };
  const r1 = await criarConta(db.app, p, dados);
  const r2 = await criarConta(db.app, p, dados);
  assert.equal(r2.repetida, true);
  assert.equal(r2.contaId, r1.contaId);
  assert.equal(
    (await db.app.query(`SELECT 1 FROM conta WHERE profissional_id = $1`, [P.direcao2])).rowCount,
    1,
  );
  contas.direcao2 = { id: r1.contaId, email: dados.email };
  for (const [k, prof, comp] of [
    ["coordenacao", P.coordenacao, "coordenacao"],
    ["titular", P.titular, "professor"],
    ["outro", P.outro, "professor"],
  ] as const) {
    const r = await criarConta(db.app, pedido(P.direcao), {
      profissionalId: prof,
      nome: k,
      email: `${k}@exemplo.invalid`,
      competencias: [comp],
    });
    contas[k] = { id: r.contaId, email: `${k}@exemplo.invalid` };
  }
});

test("Convite e S-04 · senha fraca recusada no servidor; senha válida cria a credencial e abre sessão", async () => {
  const ip = "10.0.2.1";
  await chamar("POST", "/request-password-reset", {
    corpo: { email: contas.titular.email, redirectTo: "/login/" },
    ip,
  });
  const token = new URL(caixa.ultimaPara(contas.titular.email)!.link).pathname.split("/").pop()!;
  const fraca = await chamar("POST", "/reset-password", {
    corpo: { token, newPassword: "somenteletras" },
    ip,
  });
  assert.equal(fraca.status, 400);
  const ok = await chamar("POST", "/reset-password", {
    corpo: { token, newPassword: SENHA },
    ip,
  });
  assert.equal(ok.status, 200);
  const hash = await db.app.query<{ senha_hash: string }>(
    `SELECT senha_hash FROM credencial WHERE conta_id = $1`,
    [contas.titular.id],
  );
  assert.ok(hash.rows[0].senha_hash && !hash.rows[0].senha_hash.includes(SENHA));
  const e = await entrar(contas.titular.email, ip);
  assert.equal(e.status, 200);
  const cookie = [...e.jarro.keys()].find((k) => k.includes("session_token"));
  assert.ok(cookie, "cookie de sessão");
  // O token só circula no cookie HttpOnly: por HTTP, get-session e
  // list-sessions não respondem; o servidor continua lendo a sessão.
  for (const rota of ["/get-session", "/list-sessions"])
    assert.equal((await chamar("GET", rota, { jarro: e.jarro, ip })).status, 404, rota);
  // Autoria (DV-06, DV-07): o ator vem da sessão, não do formulário.
  const s = await exigirSessao(auth, db.app, cabecalhos(e.jarro));
  assert.deepEqual(atorDaSessao(s), { profissionalId: P.titular });
  assert.deepEqual(s.competencias, ["professor"]);
});

test("D1 · recuperação com resposta genérica, sem registro institucional", async () => {
  const ip = "10.0.3.1";
  const audAntes = (await db.admin.query(`SELECT count(*)::int n FROM auditoria`)).rows[0].n;
  const msgsAntes = caixa.mensagens().length;
  const existe = await chamar("POST", "/request-password-reset", {
    corpo: { email: contas.outro.email, redirectTo: "/login/" },
    ip,
  });
  const naoExiste = await chamar("POST", "/request-password-reset", {
    corpo: { email: "ninguem@exemplo.invalid", redirectTo: "/login/" },
    ip,
  });
  assert.equal(existe.status, 200);
  assert.deepEqual(naoExiste, existe, "mesma resposta, exista ou não a conta");
  assert.equal(caixa.mensagens().length, msgsAntes + 1);
  const audDepois = (await db.admin.query(`SELECT count(*)::int n FROM auditoria`)).rows[0].n;
  assert.equal(audDepois, audAntes);
});

test("D5 revogada · Direção opera sem segundo fator; o TOTP opcional exige o código na entrada e pode ser desativado", async () => {
  const ip = "10.0.4.1";
  await ativar(contas.direcao.email, ip);
  const e = await entrar(contas.direcao.email, ip);
  assert.equal(e.status, 200);
  assert.notEqual(e.json.twoFactorRedirect, true);
  const s0 = await exigirSessao(auth, db.app, cabecalhos(e.jarro));
  assert.deepEqual(s0.competencias, ["direcao"]);
  assert.equal(s0.segundoFatorAtivo, false);

  const ativa = await chamar("POST", "/two-factor/enable", {
    corpo: { password: SENHA },
    jarro: e.jarro,
    ip,
  });
  assert.equal(ativa.status, 200, JSON.stringify(ativa.json));
  assert.ok(Array.isArray(ativa.json.backupCodes) && ativa.json.backupCodes.length > 0);
  const confirma = await chamar("POST", "/two-factor/verify-totp", {
    corpo: { code: await codigoTotp(ativa.json.totpURI) },
    jarro: e.jarro,
    ip,
  });
  assert.equal(confirma.status, 200, JSON.stringify(confirma.json));
  const s = await exigirSessao(auth, db.app, cabecalhos(e.jarro));
  assert.equal(s.segundoFatorAtivo, true);

  // Com o TOTP ativado, a senha sozinha não abre sessão.
  const e2 = await entrar(contas.direcao.email, "10.0.4.2");
  assert.equal(e2.status, 200);
  assert.equal(e2.json.twoFactorRedirect, true);
  assert.equal(await lerSessao(auth, db.app, cabecalhos(e2.jarro)), null);
  const ok = await chamar("POST", "/two-factor/verify-totp", {
    corpo: { code: await codigoTotp(ativa.json.totpURI) },
    jarro: e2.jarro,
    ip: "10.0.4.2",
  });
  assert.equal(ok.status, 200, JSON.stringify(ok.json));
  assert.ok(await exigirSessao(auth, db.app, cabecalhos(e2.jarro)));

  // Opcional: a própria conta pode desativá-lo.
  const desativa = await chamar("POST", "/two-factor/disable", {
    corpo: { password: SENHA },
    jarro: e2.jarro,
    ip: "10.0.4.2",
  });
  assert.equal(desativa.status, 200, JSON.stringify(desativa.json));
  const e3 = await entrar(contas.direcao.email, "10.0.4.3");
  assert.notEqual(e3.json.twoFactorRedirect, true);
  assert.ok(await exigirSessao(auth, db.app, cabecalhos(e3.jarro)));
});

test("LF-01B · bloqueio revoga as sessões na hora e impede nova entrada; versão antiga é recusada", async () => {
  const ip = "10.0.5.1";
  await ativar(contas.outro.email, ip);
  const e = await entrar(contas.outro.email, ip);
  assert.ok(await lerSessao(auth, db.app, cabecalhos(e.jarro)));
  const r = await alterarSituacao(db.app, pedido(P.direcao), {
    contaId: contas.outro.id,
    versaoEsperada: 1,
    situacao: "bloqueada",
  });
  assert.equal(r.versao, 2);
  assert.equal(await lerSessao(auth, db.app, cabecalhos(e.jarro)), null);
  const nova = await entrar(contas.outro.email, "10.0.5.2");
  assert.notEqual(nova.status, 200);
  await assert.rejects(
    alterarSituacao(db.app, pedido(P.direcao), {
      contaId: contas.outro.id,
      versaoEsperada: 1,
      situacao: "ativa",
    }),
    { codigo: "E-VER" },
  );
  await alterarSituacao(db.app, pedido(P.direcao), {
    contaId: contas.outro.id,
    versaoEsperada: 2,
    situacao: "ativa",
  });
  assert.equal((await entrar(contas.outro.email, "10.0.5.3")).status, 200);
});

test("LF-01B · competência encerrada deixa de valer na hora e derruba as sessões", async () => {
  const ip = "10.0.6.1";
  await ativar(contas.coordenacao.email, ip);
  const e = await entrar(contas.coordenacao.email, ip);
  assert.deepEqual((await lerSessao(auth, db.app, cabecalhos(e.jarro)))!.competencias, ["coordenacao"]);
  await encerrarCompetencia(db.app, pedido(P.direcao), {
    contaId: contas.coordenacao.id,
    versaoEsperada: 1,
    competencia: "coordenacao",
  });
  assert.equal(await lerSessao(auth, db.app, cabecalhos(e.jarro)), null);
  const e2 = await entrar(contas.coordenacao.email, "10.0.6.2");
  assert.deepEqual((await lerSessao(auth, db.app, cabecalhos(e2.jarro)))!.competencias, []);
});

test("LF-01B · redefinição do segundo fator (troca de aparelho) remove o TOTP e as sessões", async () => {
  const v = (
    await db.app.query<{ versao: number }>(`SELECT versao FROM conta WHERE id = $1`, [contas.direcao.id])
  ).rows[0].versao;
  await redefinirSegundoFator(db.app, pedido(P.direcao2), {
    contaId: contas.direcao.id,
    versaoEsperada: v,
  });
  const c = await db.app.query(
    `SELECT segundo_fator_ativo, (SELECT count(*)::int FROM segundo_fator WHERE conta_id = $1) n,
            (SELECT count(*)::int FROM sessao WHERE conta_id = $1) s FROM conta WHERE id = $1`,
    [contas.direcao.id],
  );
  assert.deepEqual(c.rows[0], { segundo_fator_ativo: false, n: 0, s: 0 });
});

test("Limite de tentativas · a sexta senha errada no mesmo minuto recebe 429", async () => {
  const ip = "10.0.7.1";
  const status: number[] = [];
  for (let i = 0; i < 6; i++)
    status.push((await entrar(contas.titular.email, ip, "errada-0000")).status);
  assert.deepEqual(status.slice(0, 5), [401, 401, 401, 401, 401]);
  assert.equal(status[5], 429);
  // Outro endereço não é afetado.
  assert.equal((await entrar(contas.titular.email, "10.0.7.2")).status, 200);
});

test("Banco · a aplicação não apaga conta, competência, credencial nem auditoria", async () => {
  for (const sql of [
    `DELETE FROM conta WHERE id = '${contas.titular.id}'`,
    `DELETE FROM competencia_conta WHERE conta_id = '${contas.titular.id}'`,
    `DELETE FROM credencial WHERE conta_id = '${contas.titular.id}'`,
    `DELETE FROM auditoria`,
    `UPDATE competencia_conta SET competencia = 'direcao' WHERE conta_id = '${contas.titular.id}'`,
  ])
    await assert.rejects(db.app.query(sql), Error, sql);
});
