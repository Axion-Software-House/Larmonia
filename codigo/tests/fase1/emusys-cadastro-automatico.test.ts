// BC-D-02 · A releitura do Emusys cria o que falta (Pessoa, Jornada, titular),
// aplica troca de professor e aponta disciplina sem mapeamento. SOMENTE
// simulador e dados sintéticos: nenhuma chamada ao Emusys, nenhuma credencial real.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { criarBancoTeste, type BancoTeste } from "./banco.ts";
import { criarSimulador, TOKEN_SINTETICO } from "../fixtures/emusys-simulador.ts";
import { criarConectorEmusys } from "../../src/server/servicos/emusys/cliente.ts";
import { mapearDisciplina } from "../../src/server/servicos/emusys/configuracao.ts";
import { executarReconciliacao } from "../../src/server/servicos/emusys/sincronizacao.ts";
import { JORNADA_ATIVA_SQL, jornadaAtiva } from "../../src/server/servicos/jornada-ativa.ts";
import { registrarTransicaoAutorizada, TROCA_DEFINITIVA } from "../../src/server/servicos/titularidade.ts";
import type { SessaoPortal } from "../../src/server/identidade/sessao.ts";
import { criarConta } from "../../src/server/servicos/contas.ts";

let db: BancoTeste;
let n = 0;
const P: Record<string, string> = {};
const pedido = (decididoPor: string) => ({ chaveOperacao: "teste-bcd02-" + ++n, decididoPor });
const conector = (matriculas: unknown[]) =>
  criarConectorEmusys({
    transporte: criarSimulador({ matriculas }).transporte,
    obterCredencial: () => TOKEN_SINTETICO,
    esperar: async () => {},
    tentativas429: 1,
    intervaloMinimoMs: 0,
  });
const mat = (
  id: number,
  aluno: number,
  status: string,
  disciplinas: { disciplina_id: number; tipo: string; id_professor?: number; nome?: string }[],
  nascimento = "2016-03-10",
) => ({
  id,
  status,
  aluno: { id: aluno, nome: `Aluno Cadastro ${aluno}`, data_nascimento: nascimento },
  responsavel: { nome: "Contratante" },
  contrato_atual: { disciplinas },
  qtd_contratos: 1,
});
const D31 = (prof: number) => ({ disciplina_id: 31, tipo: "individual", id_professor: prof, nome: "Piano Cadastro" });
const rodar = (m: unknown[]) => executarReconciliacao(db.app, conector(m));
const q = async (sql: string, p: unknown[] = []) => (await db.admin.query(sql, p)).rows;
const titulares = (aluno: string) =>
  q(
    `SELECT vp.id_externo AS prof, t.inicio::text AS inicio, t.fim::text AS fim
       FROM periodo_titularidade t JOIN jornada j ON j.id = t.jornada_id
       JOIN vinculo_integracao v ON v.pessoa_id = j.pessoa_id AND v.tipo = 'pessoa'
       JOIN vinculo_integracao vp ON vp.profissional_id = t.profissional_id AND vp.tipo = 'profissional'
      WHERE v.id_externo = $1 AND t.tipo = 'titular' ORDER BY t.inicio, t.registrado_em`,
    [aluno],
  );
const contar = async (tabela: string) =>
  (await q(`SELECT count(*)::int AS n FROM ${tabela}`))[0].n as number;

before(async () => {
  db = await criarBancoTeste();
  Object.assign(P, db.profissionais);
  await criarConta(db.app, pedido(P.coordenacao), {
    profissionalId: P.direcao,
    nome: "Direção Cadastro",
    email: "direcao-bcd02@exemplo.invalid",
    competencias: ["direcao"],
  });
  await mapearDisciplina(db.app, pedido(P.direcao), { disciplinaId: "31", modalidade: "regular" });
  await mapearDisciplina(db.app, pedido(P.direcao), { disciplinaId: "32", modalidade: "regular" });
});
after(async () => {
  await db?.encerrar();
});

