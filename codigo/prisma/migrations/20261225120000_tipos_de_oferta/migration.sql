-- C-13 · Tipos de oferta cadastrados pela Direção (BC-C-02; decisão do
-- responsável técnico em 20/12/2026, docs/DECISAO-TIPOS-DE-OFERTA.md).
-- Os dois tipos que já existiam entram como semente; "oferta.tipo" passa a
-- referenciar o nome do tipo em vez do CHECK fixo. Ofertas antigas seguem
-- válidas (os dois nomes existem na tabela).

CREATE TABLE "tipo_oferta" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "nome" TEXT NOT NULL,
    "finalidade" TEXT NOT NULL,
    "situacao" TEXT NOT NULL DEFAULT 'ativa',
    "criado_por" UUID,
    "versao" INTEGER NOT NULL DEFAULT 1,
    "criado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "tipo_oferta_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "tipo_oferta_nome_key" UNIQUE ("nome"),
    CONSTRAINT "tipo_oferta_situacao_check" CHECK ("situacao" IN ('ativa', 'inativa')),
    CONSTRAINT "tipo_oferta_campos_check" CHECK (char_length(btrim("nome")) > 0 AND char_length(btrim("finalidade")) > 0)
);
-- Sem duplicar por diferença de maiúsculas.
CREATE UNIQUE INDEX "tipo_oferta_nome_minusculo_key" ON "tipo_oferta" (lower(btrim("nome")));
ALTER TABLE "tipo_oferta" ADD CONSTRAINT "tipo_oferta_criado_por_fkey"
  FOREIGN KEY ("criado_por") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

INSERT INTO "tipo_oferta" ("nome", "finalidade") VALUES
  ('Encontro Musical', 'Experiência coletiva da Jornada Musical.'),
  ('Sessão Musical', 'Segundo encontro semanal em grupo, com objetivo específico.');

ALTER TABLE "oferta" DROP CONSTRAINT "oferta_tipo_check";
ALTER TABLE "oferta" ADD CONSTRAINT "oferta_tipo_fkey"
  FOREIGN KEY ("tipo") REFERENCES "tipo_oferta"("nome") ON DELETE RESTRICT ON UPDATE RESTRICT;

GRANT SELECT, INSERT ON "tipo_oferta" TO "larmonia_app";
