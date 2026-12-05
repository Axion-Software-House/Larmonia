// Módulo do professor · incremento 4: inconsistência cadastral (ESC-18) e
// leitura de orientação (ESC-13), com o retrato das orientações no registro
// de aula (ESC-01). As orientações são inseridas direto no banco (a
// publicação, ESC-37, é do módulo da Coordenação). Dados fictícios.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { criarBancoTeste, jornadaPorRef, type BancoTeste } from "./banco.ts";
import type { SessaoPortal } from "../../src/server/identidade/sessao.ts";
import {
  informarInconsistencia,
  listarMinhasInconsistencias,
} from "../../src/server/servicos/professor/inconsistencias.ts";
import {
  listarOrientacoes,
  registrarLeituraOrientacao,
} from "../../src/server/servicos/professor/orientacoes.ts";
import { registrarAula } from "../../src/server/servicos/professor/registro-aula.ts";

let db: BancoTeste;
let P: Record<string, string>;
let J: { id: string; nucleo_id: string };
const sessao = (profissionalId: string, competencias: SessaoPortal["competencias"] = ["professor"]): SessaoPortal => ({
  contaId: "00000000-0000-0000-0000-000000000001",
  profissionalId,
  competencias,
  segundoFatorAtivo: true,
});
let n = 0;
const chave = () => "teste-inc-" + ++n;
const orientar = async (texto: string, escopo: { etapa?: string; jornada?: string; nucleo?: string } = {}) => {
  const id = (
    await db.admin.query(
      `INSERT INTO orientacao_geral (nucleo_id, etapa, jornada_id, origem, criada_por)
       VALUES ($1, $2, $3, 'coordenacao', $4) RETURNING id`,
      [escopo.nucleo ?? J.nucleo_id, escopo.etapa ?? null, escopo.jornada ?? null, P.coordenacao],
    )
  ).rows[0].id as string;
  await versao(id, 1, texto);
  return id;
};
const versao = (id: string, v: number, texto: string) =>
  db.admin.query(
    `INSERT INTO orientacao_geral_versao (orientacao_id, versao, texto, autor_id, publicada_em)
     VALUES ($1, $2::int, $3, $4, now() + make_interval(secs => $2::int))`,
    [id, v, texto, P.coordenacao],
  );

before(async () => {
  db = await criarBancoTeste();
  P = db.profissionais;
  J = await jornadaPorRef(db, "helena-v");
});
after(async () => {
  await db?.encerrar();
});

test("ESC-18 · validação no servidor, só sobre as próprias Jornadas; 'Aluno não aparece' pelo nome", async () => {
  const t = sessao(P.titular);
  const base = { chaveOperacao: chave(), tipo: "Horário", jornadaId: J.id, descricao: "Horário diferente (fictício)" };
  await assert.rejects(informarInconsistencia(db.app, t, { ...base, tipo: "Outro" }), { codigo: "E-VAL" });
  await assert.rejects(informarInconsistencia(db.app, t, { ...base, chaveOperacao: chave(), descricao: " " }), { codigo: "E-VAL" });
  await assert.rejects(informarInconsistencia(db.app, t, { ...base, chaveOperacao: chave(), tipo: "Aluno não aparece", jornadaId: null }), { codigo: "E-VAL" });
  await assert.rejects(informarInconsistencia(db.app, sessao(P.outro), { ...base, chaveOperacao: chave() }), { codigo: "E-PERM" });
  const r = await informarInconsistencia(db.app, t, base);
  assert.deepEqual(await informarInconsistencia(db.app, t, base), { ...r, repetida: true }, "reenvio não duplica");
  await informarInconsistencia(db.app, t, {
    chaveOperacao: chave(), tipo: "Aluno não aparece", nomeInformado: "Aluno Fictício Z", descricao: "Não aparece na lista (fictício)",
  });
  const minhas = await listarMinhasInconsistencias(db.app, t);
  assert.deepEqual(minhas.map((x) => [x.tipo, x.situacao, x.jornadaId === J.id]).sort(), [
    ["Aluno não aparece", "Aguardando conferência", false],
    ["Horário", "Aguardando conferência", true],
  ]);
  assert.deepEqual(await listarMinhasInconsistencias(db.app, sessao(P.outro)), []);
  const aud = JSON.stringify((await db.admin.query(`SELECT referencias FROM auditoria WHERE operacao = 'inconsistencia.esc-18'`)).rows);
  assert.ok(!/fictíci/i.test(aud));
  await assert.rejects(db.app.query(`UPDATE inconsistencia SET descricao = 'x', versao = versao + 1`), /não muda/);
});

