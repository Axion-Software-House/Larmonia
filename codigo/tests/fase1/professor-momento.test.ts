// Módulo do professor · incremento 1: Jornadas do professor, Momento Atual
// (ESC-03) e linha do tempo (ESC-60), sobre o banco descartável. Dados
// fictícios da carga do protótipo.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { criarBancoTeste, jornadaPorRef, type BancoTeste } from "./banco.ts";
import type { SessaoPortal } from "../../src/server/identidade/sessao.ts";
import {
  detalharJornada,
  listarLinhaDoTempo,
  listarMinhasJornadas,
} from "../../src/server/servicos/professor/jornadas.ts";
import {
  lerMomentoAtual,
  registrarMomentoAtual,
  type CamposMomento,
} from "../../src/server/servicos/professor/momento-atual.ts";

let db: BancoTeste;
let P: Record<string, string>;
let J: { id: string; versao: number };
before(async () => {
  db = await criarBancoTeste();
  P = db.profissionais;
  J = await jornadaPorRef(db, "helena-v");
});
after(async () => {
  await db?.encerrar();
});

const sessao = (profissionalId: string, competencias: SessaoPortal["competencias"]): SessaoPortal => ({
  contaId: "00000000-0000-0000-0000-0000000000" + String(competencias.length).padStart(2, "0"),
  profissionalId,
  competencias,
  segundoFatorAtivo: true,
});
const titular = () => sessao(P.titular, ["professor"]);
const outro = () => sessao(P.outro, ["professor"]);
let n = 0;
const chave = () => "teste-prof-" + ++n;
const campos = (objetivo = "Objetivo fictício"): CamposMomento => ({
  objetivo,
  focoAtual: "Foco fictício",
  conteudos: "Repertório fictício",
  estrategias: "Estratégias fictícias",
  cuidados: "Cuidados fictícios",
  proximaRevisao: "2027-03-01",
});

test("Professor · lista só as Jornadas em que é titular ou substituto vigente, com a pendência do Momento Atual", async () => {
  const minhas = await listarMinhasJornadas(db.app, titular());
  const todasDoTitular = (
    await db.admin.query(
      `SELECT count(*)::int AS n FROM periodo_titularidade WHERE profissional_id = $1 AND fim IS NULL`,
      [P.titular],
    )
  ).rows[0].n;
  assert.equal(minhas.jornadas.length, todasDoTitular);
  assert.ok(minhas.jornadas.every((j) => j.papel === "titular" && j.revisaoPendente && j.momentoVersao === 0));
  const deOutro = await listarMinhasJornadas(db.app, outro());
  assert.ok(!deOutro.jornadas.some((j) => minhas.jornadas.some((m) => m.id === j.id)), "sem cruzamento");
  assert.deepEqual((await listarMinhasJornadas(db.app, sessao(P.coordenacao, ["coordenacao"]))).jornadas, []);
});

test("Professor · Jornada de outro professor: E-PERM, igual a Jornada inexistente", async () => {
  const d = await detalharJornada(db.app, titular(), J.id);
  assert.equal(d.meuPapel, "titular");
  assert.equal(d.titular?.profissionalId, P.titular);
  await assert.rejects(detalharJornada(db.app, outro(), J.id), { codigo: "E-PERM" });
  await assert.rejects(
    detalharJornada(db.app, titular(), "00000000-0000-0000-0000-000000000000"),
    { codigo: "E-PERM" },
  );
  await assert.rejects(lerMomentoAtual(db.app, outro(), J.id), { codigo: "E-PERM" });
  await assert.rejects(listarLinhaDoTempo(db.app, outro(), J.id), { codigo: "E-PERM" });
});

