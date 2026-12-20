/**
 * Entrada protegida do Portal: só quem tem sessão válida abre as telas.
 *
 * Roda no servidor (runtime Node do Proxy do Next 16) antes de cada tela e
 * confere a sessão como as rotas da API: cookie do Better Auth, conta ativa
 * e segundo fator quando exigido (`lerSessao`). Sem sessão, ou se a
 * conferência falhar, a pessoa vai para o acesso (S-01) com o endereço
 * pedido em `voltar` (deny-by-default).
 *
 * Ficam abertos só o acesso (S-01, inclusive o primeiro acesso), a
 * recuperação de acesso (S-04) e a API, que confere a sessão em cada rota.
 * Esconder telas não basta: as operações continuam autorizadas no servidor.
 */
import { NextResponse, type NextRequest } from "next/server";
import { poolAplicacao } from "@/server/db/conexao";
import { autenticacao } from "@/server/identidade/instancia";
import { lerSessao } from "@/server/identidade/sessao";
import { exigeSegundoFator } from "@/server/identidade/competencias";

const ABERTAS = ["/login/", "/compartilhado/s-04/"];

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const caminho = pathname.endsWith("/") ? pathname : pathname + "/";
  if (ABERTAS.some((a) => caminho.startsWith(a))) return NextResponse.next();
  let autorizado = false;
  try {
    const s = await lerSessao(autenticacao(), poolAplicacao(), request.headers);
    autorizado =
      !!s && (!exigeSegundoFator(s.competencias) || s.segundoFatorAtivo);
  } catch {
    autorizado = false;
  }
  if (autorizado) return NextResponse.next();
  const destino = new URL("/login/", request.url);
  if (pathname !== "/") destino.searchParams.set("voltar", pathname + search);
  return NextResponse.redirect(destino);
}

export const config = {
  // Fora: API (cada rota exige a sessão), arquivos do Next e arquivos com
  // extensão (ícones, logo, imagens da marca).
  matcher: ["/((?!api/|_next/|nova/api/|.*\\.[A-Za-z0-9]+$).*)"],
};
