/**
 * F1.3 · GET /api/sessao/: situação da sessão para a S-01 decidir o
 * próximo passo (área inicial ou ativação do segundo fator). Devolve só
 * competências e segundo fator da própria conta: nenhum token, nenhum dado
 * institucional. Sem sessão válida: `{ autenticado: false }`.
 * F2 (10/12/2026): também o nome de exibição da própria conta, para o menu
 * lateral identificar quem está na sessão.
 */
import { poolAplicacao } from "@/server/db/conexao";
import { autenticacao } from "@/server/identidade/instancia";
import { lerSessao } from "@/server/identidade/sessao";
import { exigeSegundoFator } from "@/server/identidade/competencias";
import { nucleosVigentes } from "@/server/servicos/escopo-nucleos";

export const dynamic = "force-dynamic";

export async function GET(r: Request) {
  const pool = poolAplicacao();
  const s = await lerSessao(autenticacao(), pool, r.headers);
  const nome = s
    ? ((
        await pool.query<{ nome: string }>(`SELECT nome_exibicao AS nome FROM profissional WHERE id = $1`, [
          s.profissionalId,
        ])
      ).rows[0]?.nome ?? null)
    : null;
  const nucleos =
    s && s.competencias.includes("coordenacao")
      ? await nucleosVigentes(pool, s.profissionalId)
      : [];
  const corpo = s
    ? {
        autenticado: true,
        profissionalId: s.profissionalId,
        nome,
        competencias: s.competencias,
        nucleosVigentes: nucleos,
        segundoFatorExigido: exigeSegundoFator(s.competencias),
        segundoFatorAtivo: s.segundoFatorAtivo,
      }
    : { autenticado: false };
  return Response.json(corpo, { headers: { "Cache-Control": "no-store" } });
}
