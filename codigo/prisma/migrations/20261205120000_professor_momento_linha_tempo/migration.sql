-- Módulo do professor · incremento 1
--
-- 1. Momento Atual da Jornada (EN-12, ESC-03, P-05): uma linha por versão;
--    a vigente é a de maior versão. Só o titular vigente registra. Histórico
--    protegido: sem UPDATE e sem DELETE.
-- 2. Linha do tempo (ESC-60): evento de atividade em nome do autor do ato de
--    origem, ligado às Jornadas envolvidas. É registro pedagógico (categoria
--    B), não auditoria técnica (RQ-13). Só inclusão.

-- 1. Momento Atual
CREATE TABLE "momento_atual" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "jornada_id" UUID NOT NULL,
    "versao" INTEGER NOT NULL,
    "objetivo" TEXT NOT NULL,
    "foco_atual" TEXT NOT NULL,
    "conteudos" TEXT NOT NULL,
    "estrategias" TEXT NOT NULL,
    "cuidados" TEXT NOT NULL,
    "proxima_revisao" DATE NOT NULL,
    "autor_id" UUID NOT NULL,
    -- Data operacional do registro (relógio do banco).
    "data_referencia" DATE NOT NULL,
    "registrado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "momento_atual_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "momento_atual_versao_check" CHECK ("versao" >= 1),
    CONSTRAINT "momento_atual_campos_check" CHECK (
      char_length(btrim("objetivo")) > 0 AND char_length(btrim("foco_atual")) > 0
      AND char_length(btrim("conteudos")) > 0 AND char_length(btrim("estrategias")) > 0
      AND char_length(btrim("cuidados")) > 0)
);
CREATE UNIQUE INDEX "momento_atual_jornada_versao_key" ON "momento_atual"("jornada_id", "versao");
ALTER TABLE "momento_atual" ADD CONSTRAINT "momento_atual_jornada_id_fkey"
  FOREIGN KEY ("jornada_id") REFERENCES "jornada"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "momento_atual" ADD CONSTRAINT "momento_atual_autor_id_fkey"
  FOREIGN KEY ("autor_id") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- 2. Linha do tempo
CREATE TABLE "evento_atividade" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "titulo" TEXT NOT NULL,
    "texto" TEXT NOT NULL DEFAULT '',
    "autor_id" UUID NOT NULL,
    -- Operação de origem (ex.: momento-atual.esc-03) e o registro criado por ela.
    "operacao" TEXT NOT NULL,
    "referencia_id" UUID,
    "registrado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "evento_atividade_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "evento_atividade_titulo_check" CHECK (char_length(btrim("titulo")) > 0)
);
ALTER TABLE "evento_atividade" ADD CONSTRAINT "evento_atividade_autor_id_fkey"
  FOREIGN KEY ("autor_id") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "evento_atividade_jornada" (
    "evento_id" UUID NOT NULL,
    "jornada_id" UUID NOT NULL,
    CONSTRAINT "evento_atividade_jornada_pkey" PRIMARY KEY ("evento_id", "jornada_id")
);
CREATE INDEX "evento_atividade_jornada_jornada_id_idx" ON "evento_atividade_jornada"("jornada_id");
ALTER TABLE "evento_atividade_jornada" ADD CONSTRAINT "evento_atividade_jornada_evento_id_fkey"
  FOREIGN KEY ("evento_id") REFERENCES "evento_atividade"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "evento_atividade_jornada" ADD CONSTRAINT "evento_atividade_jornada_jornada_id_fkey"
  FOREIGN KEY ("jornada_id") REFERENCES "jornada"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- 3. Histórico protegido: só inclusão.
CREATE FUNCTION "registro_so_inclusao"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'Registro histórico: só inclusão (%).', TG_TABLE_NAME
    USING ERRCODE = 'insufficient_privilege';
END $$;
CREATE TRIGGER "momento_atual_so_inclusao" BEFORE UPDATE OR DELETE ON "momento_atual"
  FOR EACH ROW EXECUTE FUNCTION "registro_so_inclusao"();
CREATE TRIGGER "evento_atividade_so_inclusao" BEFORE UPDATE OR DELETE ON "evento_atividade"
  FOR EACH ROW EXECUTE FUNCTION "registro_so_inclusao"();
CREATE TRIGGER "evento_atividade_jornada_so_inclusao" BEFORE UPDATE OR DELETE ON "evento_atividade_jornada"
  FOR EACH ROW EXECUTE FUNCTION "registro_so_inclusao"();

-- 4. Permissões da aplicação: só leitura e inclusão.
GRANT SELECT, INSERT ON "momento_atual", "evento_atividade", "evento_atividade_jornada" TO "larmonia_app";
