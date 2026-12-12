// F2 · Conversões puras das respostas do Atendimento (A-01), da Área Técnica
// (T-01 a T-04) e dos chamados (T-04, P-15, S-11). As regras ficam no
// servidor (tests/fase1/atendimento-tecnico.test.ts).
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  camposAlterados,
  chamadoComoTicket,
  grupoDoVinculo,
  pessoaDaFila,
  referenciaCurta,
  situacaoExecucao,
  type ChamadoServidor,
  type ItemFilaAtendimentoServidor,
  type VersaoRegistroTecnicoServidor,
} from "../src/domain/atendimento-tecnico-servidor.ts";

test("A-01 · nome da fila: pessoa da Jornada, senão o nome informado", () => {
  const base = { pessoaNome: null, nomeInformado: null } as unknown as ItemFilaAtendimentoServidor;
  assert.equal(pessoaDaFila({ ...base, pessoaNome: "Helena" }), "Helena");
  assert.equal(pessoaDaFila({ ...base, nomeInformado: "Aluno novo" }), "Aluno novo");
  assert.equal(pessoaDaFila(base), "Aluno não encontrado");
});

test("registros técnicos · campos alterados entre versões (vazio na primeira)", () => {
  const v = (versao: number, campos: Record<string, string>): VersaoRegistroTecnicoServidor => ({
    versao,
    campos,
    origem: "tecnico",
    autorNome: "Técnico",
    registradoEm: "2026-12-11T10:00:00.000Z",
  });
  const versoes = [v(2, { A: "1", B: "novo" }), v(1, { A: "1", B: "antigo" })];
  assert.deepEqual(camposAlterados(versoes, 0, ["A", "B", "C"]), ["B"]);
  assert.deepEqual(camposAlterados(versoes, 1, ["A", "B"]), []);
});

test("T-01 e T-02 · rótulos técnicos sem nome", () => {
  assert.equal(situacaoExecucao("em_dia"), "Em dia");
  assert.equal(situacaoExecucao("limitada_429"), "Limitada pelo Emusys (429)");
  assert.equal(situacaoExecucao(undefined), "Sem execução registrada");
  assert.equal(referenciaCurta("ab12cd34-0000-4000-8000-000000000000"), "AB12CD34");
  const p = { pessoaId: "x", matriculas: [], jornadas: [] };
  assert.equal(grupoDoVinculo({ ...p, vinculo: null }), "Sem identificador Emusys");
  assert.equal(
    grupoDoVinculo({ ...p, vinculo: { idExterno: "1", situacao: "sem_correspondente", criadoEm: "", agendaLidaEm: null } }),
    "Sem correspondente no Emusys",
  );
  assert.equal(
    grupoDoVinculo({ ...p, vinculo: { idExterno: "1", situacao: "ativo", criadoEm: "", agendaLidaEm: null } }),
    "Com identificador Emusys",
  );
});

test("chamados · formato das telas, com eventos como histórico e sem complementos inventados", () => {
  const c: ChamadoServidor = {
    id: "c1",
    area: "professor",
    solicitanteNome: "Prof(a) Marina Alves",
    proprio: true,
    assunto: "Navegação ou botão",
    tela: "P-04",
    ocorrido: "hoje",
    texto: "Não salva",
    situacao: "Correção disponibilizada",
    versao: 2,
    registradoEm: "2026-12-11T10:00:00.000Z",
    atualizadoEm: "2026-12-11T11:00:00.000Z",
    eventos: [
      {
        acao: "Retorno técnico",
        texto: "Corrigido",
        situacaoDepois: "Correção disponibilizada",
        origem: "tecnico",
        autorNome: "Técnico Fictício",
        registradoEm: "2026-12-11T11:00:00.000Z",
      },
    ],
  };
  const t = chamadoComoTicket(c);
  assert.equal(t.kind, "Navegação ou botão");
  assert.equal(t.state, "Correção disponibilizada");
  assert.equal(t.version, 2);
  assert.equal(t.requester, "professor");
  assert.equal(t.proprio, true);
  assert.deepEqual(t.history, [
    { text: "Corrigido", author: "Técnico Fictício", at: "2026-12-11T11:00:00.000Z", state: "Correção disponibilizada", action: "Retorno técnico" },
  ]);
  assert.ok(!("complements" in t));
});