test("ESC-03 · titular registra versões; anterior vai para o histórico; versão esperada e chave de operação", async () => {
  await assert.rejects(
    registrarMomentoAtual(db.app, titular(), { jornadaId: J.id, versaoEsperada: 0, chaveOperacao: chave(), campos: { ...campos(), cuidados: " " } }),
    { codigo: "E-VAL" },
  );
  await assert.rejects(
    registrarMomentoAtual(db.app, titular(), { jornadaId: J.id, versaoEsperada: 0, chaveOperacao: chave(), campos: { ...campos(), proximaRevisao: "2027-02-30" } }),
    { codigo: "E-VAL" },
  );
  const k1 = chave();
  const r1 = await registrarMomentoAtual(db.app, titular(), { jornadaId: J.id, versaoEsperada: 0, chaveOperacao: k1, campos: campos("Primeiro objetivo") });
  assert.deepEqual({ versao: r1.versao, repetida: r1.repetida }, { versao: 1, repetida: false });
  const rep = await registrarMomentoAtual(db.app, titular(), { jornadaId: J.id, versaoEsperada: 0, chaveOperacao: k1, campos: campos("ignorado") });
  assert.deepEqual(rep, { ...r1, repetida: true }, "mesma chave não grava de novo");
  await assert.rejects(
    registrarMomentoAtual(db.app, titular(), { jornadaId: J.id, versaoEsperada: 0, chaveOperacao: chave(), campos: campos("Concorrente") }),
    { codigo: "E-VER" },
  );
  const r2 = await registrarMomentoAtual(db.app, titular(), { jornadaId: J.id, versaoEsperada: 1, chaveOperacao: chave(), campos: campos("Segundo objetivo") });
  assert.equal(r2.versao, 2);
  const m = await lerMomentoAtual(db.app, titular(), J.id);
  assert.equal(m.vigente?.objetivo, "Segundo objetivo");
  assert.deepEqual(m.historico.map((x) => [x.versao, x.objetivo]), [[1, "Primeiro objetivo"]]);
  assert.equal(m.vigente?.autorId, P.titular);
  assert.equal(m.revisaoPendente, false);
  const lista = await listarMinhasJornadas(db.app, titular());
  const j = lista.jornadas.find((x) => x.id === J.id)!;
  assert.deepEqual([j.momentoVersao, j.revisaoPendente], [2, false]);
});

test("ESC-03 · só o titular vigente escreve; Coordenação e Direção leem", async () => {
  const base = { jornadaId: J.id, versaoEsperada: 2, campos: campos() };
  for (const s of [outro(), sessao(P.direcao, ["direcao"]), sessao(P.coordenacao, ["coordenacao"])])
    await assert.rejects(registrarMomentoAtual(db.app, s, { ...base, chaveOperacao: chave() }), { codigo: "E-PERM" });
  // Substituto vigente lê, mas não escreve o Momento Atual.
  await db.app.query(
    `INSERT INTO periodo_titularidade (jornada_id, profissional_id, tipo, inicio, fim, registrado_por)
     VALUES ($1, $2, 'substituicao', current_date, current_date + 7, $3)`,
    [J.id, P.outro, P.coordenacao],
  );
  assert.equal((await lerMomentoAtual(db.app, outro(), J.id)).vigente?.versao, 2);
  assert.equal((await listarMinhasJornadas(db.app, outro())).jornadas.find((x) => x.id === J.id)?.papel, "substituicao");
  await assert.rejects(registrarMomentoAtual(db.app, outro(), { ...base, chaveOperacao: chave() }), { codigo: "E-PERM" });
  assert.equal((await lerMomentoAtual(db.app, sessao(P.direcao, ["direcao"]), J.id)).vigente?.versao, 2);
  // D5 revogada: sem segundo fator a sessão é apta (não há E-AUT); o que
  // decide é o escopo — esta Coordenação não tem o núcleo da Jornada.
  await assert.rejects(
    lerMomentoAtual(db.app, { ...sessao(P.coordenacao, ["coordenacao"]), segundoFatorAtivo: false }, J.id),
    { codigo: "E-PERM" },
  );
});

test("ESC-60 · linha do tempo registra o evento em nome do autor; auditoria sem o texto; histórico só inclusão", async () => {
  const eventos = await listarLinhaDoTempo(db.app, titular(), J.id);
  assert.deepEqual(eventos.map((e) => [e.titulo, e.texto, e.autorNome]), [
    ["Momento Atual revisado", "Segundo objetivo", "Prof(a) Marina Alves"],
    ["Momento Atual revisado", "Primeiro objetivo", "Prof(a) Marina Alves"],
  ]);
  const aud = JSON.stringify(
    (await db.admin.query(`SELECT * FROM auditoria WHERE operacao = 'momento-atual.esc-03'`)).rows,
  );
  assert.ok(aud.includes(J.id));
  assert.ok(!/objetivo|Repertório|fictíci/i.test(aud), "auditoria referencial");
  for (const t of ["momento_atual", "evento_atividade"]) {
    await assert.rejects(db.app.query(`DELETE FROM ${t}`), /permission denied|permissão negada/);
    await assert.rejects(db.app.query(`UPDATE ${t} SET id = id`), /permission denied|permissão negada|só inclusão/);
  }
});
