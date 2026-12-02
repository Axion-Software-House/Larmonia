/**
 * Simulador do Emusys para os testes de contrato do INT-01.
 *
 * SOMENTE DADOS SINTÉTICOS. Nenhum nome, documento ou valor corresponde a
 * pessoa real. O CPF, o endereço e os campos financeiros existem aqui de
 * propósito, para provar que a minimização os descarta.
 *
 * Imita a resposta oficial e a documentação pública 1.8.3: cabeçalho `token`
 * (Bearer recusado), limite com X-RateLimit-* e HTTP 429, objeto completo em
 * GET /matriculas, envelopes `{ items, paginacao }` (paginação por cursor),
 * `{ professores }` e `{ instrumentos }`, e aulas com `alunos[]`.
 */
import type {
  RespostaHttp,
  TransporteLeitura,
} from "../../src/server/servicos/emusys/cliente.ts";

export const TOKEN_SINTETICO = "tok-sintetico-NAO-REAL-0001";

export const MATRICULAS_SINTETICAS = [
  {
    id: 9001,
    status: "ativa",
    lead_id: 7001,
    aluno: {
      id: 501,
      lead_id: 7001,
      nome: "Aluno Sintético A",
      cpf: "000.000.000-00",
      endereco: { rua: "Rua Fictícia, 0", cidade: "Cidade Exemplo" },
      email: "aluno.a@exemplo.invalid",
    },
    responsavel: {
      nome: "Contratante Sintético A",
      cpf: "111.111.111-11",
      telefone: "(00) 0000-0000",
      endereco: "Rua Fictícia, 1",
    },
    contrato_atual: {
      valor_mensal: 123.45,
      forma_pagamento: "boleto",
      data_original_ultima_aula: "2027-06-30",
      disciplinas: [
        { disciplina_id: 11, tipo: "individual", id_professor: 301 },
      ],
    },
    qtd_contratos: 2,
    motivo_inativa: null,
    financeiro: { parcelas_em_aberto: 1, saldo: 99.9 },
  },
  {
    id: 9002,
    status: "inativa",
    lead_id: 7002,
    aluno: { id: 502, nome: "Aluno Sintético B", cpf: "222.222.222-22" },
    responsavel: { nome: "Aluno Sintético B" },
    contrato_atual: {
      disciplinas: [
        { disciplina_id: 12, tipo: "turma", id_professor: 302 },
        { disciplina_id: 99, tipo: "individual", id_professor: 303 },
      ],
    },
    qtd_contratos: 1,
    motivo_inativa: "Concluída",
  },
];

export const PROFESSORES_SINTETICOS = [
  { id: 301, nome: "Prof(a) Sintético 1", cpf: "333.333.333-33", salario: 1 },
  { id: 302, nome: "Prof(a) Sintético 2" },
  { id: 303, nome: "Prof(a) Sintético 3" },
];

const aula = (
  id: number,
  alunos: number[],
  curso_id: number,
  tipo: string,
  data: string,
  profs: number[],
  cancelada = false,
) => ({
  id,
  tipo,
  curso_id,
  curso_nome: "Disciplina Sintética",
  cancelada,
  data_hora_inicio: data + " 10:00:00",
  professores: profs.map((p) => ({
    id: p,
    nome: "Prof(a)",
    email: "p@exemplo.invalid",
  })),
  alunos: alunos.map((a) => ({
    id_aluno: a,
    nome_aluno: "Aluno",
    email_responsavel: "r@exemplo.invalid",
    telefone_responsavel: "(00) 0000-0000",
  })),
  anotacoes: "Anotação livre sintética",
});

export const AULAS_SINTETICAS = [
  aula(1, [501], 11, "individual", "2026-11-02", [301]),
  aula(2, [501], 11, "individual", "2026-11-09", [302]),
  aula(3, [501], 11, "individual", "2026-11-16", [302]),
  aula(4, [501], 11, "individual", "2026-11-23", [304], true),
  aula(5, [502, 503], 12, "turma", "2026-11-03", [302, 303]),
];