test("BC-D-02 · aluno novo e rematriculado: cria Pessoa, Jornada, vigência e titular; disciplina sem mapeamento vira divergência", async () => {
  const r = await rodar([
    mat(9001, 801, "ativa", [D31(301)]),
    mat(9002, 802, "ativa", [D31(301)]),
    mat(9003, 803, "ativa", [{ disciplina_id: 99, tipo: "individual", id_professor: 302 }]),
  ]);
  assert.equal(r.cadastros?.executado, true);
  assert.equal(r.cadastros?.jornadasCriadas, 2);
  assert.equal(r.cadastros?.pessoasCriadas, 2);
  assert.equal(r.cadastros?.disciplinasSemMapeamento, 1);
  const j = await q(
    `SELECT v.id_externo AS aluno, j.nucleo_id, j.descricao FROM jornada j
       JOIN vinculo_integracao v ON v.pessoa_id = j.pessoa_id AND v.tipo = 'pessoa' ORDER BY 1`,
  );
  assert.deepEqual(j.map((x) => [x.aluno, x.nucleo_id, x.descricao]), [
    ["801", "formacao-musical-7", "Piano Cadastro"],
    ["802", "formacao-musical-7", "Piano Cadastro"],
  ]);
  assert.equal((await titulares("801"))[0].prof, "301");
  assert.equal(await contar("vigencia_curricular"), 2);
  const ms = await q(`SELECT id_matricula_emusys FROM matricula_emusys ORDER BY 1`);
  assert.ok(ms.some((x) => x.id_matricula_emusys === "9001"), "matrícula do aluno novo gravada");
  const d = await q(
    `SELECT referencias FROM divergencia_integracao
      WHERE tipo = 'disciplina_sem_mapeamento_institucional' AND situacao = 'aberta'`,
  );
  assert.equal(d.length, 1);
  assert.equal(d[0].referencias.disciplinaId, "99");
  const a = await q(`SELECT ator_id, referencias FROM auditoria WHERE operacao = 'conector.emusys.cadastro-automatico'`);
  assert.equal(a.length, 1);
  assert.equal(a[0].ator_id, null, "execução agendada: ator técnico");
  assert.match(a[0].referencias.autorizacao, /Direção/);
});

test("BC-D-02 · segunda execução não duplica nada", async () => {
  const antes = [await contar("jornada"), await contar("pessoa"), await contar("periodo_titularidade"), await contar("profissional")];
  const r = await rodar([
    mat(9001, 801, "ativa", [D31(301)]),
    mat(9002, 802, "ativa", [D31(301)]),
    mat(9003, 803, "ativa", [{ disciplina_id: 99, tipo: "individual", id_professor: 302 }]),
  ]);
  assert.equal(r.cadastros?.jornadasCriadas, 0);
  assert.equal(r.cadastros?.trocasProfessor, 0);
  const depois = [await contar("jornada"), await contar("pessoa"), await contar("periodo_titularidade"), await contar("profissional")];
  assert.deepEqual(depois, antes);
  const d = await q(`SELECT 1 FROM divergencia_integracao WHERE tipo = 'disciplina_sem_mapeamento_institucional'`);
  assert.equal(d.length, 1, "a divergência não se repete");
});

test("BC-D-02 · rematrícula em nova disciplina de aluno já cadastrado cria a Jornada", async () => {
  const r = await rodar([
    mat(9001, 801, "ativa", [D31(301)]),
    mat(9002, 802, "ativa", [D31(301), { disciplina_id: 32, tipo: "individual", id_professor: 302 }]),
  ]);
  assert.equal(r.cadastros?.jornadasCriadas, 1);
  assert.equal(r.cadastros?.pessoasCriadas, 0);
  assert.equal((await q(`SELECT 1 FROM jornada WHERE disciplina_emusys_id = '32'`)).length, 1);
});

