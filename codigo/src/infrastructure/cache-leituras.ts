/**
 * Cache de leituras da API (BC-X-02). Puro (sem React nem rede) para ser
 * testável. Regras: cada resposta pertence ao seu caminho; uma gravação
 * invalida tudo e muda a geração, então um GET iniciado antes da gravação
 * não repovoa o cache com dado anterior a ela.
 *
 * Validade de 5 minutos: o guardado só aparece enquanto a tela relê o
 * servidor (toda abertura relê), para a volta a uma tela ser imediata.
 */
export interface CacheLeituras {
  ler<T>(caminho: string | null): T | undefined;
  geracao(): number;
  /** Guarda a resposta só se `geracao` ainda é a atual; devolve se guardou. */
  gravar(caminho: string, dados: unknown, geracao: number): boolean;
  limpar(): void;
}

export function criarCacheLeituras(
  agora: () => number = Date.now,
  validadeMs = 5 * 60_000,
): CacheLeituras {
  const mapa = new Map<string, { d: unknown; t: number }>();
  let gen = 0;
  return {
    ler<T>(caminho: string | null) {
      if (!caminho) return undefined;
      const e = mapa.get(caminho);
      return e && agora() - e.t < validadeMs ? (e.d as T) : undefined;
    },
    geracao: () => gen,
    gravar(caminho, d, geracao) {
      if (geracao !== gen) return false;
      mapa.set(caminho, { d, t: agora() });
      return true;
    },
    limpar() {
      gen += 1;
      mapa.clear();
    },
  };
}

/**
 * O que a tela mostra para o caminho atual:
 * - resposta já lida para ESSE caminho, ou cache válido DESSE caminho
 *   (carregando=false; a leitura revalida em silêncio);
 * - sem nenhum dos dois, mantém os dados anteriores com carregando=true
 *   (a tela não pisca na navegação entre datas) até a resposta chegar.
 */
export function estadoLeitura<T>(
  caminho: string | null,
  lido: { caminho: string; dados: T } | undefined,
  concluido: string | null,
  cache: CacheLeituras,
): { dados: T | undefined; carregando: boolean } {
  const proprio = caminho && lido?.caminho === caminho ? lido.dados : undefined;
  const emCache = proprio === undefined ? cache.ler<T>(caminho) : undefined;
  const dados = proprio ?? emCache ?? lido?.dados;
  return {
    dados,
    carregando:
      !!caminho &&
      proprio === undefined &&
      emCache === undefined &&
      concluido !== caminho,
  };
}
