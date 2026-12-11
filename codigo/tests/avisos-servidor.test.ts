// S-02 · Avisos do Portal: conversão pura AvisoServidor -> Notice.
import { test } from "node:test";
import assert from "node:assert/strict";
import { avisoComoNotice, type AvisoServidor } from "../src/domain/avisos-servidor.ts";

test("avisoComoNotice converte itens do Professor preservando ícone, tom e ação", () => {
  const casos: Array<[AvisoServidor, { icon: string; tone: string; action: string }]> = [
    [
      {
        id: "p:lesson-1",
        kicker: "Registro de aula pendente",
        nome: "Helena",
        meta: "10/12/2026",
        tela: "P-04",
        parametros: { j: "j1", o: "o1" },
        pendente: true,
      },
      { icon: "edit_note", tone: "orange", action: "Resolver" },
    ],
    [
      {
        id: "p:lesson-2",
        kicker: "Registro de aula pendente",
        nome: "Helena",
        meta: "10/12/2026",
        tela: "P-10",
        parametros: { j: "j1", o: "o2" },
        pendente: true,
      },
      { icon: "edit_note", tone: "orange", action: "Resolver" },
    ],
    [
      {
        id: "p:report-1",
        kicker: "Ajuste no relatório",
        nome: "Helena",
        tela: "P-09",
        parametros: { j: "j1" },
        pendente: true,
      },
      { icon: "description", tone: "orange", action: "Resolver" },
    ],
    [
      {
        id: "p:map-1",
        kicker: "Mapa sem avaliação",
        nome: "Helena",
        tela: "P-08",
        parametros: { j: "j1" },
        pendente: true,
      },
      { icon: "tune", tone: "yellow", action: "Resolver" },
    ],
    [
      {
        id: "p:recital-1",
        kicker: "Preparação para o Recital",
        nome: "Helena",
        tela: "P-07",
        parametros: { j: "j1" },
        pendente: true,
      },
      { icon: "celebration", tone: "yellow", action: "Resolver" },
    ],
    [
      {
        id: "p:reply-1",
        kicker: "Responder à orientação",
        nome: "Helena",
        tela: "P-06",
        parametros: { j: "j1", s: "s1" },
        pendente: true,
      },
      { icon: "forum", tone: "blue", action: "Resolver" },
    ],
    [
      {
        id: "p:nov-1",
        kicker: "Nova orientação pedagógica",
        nome: "Helena",
        meta: "Formação Musical 7+",
        tela: "P-06",
        parametros: { j: "j1", s: "s1" },
        pendente: false,
      },
      { icon: "lightbulb", tone: "blue", action: "Abrir" },
    ],
  ];

  for (const [entrada, esperado] of casos) {
    const out = avisoComoNotice(entrada);
    assert.equal(out.id, entrada.id);
    assert.equal(out.kicker, entrada.kicker);
    assert.equal(out.name, entrada.nome);
    assert.equal(out.meta, entrada.meta);
    assert.equal(out.screen, entrada.tela);
    assert.deepEqual(out.params, entrada.parametros);
    assert.equal(out.icon, esperado.icon);
    assert.equal(out.tone, esperado.tone);
    assert.equal(out.action, esperado.action);
  }
});

test("avisoComoNotice converte pedido da Coordenação para C-03", () => {
  const out = avisoComoNotice({
    id: "c:ped-1",
    kicker: "Pedido de apoio · Aguardando orientação",
    nome: "Helena · Violão",
    meta: "Repertório",
    tela: "C-03",
    parametros: { s: "ped-1" },
    pendente: true,
  });
  assert.equal(out.icon, "forum");
  assert.equal(out.tone, "blue");
  assert.equal(out.action, "Analisar");
  assert.equal(out.screen, "C-03");
  assert.deepEqual(out.params, { s: "ped-1" });
});