export const INSTRUMENTOS_SINTETICOS = [
  { id: 1, nome: "Instrumento Exemplo 1" },
  { id: 2, nome: "Instrumento Exemplo 2" },
];

export interface Chamada {
  url: string;
  cabecalhos: Record<string, string>;
}

export interface OpcoesSimulador {
  /** Quantas respostas 429 dar antes de responder normalmente. */
  respostas429?: number;
  /** Valor do X-RateLimit-Reset nas respostas 429. */
  reset?: string;
  /** Status fixo para forçar falhas (por exemplo, 500). */
  statusForcado?: number;
  /** Lança exceção de rede contendo o token na mensagem. */
  falhaDeRede?: boolean;
  /** Matrículas servidas (padrão: MATRICULAS_SINTETICAS). */
  matriculas?: unknown[];
}

export function criarSimulador(op: OpcoesSimulador = {}) {
  const chamadas: Chamada[] = [];
  let restam429 = op.respostas429 ?? 0;
  const matriculas = op.matriculas ?? MATRICULAS_SINTETICAS;

  const resposta = (
    status: number,
    corpo: unknown,
    cab: Record<string, string> = {},
  ): RespostaHttp => ({
    status,
    cabecalho: (n) => {
      const k = Object.keys(cab).find(
        (x) => x.toLowerCase() === n.toLowerCase(),
      );
      return k ? cab[k] : null;
    },
    json: async () => structuredClone(corpo),
  });

  const transporte: TransporteLeitura = async (url, cabecalhos) => {
    chamadas.push({ url, cabecalhos: { ...cabecalhos } });
    if (op.falhaDeRede)
      throw new Error(
        `ECONNRESET ao chamar ${url} com token ${cabecalhos.token}`,
      );
    if ("authorization" in cabecalhos || "Authorization" in cabecalhos)
      return resposta(401, { erro: "Bearer não aceito" });
    if (cabecalhos.token !== TOKEN_SINTETICO)
      return resposta(401, { erro: "token inválido" });
    if (restam429 > 0) {
      restam429--;
      return resposta(
        429,
        { erro: "limite" },
        {
          "X-RateLimit-Limit": "120",
          "X-RateLimit-Remaining": "0",
          "X-RateLimit-Reset": op.reset ?? "2",
        },
      );
    }
    if (op.statusForcado) return resposta(op.statusForcado, { erro: "falha" });

    const u = new URL(url);
    const caminho = u.pathname.replace(/^\/v1/, "");
    const pagina = <T>(itens: T[]) => {
      const limite = Number(u.searchParams.get("limite") ?? "20");
      const ini = Number(u.searchParams.get("cursor") ?? "0");
      const fim = ini + limite;
      return {
        items: itens.slice(ini, fim),
        paginacao: {
          proximo_cursor: fim < itens.length ? String(fim) : null,
          tem_mais: fim < itens.length,
          limite,
        },
      };
    };
    const cab = {
      "X-RateLimit-Limit": "120",
      "X-RateLimit-Remaining": "119",
      "X-RateLimit-Reset": "60",
    };
    switch (caminho) {
      case "/matriculas":
        return resposta(200, pagina(matriculas), cab);
      case "/professores":
        return resposta(200, { professores: PROFESSORES_SINTETICOS }, cab);
      case "/instrumentos":
        return resposta(
          200,
          { instrumentos: INSTRUMENTOS_SINTETICOS, status: "ok" },
          cab,
        );
      case "/aulas": {
        const p = u.searchParams.get("pessoa_id");
        return resposta(
          200,
          pagina(
            AULAS_SINTETICAS.filter((a) =>
              a.alunos.some((x) => String(x.id_aluno) === p),
            ),
          ),
          cab,
        );
      }
      default:
        return resposta(404, { erro: "não encontrado" });
    }
  };

  return { transporte, chamadas };
}