test("ESC-13 · orientações aplicáveis por escopo, leitura da versão vigente e novidade na nova versão", async () => {
  const geral = await orientar("Orientação geral do núcleo (fictícia)");
  const individual = await orientar("Orientação individual (fictícia)", { jornada: J.id });
  await orientar("De outro núcleo (fictícia)", { nucleo: J.nucleo_id === "kids" ? "base-musical" : "kids" });
  const outraJornada = (await db.admin.query(`SELECT id FROM jornada WHERE id <> $1 AND nucleo_id = $2 LIMIT 1`, [J.id, J.nucleo_id])).rows[0]?.id;
  if (outraJornada) await orientar("De outra Jornada (fictícia)", { jornada: outraJornada });
  const t = sessao(P.titular);
  let os = await listarOrientacoes(db.app, t, J.id);
  assert.deepEqual(os.map((o) => o.orientacaoId).sort(), [geral, individual].sort(), "escopos cumulativos, só os compatíveis");
  assert.ok(os.every((o) => !o.lida));
  await assert.rejects(registrarLeituraOrientacao(db.app, sessao(P.outro), { jornadaId: J.id, orientacaoId: geral, versao: 1 }), { codigo: "E-PERM" });
  await assert.rejects(registrarLeituraOrientacao(db.app, t, { jornadaId: J.id, orientacaoId: geral, versao: 2 }), { codigo: "E-VER" });
  await registrarLeituraOrientacao(db.app, t, { jornadaId: J.id, orientacaoId: geral, versao: 1 });
  await registrarLeituraOrientacao(db.app, t, { jornadaId: J.id, orientacaoId: geral, versao: 1 });
  os = await listarOrientacoes(db.app, t, J.id);
  assert.equal(os.find((o) => o.orientacaoId === geral)?.lida, true);
  await versao(geral, 2, "Orientação geral revisada (fictícia)");
  os = await listarOrientacoes(db.app, t, J.id);
  const g = os.find((o) => o.orientacaoId === geral)!;
  assert.deepEqual([g.versao, g.texto, g.lida], [2, "Orientação geral revisada (fictícia)", false], "nova versão volta como novidade");
  // Gestão lê, mas não registra leitura.
  assert.equal((await listarOrientacoes(db.app, sessao(P.direcao, ["direcao"]), J.id)).length, 2);
  await assert.rejects(
    registrarLeituraOrientacao(db.app, sessao(P.direcao, ["direcao"]), { jornadaId: J.id, orientacaoId: geral, versao: 2 }),
    { codigo: "E-PERM" },
  );
});

test("ESC-01 · retrato das orientações vigentes no primeiro registro, mantido na correção", async () => {
  const oc = (
    await db.app.query(
      `INSERT INTO ocorrencia_aula (origem, data, hora_inicio, tipo, descricao) VALUES ('portal', current_date, '09:00', 'individual', 'Aula fictícia') RETURNING id`,
    )
  ).rows[0].id;
  await db.app.query(`INSERT INTO ocorrencia_participante (ocorrencia_id, jornada_id) VALUES ($1, $2)`, [oc, J.id]);
  const t = sessao(P.titular);
  const base = { ocorrenciaId: oc, realizada: true, foco: "Foco", trabalho: "Trabalho", participacoes: [{ jornadaId: J.id, presenca: "presente" }] };
  await registrarAula(db.app, t, { ...base, versaoEsperada: 0, chaveOperacao: chave() });
  const nova = await orientar("Publicada depois do registro (fictícia)");
  await registrarAula(db.app, t, { ...base, versaoEsperada: 1, chaveOperacao: chave(), motivoCorrecao: "Ajuste" });
  const retratos = (
    await db.admin.query(
      `SELECT v.versao, v.retrato_orientacoes AS r FROM registro_aula_versao v JOIN registro_aula a ON a.id = v.registro_id
        WHERE a.ocorrencia_id = $1 ORDER BY v.versao`,
      [oc],
    )
  ).rows;
  assert.equal(retratos.length, 2);
  assert.deepEqual(retratos[0].r, retratos[1].r, "correção mantém o retrato");
  const ids = retratos[0].r[0].orientacoes.map((x: { orientacaoId: string }) => x.orientacaoId);
  assert.equal(ids.length, 2);
  assert.ok(!ids.includes(nova));
});
