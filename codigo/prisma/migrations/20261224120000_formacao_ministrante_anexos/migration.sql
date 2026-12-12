-- F2 · Formação MIL: ministrante por oferta (F-12 reaberta), estados de
-- presença, conclusão e devolutiva, material da oferta e anexos (VJ-15
-- liberada para a Formação). Decisão da Direção de 11/12/2026, registrada em
-- docs/DECISAO-FORMACAO-MIL-ANEXOS-MINISTRANTE.md.

-- 1. Tipos, origem e alvo do registro --------------------------------------
ALTER TABLE "formacao_registro" DROP CONSTRAINT "formacao_registro_tipo_check";
ALTER TABLE "formacao_registro" ADD CONSTRAINT "formacao_registro_tipo_check" CHECK ("tipo" IN (
  'oferta', 'interesse', 'reflexao', 'aplicacao', 'formacao_externa', 'validacao_externa',
  'encaminhamento', 'sintese', 'presenca', 'conclusao', 'devolutiva', 'material'));
ALTER TABLE "formacao_registro" DROP CONSTRAINT "formacao_registro_origem_check";
ALTER TABLE "formacao_registro" ADD CONSTRAINT "formacao_registro_origem_check"
  CHECK ("origem" IN ('professor', 'coordenacao', 'direcao', 'ministrante'));
ALTER TABLE "formacao_registro" DROP CONSTRAINT "formacao_registro_alvo_check";
ALTER TABLE "formacao_registro" ADD CONSTRAINT "formacao_registro_alvo_check" CHECK (
  ("tipo" IN ('oferta', 'material') AND "oferta_id" IS NOT NULL AND "professor_id" IS NULL)
  OR ("tipo" IN ('interesse', 'reflexao', 'aplicacao', 'encaminhamento', 'presenca', 'conclusao', 'devolutiva')
      AND "oferta_id" IS NOT NULL AND "professor_id" IS NOT NULL)
  OR ("tipo" IN ('formacao_externa', 'validacao_externa', 'sintese')
      AND "oferta_id" IS NULL AND "professor_id" IS NOT NULL));

-- 2. Estados de cada tipo, também no banco (guia funcional F-03, F-05) ------
ALTER TABLE "formacao_registro" ADD CONSTRAINT "formacao_registro_estados_check" CHECK (
  CASE "tipo"
    WHEN 'oferta' THEN "campos"->>'Tipo' IN ('Formação', 'LPM', 'Protocolo')
    WHEN 'interesse' THEN "campos"->>'Interesse' IN ('Tenho interesse', 'Preciso de informações', 'Não participarei nesta edição')
    WHEN 'validacao_externa' THEN "campos"->>'Situação' IN ('Solicitar complemento', 'Reconhecida', 'Não reconhecida')
    WHEN 'encaminhamento' THEN "campos"->>'Caráter' IN ('Recomendado', 'Combinado no acompanhamento')
    WHEN 'presenca' THEN "campos"->>'Situação' IN ('Presente', 'Ausente', 'Dispensado')
    WHEN 'conclusao' THEN "campos"->>'Situação' IN ('Concluída', 'Não concluída')
    ELSE true
  END);

-- 3. Ministrante por oferta (histórico; uma designação aberta por oferta) ---
CREATE TABLE "formacao_ministrante" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "oferta_id" UUID NOT NULL,
    "profissional_id" UUID NOT NULL,
    "designado_por" UUID NOT NULL,
    "inicio" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "fim" TIMESTAMPTZ(3),
    "encerrado_por" UUID,
    CONSTRAINT "formacao_ministrante_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "formacao_ministrante_fim_check" CHECK (("fim" IS NULL) = ("encerrado_por" IS NULL))
);
CREATE UNIQUE INDEX "formacao_ministrante_aberta_key" ON "formacao_ministrante"("oferta_id") WHERE "fim" IS NULL;
CREATE INDEX "formacao_ministrante_profissional_id_idx" ON "formacao_ministrante"("profissional_id");
ALTER TABLE "formacao_ministrante" ADD CONSTRAINT "formacao_ministrante_oferta_id_fkey"
  FOREIGN KEY ("oferta_id") REFERENCES "formacao_oferta"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "formacao_ministrante" ADD CONSTRAINT "formacao_ministrante_profissional_id_fkey"
  FOREIGN KEY ("profissional_id") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "formacao_ministrante" ADD CONSTRAINT "formacao_ministrante_designado_por_fkey"
  FOREIGN KEY ("designado_por") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "formacao_ministrante" ADD CONSTRAINT "formacao_ministrante_encerrado_por_fkey"
  FOREIGN KEY ("encerrado_por") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE FUNCTION "formacao_ministrante_historico"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'Designação de ministrante não é apagada.' USING ERRCODE = 'insufficient_privilege';
  END IF;
  IF OLD."fim" IS NOT NULL OR NEW."id" <> OLD."id" OR NEW."oferta_id" <> OLD."oferta_id"
     OR NEW."profissional_id" <> OLD."profissional_id" OR NEW."designado_por" <> OLD."designado_por"
     OR NEW."inicio" <> OLD."inicio" THEN
    RAISE EXCEPTION 'Designação de ministrante é histórica: só o encerramento é permitido.'
      USING ERRCODE = 'insufficient_privilege';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER "formacao_ministrante_historico" BEFORE UPDATE OR DELETE ON "formacao_ministrante"
  FOR EACH ROW EXECUTE FUNCTION "formacao_ministrante_historico"();

-- 4. Anexos (VJ-15 liberada para a Formação) -------------------------------
CREATE TABLE "formacao_anexo" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "registro_id" UUID NOT NULL,
    "nome" TEXT NOT NULL,
    "mime" TEXT NOT NULL,
    "tamanho" INTEGER NOT NULL,
    "sha256" TEXT NOT NULL,
    "conteudo" BYTEA NOT NULL,
    "autor_id" UUID NOT NULL,
    "registrado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "formacao_anexo_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "formacao_anexo_mime_check" CHECK ("mime" IN ('application/pdf', 'image/png', 'image/jpeg', 'text/plain')),
    CONSTRAINT "formacao_anexo_tamanho_check" CHECK (
      "tamanho" BETWEEN 1 AND 2097152 AND "tamanho" = octet_length("conteudo")),
    CONSTRAINT "formacao_anexo_nome_check" CHECK (char_length(btrim("nome")) BETWEEN 1 AND 200),
    CONSTRAINT "formacao_anexo_sha256_check" CHECK ("sha256" ~ '^[0-9a-f]{64}$')
);
CREATE INDEX "formacao_anexo_registro_id_idx" ON "formacao_anexo"("registro_id");
ALTER TABLE "formacao_anexo" ADD CONSTRAINT "formacao_anexo_registro_id_fkey"
  FOREIGN KEY ("registro_id") REFERENCES "formacao_registro"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "formacao_anexo" ADD CONSTRAINT "formacao_anexo_autor_id_fkey"
  FOREIGN KEY ("autor_id") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
CREATE TRIGGER "formacao_anexo_so_inclusao" BEFORE UPDATE OR DELETE ON "formacao_anexo"
  FOR EACH ROW EXECUTE FUNCTION "registro_so_inclusao"();

GRANT SELECT, INSERT, UPDATE ON "formacao_ministrante" TO "larmonia_app";
GRANT SELECT, INSERT ON "formacao_anexo" TO "larmonia_app";
