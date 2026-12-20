-- Nivelamento (M4): matrizes MIL publicadas (ESC-46, serviço), mapa de
-- nivelamento do professor (EN-13; ESC-07; P-08), validação das exceções
-- "Não aplicável" (ESC-29) e orientação de leitura (ESC-25; C-08).
--
-- - Matriz por instrumento, publicada por procedimento autorizado pela
--   Direção (sem tela na V1.0), em versões: a publicação nova não altera a
--   anterior. Conteúdo pedagógico da MIL, sem dado pessoal.
-- - Mapa: cada revisão do professor é uma versão imutável, ligada à versão
--   da matriz usada. Critérios por chave "nível-dimensão-critério"
--   (dimensões 1 = Conteúdo Musical e 2 = Conteúdo Técnico).
-- - Validação de exceção: vale para a exceção como estava (assinatura); se
--   a exceção muda, volta a aguardar validação.
-- - Pedido "Leitura pedagógica" aberto pela Coordenação (origem "leitura").

-- 1. Matrizes
CREATE TABLE "matriz_mil" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "instrumento" TEXT NOT NULL,
    "versao" INTEGER NOT NULL,
    -- [{ "title": ..., "columns": [[foco], [musical], [técnico], [indicadores]] }, ...]
    "niveis" JSONB NOT NULL,
    "decidido_por" UUID NOT NULL,
    "referencia" TEXT,
    "publicada_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "matriz_mil_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "matriz_mil_niveis_check" CHECK (jsonb_typeof("niveis") = 'array' AND jsonb_array_length("niveis") > 0),
    CONSTRAINT "matriz_mil_instrumento_check" CHECK (char_length(btrim("instrumento")) > 0)
);
CREATE UNIQUE INDEX "matriz_mil_key" ON "matriz_mil"(lower(btrim("instrumento")), "versao");
ALTER TABLE "matriz_mil" ADD CONSTRAINT "matriz_mil_decidido_por_fkey"
  FOREIGN KEY ("decidido_por") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- 2. Mapa de nivelamento
CREATE TABLE "mapa_nivelamento" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "jornada_id" UUID NOT NULL,
    -- Versão de conteúdo vigente (entrega do professor).
    "versao_conteudo" INTEGER NOT NULL,
    -- Controle de concorrência (versão esperada).
    "versao" INTEGER NOT NULL DEFAULT 1,
    "criado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "mapa_nivelamento_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "mapa_nivelamento_jornada_id_key" ON "mapa_nivelamento"("jornada_id");
ALTER TABLE "mapa_nivelamento" ADD CONSTRAINT "mapa_nivelamento_jornada_id_fkey"
  FOREIGN KEY ("jornada_id") REFERENCES "jornada"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "mapa_versao" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "mapa_id" UUID NOT NULL,
    "versao_conteudo" INTEGER NOT NULL,
    "matriz_id" UUID NOT NULL,
    -- { "n-a-i": { "state", "reason"?, "duration"?, "review"? } }
    "conteudos" JSONB NOT NULL,
    -- Observação por nível e dimensão ("n-a").
    "notas" JSONB NOT NULL DEFAULT '{}',
    -- Revisão confirmada por nível e dimensão ("n-a").
    "revisados" JSONB NOT NULL DEFAULT '{}',
    "autor_id" UUID NOT NULL,
    "data" DATE NOT NULL DEFAULT CURRENT_DATE,
    "registrado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "mapa_versao_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "mapa_versao_key" ON "mapa_versao"("mapa_id", "versao_conteudo");
ALTER TABLE "mapa_versao" ADD CONSTRAINT "mapa_versao_mapa_id_fkey"
  FOREIGN KEY ("mapa_id") REFERENCES "mapa_nivelamento"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "mapa_versao" ADD CONSTRAINT "mapa_versao_matriz_id_fkey"
  FOREIGN KEY ("matriz_id") REFERENCES "matriz_mil"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "mapa_versao" ADD CONSTRAINT "mapa_versao_autor_id_fkey"
  FOREIGN KEY ("autor_id") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "mapa_excecao_validacao" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "mapa_id" UUID NOT NULL,
    "chave" TEXT NOT NULL,
    -- Assinatura da exceção validada (situação, motivo, duração, revisão).
    "assinatura" TEXT NOT NULL,
    "situacao" TEXT NOT NULL,
    "nota" TEXT NOT NULL,
    "origem" TEXT NOT NULL,
    "autor_id" UUID NOT NULL,
    "registrado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "mapa_excecao_validacao_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "mapa_excecao_validacao_situacao_check" CHECK ("situacao" IN ('Validado', 'Devolvido para ajuste')),
    CONSTRAINT "mapa_excecao_validacao_origem_check" CHECK ("origem" IN ('coordenacao', 'direcao')),
    CONSTRAINT "mapa_excecao_validacao_nota_check" CHECK (char_length(btrim("nota")) > 0)
);
CREATE INDEX "mapa_excecao_validacao_mapa_id_idx" ON "mapa_excecao_validacao"("mapa_id", "chave");
ALTER TABLE "mapa_excecao_validacao" ADD CONSTRAINT "mapa_excecao_validacao_mapa_id_fkey"
  FOREIGN KEY ("mapa_id") REFERENCES "mapa_nivelamento"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "mapa_excecao_validacao" ADD CONSTRAINT "mapa_excecao_validacao_autor_id_fkey"
  FOREIGN KEY ("autor_id") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- 3. Pedido "Leitura pedagógica" (ESC-25): nasce da Coordenação.
ALTER TABLE "pedido_apoio" DROP CONSTRAINT "pedido_apoio_origem_check";
ALTER TABLE "pedido_apoio" ADD CONSTRAINT "pedido_apoio_origem_check"
  CHECK ("origem" IN ('professor', 'singular', 'leitura'));
ALTER TABLE "pedido_apoio" DROP CONSTRAINT "pedido_apoio_campos_check";
ALTER TABLE "pedido_apoio" ADD CONSTRAINT "pedido_apoio_campos_check" CHECK (
  char_length(btrim("assunto")) > 0 AND char_length(btrim("contexto")) > 0
  AND ("origem" <> 'professor' OR cardinality("estrategias") > 0));

-- Proteções
CREATE TRIGGER "matriz_mil_so_inclusao" BEFORE UPDATE OR DELETE ON "matriz_mil"
  FOR EACH ROW EXECUTE FUNCTION "registro_so_inclusao"();
CREATE TRIGGER "mapa_nivelamento_versionado" BEFORE UPDATE OR DELETE ON "mapa_nivelamento"
  FOR EACH ROW EXECUTE FUNCTION "versao_sequencial"();
CREATE TRIGGER "mapa_versao_so_inclusao" BEFORE UPDATE OR DELETE ON "mapa_versao"
  FOR EACH ROW EXECUTE FUNCTION "registro_so_inclusao"();
CREATE TRIGGER "mapa_excecao_validacao_so_inclusao" BEFORE UPDATE OR DELETE ON "mapa_excecao_validacao"
  FOR EACH ROW EXECUTE FUNCTION "registro_so_inclusao"();

GRANT SELECT, INSERT ON "matriz_mil", "mapa_versao", "mapa_excecao_validacao" TO "larmonia_app";
GRANT SELECT, INSERT, UPDATE ON "mapa_nivelamento" TO "larmonia_app";
