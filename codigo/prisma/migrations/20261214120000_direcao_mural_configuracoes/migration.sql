-- Módulo da Direção · parte A: mural institucional (EN-30; ESC-38; C-01, P-01)
-- e configurações institucionais (EN-37; ESC-43; PDV-06; D-05).
--
-- - Publicação do mural: Coordenação ou Direção; versões só por inclusão;
--   retirar preserva o histórico; público "todos os professores" ou um
--   professor; sem anexo.
-- - Configurações: valores indispensáveis no servidor, versionados e
--   auditados; só a Direção altera (PDV-06), com motivo e vigência.

CREATE TABLE "mural_publicacao" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "categoria" TEXT NOT NULL,
    "titulo" TEXT NOT NULL,
    "descricao" TEXT NOT NULL,
    "situacao" TEXT NOT NULL,
    "inicio" DATE,
    "fim" DATE,
    -- Nulo: todos os professores.
    "publico_profissional_id" UUID,
    "prioridade" TEXT NOT NULL DEFAULT 'Normal',
    "ordem" INTEGER NOT NULL DEFAULT 0,
    "acao_texto" TEXT,
    "acao_destino" TEXT,
    "versao" INTEGER NOT NULL DEFAULT 1,
    "criada_por" UUID NOT NULL,
    "criada_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizada_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "mural_publicacao_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "mural_publicacao_situacao_check" CHECK ("situacao" IN ('Rascunho', 'Publicado', 'Programado', 'Retirado')),
    CONSTRAINT "mural_publicacao_prioridade_check" CHECK ("prioridade" IN ('Normal', 'Destaque')),
    CONSTRAINT "mural_publicacao_ordem_check" CHECK ("ordem" >= 0),
    CONSTRAINT "mural_publicacao_vigencia_check" CHECK ("fim" IS NULL OR "inicio" IS NULL OR "fim" >= "inicio"),
    CONSTRAINT "mural_publicacao_programado_check" CHECK ("situacao" <> 'Programado' OR "inicio" IS NOT NULL),
    CONSTRAINT "mural_publicacao_acao_check" CHECK (("acao_texto" IS NULL) = ("acao_destino" IS NULL)),
    CONSTRAINT "mural_publicacao_campos_check" CHECK (char_length(btrim("categoria")) > 0
      AND char_length(btrim("titulo")) > 0 AND char_length(btrim("descricao")) > 0)
);
ALTER TABLE "mural_publicacao" ADD CONSTRAINT "mural_publicacao_publico_profissional_id_fkey"
  FOREIGN KEY ("publico_profissional_id") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "mural_publicacao" ADD CONSTRAINT "mural_publicacao_criada_por_fkey"
  FOREIGN KEY ("criada_por") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "mural_publicacao_versao" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "publicacao_id" UUID NOT NULL,
    "versao" INTEGER NOT NULL,
    "dados" JSONB NOT NULL,
    "origem" TEXT NOT NULL,
    "autor_id" UUID NOT NULL,
    "registrado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "mural_publicacao_versao_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "mural_publicacao_versao_origem_check" CHECK ("origem" IN ('coordenacao', 'direcao'))
);
CREATE UNIQUE INDEX "mural_publicacao_versao_key" ON "mural_publicacao_versao"("publicacao_id", "versao");
ALTER TABLE "mural_publicacao_versao" ADD CONSTRAINT "mural_publicacao_versao_publicacao_id_fkey"
  FOREIGN KEY ("publicacao_id") REFERENCES "mural_publicacao"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "mural_publicacao_versao" ADD CONSTRAINT "mural_publicacao_versao_autor_id_fkey"
  FOREIGN KEY ("autor_id") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Configurações institucionais (uma versão vigente por vez).
CREATE TABLE "configuracao_institucional" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "versao" INTEGER NOT NULL,
    "valores" JSONB NOT NULL,
    "vigencia" DATE NOT NULL,
    "motivo" TEXT NOT NULL,
    "autor_id" UUID NOT NULL,
    "registrado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "configuracao_institucional_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "configuracao_institucional_motivo_check" CHECK (char_length(btrim("motivo")) > 0)
);
CREATE UNIQUE INDEX "configuracao_institucional_versao_key" ON "configuracao_institucional"("versao");
ALTER TABLE "configuracao_institucional" ADD CONSTRAINT "configuracao_institucional_autor_id_fkey"
  FOREIGN KEY ("autor_id") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TRIGGER "mural_publicacao_versionada" BEFORE UPDATE OR DELETE ON "mural_publicacao"
  FOR EACH ROW EXECUTE FUNCTION "versao_sequencial"();
CREATE TRIGGER "mural_publicacao_versao_so_inclusao" BEFORE UPDATE OR DELETE ON "mural_publicacao_versao"
  FOR EACH ROW EXECUTE FUNCTION "registro_so_inclusao"();
CREATE TRIGGER "configuracao_institucional_so_inclusao" BEFORE UPDATE OR DELETE ON "configuracao_institucional"
  FOR EACH ROW EXECUTE FUNCTION "registro_so_inclusao"();

GRANT SELECT, INSERT, UPDATE ON "mural_publicacao" TO "larmonia_app";
GRANT SELECT, INSERT ON "mural_publicacao_versao", "configuracao_institucional" TO "larmonia_app";