test("BC-D-02 · troca de professor no Emusys: encerra o período anterior, abre o novo e guarda o histórico", async () => {
  // Jornadas criadas hoje: recua o início do titular para a troca valer já.
  await db.admin.query(`ALTER TABLE periodo_titularidade DISABLE TRIGGER USER`);
  await db.admin.query(`UPDATE periodo_titularidade SET inicio = current_date - 30`);
  await db.admin.query(`ALTER TABLE periodo_titularidade ENABLE TRIGGER USER`);
  const r = await rodar([
    mat(9001, 801, "ativa", [D31(302)]),
    mat(9002, 802, "ativa", [D31(301), { disciplina_id: 32, tipo: "individual", id_professor: 302 }]),
  ]);
  assert.equal(r.cadastros?.trocasProfessor, 1);
  const t = await titulares("801");
  assert.equal(t.length, 2);
  assert.deepEqual(t.map((x) => x.prof), ["301", "302"]);
  assert.ok(t[0].fim && t[1].fim === null, "anterior encerrado, novo aberto");
  assert.equal((await q(`SELECT 1 FROM periodo_titularidade t JOIN jornada j ON j.id = t.jornada_id
      JOIN vinculo_integracao v ON v.pessoa_id = j.pessoa_id WHERE v.id_externo = '801' AND t.tipo = 'titular' AND t.fim IS NULL`)).length, 1);
  const a = await q(`SELECT referencias FROM auditoria WHERE operacao = 'titularidade.esc-36'`);
  assert.equal(a[0].referencias.origem, "emusys");
  // Repetir não troca de novo.
  const r2 = await rodar([
    mat(9001, 801, "ativa", [D31(302)]),
    mat(9002, 802, "ativa", [D31(301), { disciplina_id: 32, tipo: "individual", id_professor: 302 }]),
  ]);
  assert.equal(r2.cadastros?.trocasProfessor, 0);
  assert.equal((await titulares("801")).length, 2);
});

test("BC-D-02 · troca definitiva feita no Portal não é desfeita se o Emusys não mudou", async () => {
  // 802: titular 301 no Emusys; Coordenação trocou para 302 no Portal (versão sobe).
  const j = (await q(`SELECT j.id, j.versao FROM jornada j JOIN vinculo_integracao v ON v.pessoa_id = j.pessoa_id
      WHERE v.id_externo = '802' AND j.disciplina_emusys_id = '31'`))[0];
  const p302 = (await q(`SELECT profissional_id FROM vinculo_integracao WHERE tipo = 'profissional' AND id_externo = '302'`))[0].profissional_id;
  await db.admin.query(`UPDATE periodo_titularidade SET fim = current_date - 1 WHERE jornada_id = $1 AND fim IS NULL`, [j.id]).catch(() => undefined);
  await db.admin.query(
    `INSERT INTO periodo_titularidade (jornada_id, profissional_id, tipo, inicio, registrado_por) VALUES ($1, $2, 'titular', current_date, $3)`,
    [j.id, p302, P.coordenacao],
  );
  await db.admin.query(`UPDATE jornada SET versao = versao + 1 WHERE id = $1`, [j.id]);
  const r = await rodar([
    mat(9001, 801, "ativa", [D31(302)]),
    mat(9002, 802, "ativa", [D31(301), { disciplina_id: 32, tipo: "individual", id_professor: 302 }]),
  ]);
  assert.equal(r.cadastros?.trocasProfessor, 0);
  assert.equal((await titulares("802")).at(-1)?.prof, "302");
});

test("BC-D-02 · sem Direção vigente nada é criado e o motivo fica no resultado", async () => {
  await db.admin.query(`UPDATE conta SET situacao = 'bloqueada' WHERE profissional_id = $1`, [P.direcao]);
  const antes = await contar("jornada");
  const r = await rodar([mat(9010, 810, "ativa", [D31(301)])]);
  assert.equal(r.cadastros?.executado, false);
  assert.equal(r.cadastros?.motivo, "sem_direcao_vigente");
  assert.equal(await contar("jornada"), antes);
  await db.admin.query(`UPDATE conta SET situacao = 'ativa' WHERE profissional_id = $1`, [P.direcao]);
});

