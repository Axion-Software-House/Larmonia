-- F2 · C-14 (ESC-36): persistir o motivo/observação da substituição ou troca
-- definitiva em `periodo_titularidade`, mantendo a imutabilidade histórica.

ALTER TABLE "periodo_titularidade" ADD COLUMN "motivo" TEXT;

CREATE OR REPLACE FUNCTION "periodo_titularidade_historico"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'Período de titularidade não é apagado.' USING ERRCODE = 'insufficient_privilege';
  END IF;
  IF OLD."fim" IS NOT NULL
     OR NEW."id" <> OLD."id" OR NEW."jornada_id" <> OLD."jornada_id"
     OR NEW."profissional_id" <> OLD."profissional_id" OR NEW."tipo" <> OLD."tipo"
     OR NEW."inicio" <> OLD."inicio" OR NEW."registrado_em" <> OLD."registrado_em"
     OR NEW."registrado_por" <> OLD."registrado_por"
     OR NEW."motivo" IS DISTINCT FROM OLD."motivo" THEN
    RAISE EXCEPTION 'Período de titularidade é histórico: só o encerramento é permitido.'
      USING ERRCODE = 'insufficient_privilege';
  END IF;
  RETURN NEW;
END $$;
