export const screenRoutes: Record<string, string> = {
  "S-11": "/compartilhado/s-11/",
  "P-01": "/professor/inicio/",
  "P-02": "/professor/alunos/",
  "P-03": "/professor/jornada/",
  "P-04": "/professor/registro/",
  "P-05": "/professor/momento/",
  "P-06": "/professor/apoio/",
  "P-07": "/professor/experiencias/",
  "P-08": "/professor/nivelamento/",
  "P-09": "/professor/relatorio/",
  "P-10": "/professor/substituicao/",
  "P-11": "/professor/pendencias/",
  "P-12": "/professor/orientacoes/",
  "P-13": "/professor/historico/",
  "P-14": "/professor/inconsistencia/",
  "P-15": "/professor/perfil/",
  "P-16": "/professor/evolucao/",
  "P-17": "/professor/orientacao-pedagogica/",
  "P-18": "/professor/agenda/",
  "P-19": "/professor/planejamento/",
  "C-01": "/coordenacao/inicio/",
  "C-02": "/coordenacao/pedidos/",
  "C-03": "/coordenacao/pedido/",
  "C-04": "/coordenacao/professores/",
  "C-05": "/coordenacao/jornada/",
  "C-06": "/coordenacao/ciclos/",
  "C-07": "/coordenacao/relatorios/",
  "C-08": "/coordenacao/nivelamento/",
  "C-09": "/coordenacao/experiencias/",
  "C-10": "/coordenacao/inconsistencias/",
  "C-11": "/coordenacao/singular/",
  "C-12": "/coordenacao/recital/",
  "C-13": "/coordenacao/encontros/",
  "C-14": "/coordenacao/transicoes/",
  "D-01": "/direcao/d-01/",
  "D-02": "/direcao/d-02/",
  "D-03": "/direcao/d-03/",
  "D-04": "/direcao/d-04/",
  "D-05": "/direcao/d-05/",
  // Entrada do Portal: rota própria (a raiz redireciona para cá).
  "S-01": "/login/",
  "S-02": "/compartilhado/s-02/",
  "S-03": "/compartilhado/s-03/",
  "S-04": "/compartilhado/s-04/",
  "S-05": "/compartilhado/s-05/",
  "S-06": "/compartilhado/s-06/",
  "S-07": "/compartilhado/s-07/",
  "S-08": "/compartilhado/s-08/",
  "S-09": "/compartilhado/s-09/",
  "S-10": "/compartilhado/s-10/",
  "A-01": "/atendimento/a-01/",
  "T-01": "/tecnico/t-01/",
  "T-02": "/tecnico/t-02/",
  "T-03": "/tecnico/t-03/",
  "T-04": "/tecnico/t-04/",
  "F-01": "/formacao/",
  "F-02": "/formacao/f-02/",
  "F-03": "/formacao/f-03/",
  "F-04": "/formacao/f-04/",
  "F-05": "/formacao/f-05/",
  "F-06": "/formacao/f-06/",
  "F-07": "/formacao/f-07/",
  "F-08": "/formacao/f-08/",
  "F-09": "/formacao/f-09/",
  "F-10": "/formacao/f-10/",
  "F-11": "/formacao/f-11/",
  // F-12 reaberta em 11/12/2026 (docs/DECISAO-FORMACAO-MIL-ANEXOS-MINISTRANTE.md).
  "F-12": "/formacao/f-12/",
};
export interface RouteParams {
  secao?: string;
  acting?: string;
  requester?: string;
  j?: string;
  o?: string;
  s?: string;
  g?: string;
  novo?: string;
  f?: string;
  modo?: string;
  /** C-05: pessoa selecionada na lista (identificador de pessoa). */
  a?: string;
  /** C-14: transição selecionada na fila. */
  t?: string;
  /** C-04: professor selecionado na lista. */
  prof?: string;
  /** C-06/C-07: ciclo selecionado ou de origem. */
  c?: string;
  /** C-04/C-05: `teste` exibe os registros de teste (demonstração e QA). */
  registros?: string;
  /** Item aberto numa lista (`Collection` id → `item-<id>`). */
  [item: `item-${string}`]: string | undefined;
}
export function hrefFor(screen: string, params: RouteParams = {}): string {
  if (screen === "P-17")
    return (
      hrefFor("P-03", { ...params, secao: "orientacoes" }) +
      "#orientacoes-pedagogicas"
    );
  const query = new URLSearchParams(
    Object.entries(params).filter(([, v]) => !!v) as [string, string][],
  ).toString();
  const route = screenRoutes[screen];
  return (route || "/#" + screen) + (query ? "?" + query : "");
}