test("BC-D-02 · regra única de Jornada ativa: matrícula inativa ou excluída, titular encerrado e dado sem Emusys", async () => {
  const ativa = async (aluno: string, disc: string) =>
    jornadaAtiva(
      db.admin,
      (await q(
        `SELECT j.id FROM jornada j JOIN vinculo_integracao v ON v.pessoa_id = j.pessoa_id AND v.tipo = 'pessoa'
          WHERE v.id_externo = $1 AND j.disciplina_emusys_id = $2`,
        [aluno, disc],
      ))[0].id,
    );
  const todas = [
    mat(9001, 801, "ativa", [D31(302)]),
    mat(9002, 802, "ativa", [D31(301), { disciplina_id: 32, tipo: "individual", id_professor: 302 }]),
  ];
  await rodar(todas);
  assert.equal(await ativa("801", "31"), true);
  assert.equal(await ativa("802", "32"), true);
  // Dado fictício sem Emusys continua ativo.
  const semEmusys = await q(`SELECT id FROM jornada WHERE disciplina_emusys_id IS NULL`);
  for (const x of semEmusys) assert.equal(await jornadaAtiva(db.admin, x.id), true);
  const total = (await q(`SELECT count(*)::int AS n FROM jornada j WHERE ${JORNADA_ATIVA_SQL("j")}`))[0].n;
  assert.equal(total, await contar("jornada"));
  // Titular encerrado (sem sucessor): não ativa.
  await db.admin.query(
    `UPDATE periodo_titularidade SET fim = current_date - 1 WHERE fim IS NULL AND jornada_id IN
       (SELECT j.id FROM jornada j JOIN vinculo_integracao v ON v.pessoa_id = j.pessoa_id
         WHERE v.id_externo = '802' AND j.disciplina_emusys_id = '32')`,
  );
  assert.equal(await ativa("802", "32"), false);
  // Matrícula finalizada no Emusys: não ativa; as demais seguem.
  await rodar([todas[0], mat(9002, 802, "inativa", [D31(301), { disciplina_id: 32, tipo: "individual", id_professor: 302 }])]);
  assert.equal(await ativa("802", "31"), false);
  assert.equal(await ativa("801", "31"), true);
  // Matrícula excluída (some da leitura): não ativa, histórico preservado.
  await rodar([todas[1]]);
  assert.equal(await ativa("801", "31"), false);
  assert.equal((await titulares("801")).length, 2, "histórico preservado");
});

test("BC-D-02 · via autorizada (a da rota) descarta origemExterna: sem aulas previstas segue E-VAL", async () => {
  const j = (await q(
    `SELECT j.id, j.versao FROM jornada j JOIN vinculo_integracao v ON v.pessoa_id = j.pessoa_id AND v.tipo = 'pessoa'
      WHERE v.id_externo = '802' AND j.disciplina_emusys_id = '31'`,
  ))[0];
  const sessao = {
    contaId: "00000000-0000-0000-0000-000000000000",
    profissionalId: P.direcao,
    competencias: ["direcao"],
    segundoFatorAtivo: true,
  } as unknown as SessaoPortal;
  const antes = await contar("periodo_titularidade");
  await assert.rejects(
    registrarTransicaoAutorizada(db.app, sessao, {
      jornadaId: j.id,
      versaoEsperada: j.versao,
      chaveOperacao: "teste-bcd02-origem-externa",
      tipo: TROCA_DEFINITIVA,
      profissionalId: P.coordenacao,
      inicio: "2999-01-01",
      origemExterna: "emusys",
    }),
    { codigo: "E-VAL" },
  );
  assert.equal(await contar("periodo_titularidade"), antes);
});
