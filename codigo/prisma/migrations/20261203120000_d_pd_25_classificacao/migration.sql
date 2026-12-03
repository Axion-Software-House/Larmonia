-- D-PD-25 · Adendo da Direção de 03/12/2026: classificação inicial por
-- matrícula e transição curricular decidida pela Coordenação.
--
-- 1. O mapeamento institucional deixa de fixar núcleo por disciplina e passa a
--    registrar a modalidade (IM1, IM2, IM3, regular, não contemplada). O
--    núcleo é classificado por matrícula, com a etapa IM explícita ou a idade.
--    Linhas antigas com núcleo continuam como histórico (o banco de produção
--    não tinha mapeamentos quando esta migração foi escrita).
-- 2. Vigência curricular da Jornada: classificação inicial, permanência e
--    transição, com fundamentação, autoridade, data da decisão e início da
--    vigência. Histórico protegido: sem DELETE e sem reescrita.
-- 3. Novos sinais na C-10: matrícula não classificada, alerta de idade na
--    etapa IM e idade de referência da etapa seguinte atingida.
--
-- A migração 20261202200000 já foi aplicada e não é editada.

-- 1. Mapeamento por modalidade
ALTER TABLE "mapeamento_disciplina" ADD COLUMN "modalidade" TEXT;
ALTER TABLE "mapeamento_disciplina" ALTER COLUMN "nucleo_id" DROP NOT NULL;
ALTER TABLE "mapeamento_disciplina" ADD CONSTRAINT "mapeamento_disciplina_modalidade_check"
  CHECK ("modalidade" IS NULL OR "modalidade" IN ('im1', 'im2', 'im3', 'regular', 'nao_contemplada'));
ALTER TABLE "mapeamento_disciplina" ADD CONSTRAINT "mapeamento_disciplina_alvo_check"
  CHECK ("modalidade" IS NOT NULL OR "nucleo_id" IS NOT NULL);

CREATE OR REPLACE FUNCTION "mapeamento_disciplina_historico"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'Mapeamento de disciplina não é apagado.' USING ERRCODE = 'insufficient_privilege';
  END IF;
  IF OLD."fim" IS NOT NULL
     OR NEW."id" <> OLD."id" OR NEW."disciplina_id" <> OLD."disciplina_id"
     OR NEW."tipo" IS DISTINCT FROM OLD."tipo" OR NEW."nucleo_id" IS DISTINCT FROM OLD."nucleo_id"
     OR NEW."modalidade" IS DISTINCT FROM OLD."modalidade"
     OR NEW."etapa" IS DISTINCT FROM OLD."etapa" OR NEW."decidido_por" <> OLD."decidido_por"
     OR NEW."inicio" <> OLD."inicio" OR NEW."registrado_em" <> OLD."registrado_em" THEN
    RAISE EXCEPTION 'Mapeamento é histórico: só o encerramento é permitido.'
      USING ERRCODE = 'insufficient_privilege';
  END IF;
  RETURN NEW;
END $$;

-- 2. Vigência curricular da Jornada
CREATE TABLE "vigencia_curricular" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "jornada_id" UUID NOT NULL,
    "tipo" TEXT NOT NULL,
    "nucleo_origem" TEXT,
    "etapa_origem" TEXT,
    "nucleo_id" TEXT NOT NULL,
    "etapa" TEXT,
    -- Fundamentação pedagógica e continuidade esperada (conteúdo; nunca na auditoria).
    "fundamentacao" TEXT,
    "continuidade_esperada" TEXT,
    -- Classificação inicial: data usada para calcular a idade.
    "data_referencia" DATE,
    "decidido_por" UUID NOT NULL,
    "decidido_em" DATE NOT NULL,
    "inicio" DATE NOT NULL,
    -- Quando a decisão passou a valer na Jornada (transição com início futuro: nula até lá).
    "aplicada_em" TIMESTAMPTZ(3),
    "registrado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "vigencia_curricular_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "vigencia_curricular_tipo_check"
      CHECK ("tipo" IN ('classificacao_inicial', 'permanencia', 'transicao')),
    CONSTRAINT "vigencia_curricular_fundamentacao_check"
      CHECK ("tipo" = 'classificacao_inicial'
             OR char_length(btrim(COALESCE("fundamentacao", ''))) > 0),
    CONSTRAINT "vigencia_curricular_origem_check"
      CHECK ("tipo" = 'classificacao_inicial' OR "nucleo_origem" IS NOT NULL),
    CONSTRAINT "vigencia_curricular_destino_check"
      CHECK ("tipo" <> 'transicao'
             OR "nucleo_origem" IS DISTINCT FROM "nucleo_id"
             OR "etapa_origem" IS DISTINCT FROM "etapa"),
    CONSTRAINT "vigencia_curricular_inicio_check" CHECK ("inicio" >= "decidido_em")
);
CREATE INDEX "vigencia_curricular_jornada_id_idx" ON "vigencia_curricular"("jornada_id");
-- No máximo uma transição aguardando vigência por Jornada.
CREATE UNIQUE INDEX "vigencia_curricular_pendente_key"
  ON "vigencia_curricular"("jornada_id") WHERE "tipo" = 'transicao' AND "aplicada_em" IS NULL;
ALTER TABLE "vigencia_curricular" ADD CONSTRAINT "vigencia_curricular_jornada_id_fkey"
  FOREIGN KEY ("jornada_id") REFERENCES "jornada"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "vigencia_curricular" ADD CONSTRAINT "vigencia_curricular_nucleo_id_fkey"
  FOREIGN KEY ("nucleo_id") REFERENCES "nucleo_formacao"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "vigencia_curricular" ADD CONSTRAINT "vigencia_curricular_nucleo_origem_fkey"
  FOREIGN KEY ("nucleo_origem") REFERENCES "nucleo_formacao"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "vigencia_curricular" ADD CONSTRAINT "vigencia_curricular_decidido_por_fkey"
  FOREIGN KEY ("decidido_por") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Histórico protegido: só se marca a aplicação (uma vez).
CREATE FUNCTION "vigencia_curricular_historico"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'Vigência curricular não é apagada.' USING ERRCODE = 'insufficient_privilege';
  END IF;
  IF OLD."aplicada_em" IS NOT NULL OR NEW."aplicada_em" IS NULL
     OR (to_jsonb(NEW) - 'aplicada_em') <> (to_jsonb(OLD) - 'aplicada_em') THEN
    RAISE EXCEPTION 'Vigência curricular é histórica: só a aplicação é registrada.'
      USING ERRCODE = 'insufficient_privilege';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER "vigencia_curricular_protegida" BEFORE UPDATE OR DELETE ON "vigencia_curricular"
  FOR EACH ROW EXECUTE FUNCTION "vigencia_curricular_historico"();

-- 3. Sinais curriculares para a Coordenação (C-05/C-10)
ALTER TABLE "divergencia_integracao" DROP CONSTRAINT "divergencia_integracao_tipo_check";
ALTER TABLE "divergencia_integracao" ADD CONSTRAINT "divergencia_integracao_tipo_check" CHECK ("tipo" IN (
  'professor_disciplina_diverge_do_titular',
  'professor_da_aula_diverge_da_disciplina',
  'disciplina_sem_mapeamento_institucional',
  'vinculo_sem_correspondente',
  'evento_sem_vinculo',
  'classificacao_curricular_pendente',
  'classificacao_curricular_alerta',
  'idade_referencia_atingida'));

-- 4. Permissões da aplicação: sem DELETE.
GRANT SELECT, INSERT, UPDATE ON "vigencia_curricular" TO "larmonia_app";
