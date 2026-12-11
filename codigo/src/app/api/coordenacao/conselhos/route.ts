/**
 * F2 · C-11 · CT-20 · GET /api/coordenacao/conselhos/: lista as discussões
 * do Conselho Pedagógico Singular com apenas o recorte compartilhável.
 */
import { comSessao } from "@/server/http/rota";
import { listarConselhos } from "@/server/servicos/coordenacao/conselho";

export const dynamic = "force-dynamic";

export function GET(r: Request) {
  return comSessao(r, (db, sessao) => listarConselhos(db, sessao));
}
