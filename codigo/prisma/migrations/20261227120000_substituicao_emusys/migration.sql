-- BC-C-05 / BC-D-04 · Substituição pontual reconhecida pela agenda do Emusys
-- e webhook de aula cancelada.
-- Decisão da Direção de 20/12/2026 (docs/DECISAO-DADOS-REAIS-PRODUCAO.md).
--
-- 1. `origem` e `origem_ref`: de onde veio o período ("emusys") e a aula
--    (id da aula no Emusys) que o motivou. Nulos nos períodos registrados no Portal.
-- 2. Desfazer sem apagar histórico: o período muda de tipo para
--    'substituicao_cancelada' (uma única vez, sem outra alteração), com
--    data/hora e autor do cancelamento. Como todas as consultas de acesso e de
--    titularidade filtram por tipo ('titular' ou 'substituicao'), o período
--    cancelado deixa de valer sem mudar nenhuma delas.
-- 3. Evento 'aula_cancelada' no registro técnico dos webhooks.

ALTER TABLE "periodo_titularidade"
  ADD COLUMN "origem" TEXT,
  ADD COLUMN "origem_ref" TEXT,
  ADD COLUMN "cancelada_em" TIMESTAMPTZ(3),
  ADD COLUMN "cancelada_por" UUID,
  ADD COLUMN "cancelada_motivo" TEXT;

ALTER TABLE "periodo_titularidade" ADD CONSTRAINT "periodo_titularidade_cancelada_por_fkey"
  FOREIGN KEY ("cancelada_por") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "periodo_titularidade" DROP CONSTRAINT "periodo_titularidade_tipo_check";
ALTER TABLE "periodo_titularidade" ADD CONSTRAINT "periodo_titularidade_tipo_check"
  CHECK ("tipo" IN ('titular', 'substituicao', 'substituicao_cancelada'));
ALTER TABLE "periodo_titularidade" ADD CONSTRAINT "periodo_titularidade_cancelamento_check"
  CHECK (("tipo" = 'substituicao_cancelada') = ("cancelada_em" IS NOT NULL));

CREATE INDEX "periodo_titularidade_origem_ref_idx" ON "periodo_titularidade"("origem_ref")
  WHERE "origem_ref" IS NOT NULL;

CREATE OR REPLACE FUNCTION "periodo_titularidade_historico"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'Período de titularidade não é apagado.' USING ERRCODE = 'insufficient_privilege';
  END IF;
  -- Cancelamento de substituição: única mudança permitida em período encerrado.
  IF OLD."tipo" = 'substituicao' AND NEW."tipo" = 'substituicao_cancelada'
     AND OLD."cancelada_em" IS NULL AND NEW."cancelada_em" IS NOT NULL
     AND NEW."cancelada_por" IS NOT NULL
     AND NEW."id" = OLD."id" AND NEW."jornada_id" = OLD."jornada_id"
     AND NEW."profissional_id" = OLD."profissional_id"
     AND NEW."inicio" = OLD."inicio" AND NEW."fim" IS NOT DISTINCT FROM OLD."fim"
     AND NEW."registrado_em" = OLD."registrado_em" AND NEW."registrado_por" = OLD."registrado_por"
     AND NEW."motivo" IS NOT DISTINCT FROM OLD."motivo"
     AND NEW."origem" IS NOT DISTINCT FROM OLD."origem"
     AND NEW."origem_ref" IS NOT DISTINCT FROM OLD."origem_ref" THEN
    RETURN NEW; -- cancelada_motivo é gravado junto com o cancelamento
  END IF;
  IF OLD."fim" IS NOT NULL
     OR NEW."id" <> OLD."id" OR NEW."jornada_id" <> OLD."jornada_id"
     OR NEW."profissional_id" <> OLD."profissional_id" OR NEW."tipo" <> OLD."tipo"
     OR NEW."inicio" <> OLD."inicio" OR NEW."registrado_em" <> OLD."registrado_em"
     OR NEW."registrado_por" <> OLD."registrado_por"
     OR NEW."motivo" IS DISTINCT FROM OLD."motivo"
     OR NEW."origem" IS DISTINCT FROM OLD."origem"
     OR NEW."origem_ref" IS DISTINCT FROM OLD."origem_ref"
     OR NEW."cancelada_em" IS DISTINCT FROM OLD."cancelada_em"
     OR NEW."cancelada_por" IS DISTINCT FROM OLD."cancelada_por"
     OR NEW."cancelada_motivo" IS DISTINCT FROM OLD."cancelada_motivo" THEN
    RAISE EXCEPTION 'Período de titularidade é histórico: só o encerramento é permitido.'
      USING ERRCODE = 'insufficient_privilege';
  END IF;
  RETURN NEW;
END $$;

ALTER TABLE "evento_integracao" DROP CONSTRAINT "evento_integracao_tipo_check";
ALTER TABLE "evento_integracao" ADD CONSTRAINT "evento_integracao_tipo_check" CHECK ("tipo" IN (
  'matricula_nova', 'matricula_alterada', 'matricula_finalizacao', 'matricula_renovacao',
  'matricula_trancamento', 'matricula_excluida', 'matricula_aviso_previo_adicionado',
  'matricula_aviso_previo_editado', 'matricula_aviso_previo_removido', 'aula_cancelada'));

-- 4. BC-D-04 · Carimbo das leituras completas de matrículas disparadas por
-- webhook: no máximo uma por intervalo para toda a escola (as instâncias da
-- Vercel não dividem memória). Sem dado pessoal.
CREATE TABLE "carimbo_conector" (
    "chave" TEXT NOT NULL,
    "em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "carimbo_conector_pkey" PRIMARY KEY ("chave")
);
GRANT SELECT, INSERT, UPDATE ON "carimbo_conector" TO "larmonia_app";
