-- F1.4 · Política de autorização, impedimento (CT-15), designação excepcional (CT-21 / A-01)
-- e concessões extraordinárias (E5 / D14). Somente dados fictícios.

-- ===========================================================================
-- Parte 1 · Tabelas, índices e chaves estrangeiras
-- ===========================================================================

CREATE TABLE "situacao_institucional" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "referencia" TEXT NOT NULL,
    "tipo" TEXT NOT NULL,
    "estado" TEXT NOT NULL DEFAULT 'aberta',
    "versao" INTEGER NOT NULL DEFAULT 1,
    "encaminhamento_ref" TEXT,
    "encerrada_em" TIMESTAMPTZ(3),
    "encerrada_por" UUID,
    "criado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "situacao_institucional_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "impedimento" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "situacao_id" UUID NOT NULL,
    "profissional_id" UUID NOT NULL,
    "registrado_por" UUID NOT NULL,
    "motivo" TEXT NOT NULL,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "versao" INTEGER NOT NULL DEFAULT 1,
    "registrado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "encerrado_em" TIMESTAMPTZ(3),
    "encerrado_por" UUID,

    CONSTRAINT "impedimento_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "instrumento_designacao" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "referencia_ato" TEXT NOT NULL,
    "designado_id" UUID NOT NULL,
    "suplente_id" UUID,
    "competencias_autorizadas" TEXT[] NOT NULL,
    "tipos_situacao" TEXT[] NOT NULL,
    "limites" TEXT NOT NULL,
    "fundamento" TEXT NOT NULL,
    "inicio" DATE NOT NULL,
    "fim" DATE NOT NULL,
    "estado" TEXT NOT NULL DEFAULT 'vigente',
    "versao" INTEGER NOT NULL DEFAULT 1,
    "autor_id" UUID NOT NULL,
    "registrado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "instrumento_designacao_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "acionamento_designacao" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "situacao_id" UUID NOT NULL,
    "instrumento_id" UUID NOT NULL,
    "atuante_id" UUID NOT NULL,
    "acionado_por" UUID NOT NULL,
    "fundamento" TEXT NOT NULL,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "acionado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "encerrado_em" TIMESTAMPTZ(3),

    CONSTRAINT "acionamento_designacao_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "concessao_extraordinaria" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "beneficiario_id" UUID NOT NULL,
    "decidido_por" UUID NOT NULL,
    "escopo" TEXT NOT NULL,
    "justificativa" TEXT NOT NULL,
    "inicio" DATE NOT NULL,
    "fim" DATE NOT NULL,
    "encerrada_em" TIMESTAMPTZ(3),
    "registrado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "concessao_extraordinaria_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "situacao_institucional_referencia_key" ON "situacao_institucional"("referencia");
CREATE INDEX "impedimento_situacao_id_idx" ON "impedimento"("situacao_id");
CREATE INDEX "impedimento_profissional_id_idx" ON "impedimento"("profissional_id");
CREATE INDEX "instrumento_designacao_designado_id_idx" ON "instrumento_designacao"("designado_id");
CREATE INDEX "acionamento_designacao_situacao_id_idx" ON "acionamento_designacao"("situacao_id");
CREATE INDEX "acionamento_designacao_atuante_id_idx" ON "acionamento_designacao"("atuante_id");
CREATE INDEX "concessao_extraordinaria_beneficiario_id_idx" ON "concessao_extraordinaria"("beneficiario_id");

ALTER TABLE "situacao_institucional" ADD CONSTRAINT "situacao_institucional_encerrada_por_fkey"
  FOREIGN KEY ("encerrada_por") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "impedimento" ADD CONSTRAINT "impedimento_situacao_id_fkey"
  FOREIGN KEY ("situacao_id") REFERENCES "situacao_institucional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "impedimento" ADD CONSTRAINT "impedimento_profissional_id_fkey"
  FOREIGN KEY ("profissional_id") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "impedimento" ADD CONSTRAINT "impedimento_registrado_por_fkey"
  FOREIGN KEY ("registrado_por") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "impedimento" ADD CONSTRAINT "impedimento_encerrado_por_fkey"
  FOREIGN KEY ("encerrado_por") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "instrumento_designacao" ADD CONSTRAINT "instrumento_designacao_designado_id_fkey"
  FOREIGN KEY ("designado_id") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "instrumento_designacao" ADD CONSTRAINT "instrumento_designacao_suplente_id_fkey"
  FOREIGN KEY ("suplente_id") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "instrumento_designacao" ADD CONSTRAINT "instrumento_designacao_autor_id_fkey"
  FOREIGN KEY ("autor_id") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "acionamento_designacao" ADD CONSTRAINT "acionamento_designacao_situacao_id_fkey"
  FOREIGN KEY ("situacao_id") REFERENCES "situacao_institucional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "acionamento_designacao" ADD CONSTRAINT "acionamento_designacao_instrumento_id_fkey"
  FOREIGN KEY ("instrumento_id") REFERENCES "instrumento_designacao"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "acionamento_designacao" ADD CONSTRAINT "acionamento_designacao_atuante_id_fkey"
  FOREIGN KEY ("atuante_id") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "acionamento_designacao" ADD CONSTRAINT "acionamento_designacao_acionado_por_fkey"
  FOREIGN KEY ("acionado_por") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "concessao_extraordinaria" ADD CONSTRAINT "concessao_extraordinaria_beneficiario_id_fkey"
  FOREIGN KEY ("beneficiario_id") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "concessao_extraordinaria" ADD CONSTRAINT "concessao_extraordinaria_decidido_por_fkey"
  FOREIGN KEY ("decidido_por") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- ===========================================================================
-- Parte 2 · Restrições, histórico protegido e permissões
-- ===========================================================================

-- 1. Restrições de domínio e invariantes no banco.
ALTER TABLE "situacao_institucional" ADD CONSTRAINT "situacao_institucional_tipo_check"
  CHECK ("tipo" IN ('esc-40', 'esc-41', 'esc-42', 'geral'));
ALTER TABLE "situacao_institucional" ADD CONSTRAINT "situacao_institucional_estado_check"
  CHECK ("estado" IN ('aberta', 'pendente_encaminhamento', 'acionada', 'encerrada_administrativamente'));
ALTER TABLE "situacao_institucional" ADD CONSTRAINT "situacao_institucional_versao_check"
  CHECK ("versao" >= 1);

ALTER TABLE "impedimento" ADD CONSTRAINT "impedimento_versao_check"
  CHECK ("versao" >= 1);
ALTER TABLE "impedimento" ADD CONSTRAINT "impedimento_motivo_check"
  CHECK (char_length(btrim("motivo")) > 0);
CREATE UNIQUE INDEX "impedimento_ativo_por_pessoa_situacao_key"
  ON "impedimento"("situacao_id", "profissional_id") WHERE "ativo" = true;

ALTER TABLE "instrumento_designacao" ADD CONSTRAINT "instrumento_designacao_estado_check"
  CHECK ("estado" IN ('vigente', 'encerrado'));
ALTER TABLE "instrumento_designacao" ADD CONSTRAINT "instrumento_designacao_versao_check"
  CHECK ("versao" >= 1);
ALTER TABLE "instrumento_designacao" ADD CONSTRAINT "instrumento_designacao_vigencia_check"
  CHECK ("fim" >= "inicio");
ALTER TABLE "instrumento_designacao" ADD CONSTRAINT "instrumento_designacao_sem_autodesignacao_check"
  CHECK ("designado_id" <> "autor_id");
ALTER TABLE "instrumento_designacao" ADD CONSTRAINT "instrumento_designacao_suplente_distinto_check"
  CHECK ("suplente_id" IS NULL OR ("suplente_id" <> "designado_id" AND "suplente_id" <> "autor_id"));
ALTER TABLE "instrumento_designacao" ADD CONSTRAINT "instrumento_designacao_competencias_check"
  CHECK (cardinality("competencias_autorizadas") > 0);
ALTER TABLE "instrumento_designacao" ADD CONSTRAINT "instrumento_designacao_tipos_check"
  CHECK (cardinality("tipos_situacao") > 0);

ALTER TABLE "concessao_extraordinaria" ADD CONSTRAINT "concessao_extraordinaria_vigencia_check"
  CHECK ("fim" >= "inicio");
ALTER TABLE "concessao_extraordinaria" ADD CONSTRAINT "concessao_extraordinaria_sem_autoatribuicao_check"
  CHECK ("beneficiario_id" <> "decidido_por");
ALTER TABLE "concessao_extraordinaria" ADD CONSTRAINT "concessao_extraordinaria_escopo_check"
  CHECK (char_length(btrim("escopo")) > 0);
ALTER TABLE "concessao_extraordinaria" ADD CONSTRAINT "concessao_extraordinaria_justificativa_check"
  CHECK (char_length(btrim("justificativa")) > 0);

-- 2. Proteção de histórico (nenhum registro institucional é apagado).
CREATE FUNCTION "situacao_institucional_protegida"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'Situação institucional não é apagada.' USING ERRCODE = 'insufficient_privilege';
  END IF;
  IF OLD."estado" = 'encerrada_administrativamente' THEN
    RAISE EXCEPTION 'Situação encerrada administrativamente não é reaberta nem alterada.'
      USING ERRCODE = 'insufficient_privilege';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER "situacao_institucional_sem_exclusao" BEFORE UPDATE OR DELETE ON "situacao_institucional"
  FOR EACH ROW EXECUTE FUNCTION "situacao_institucional_protegida"();

CREATE FUNCTION "impedimento_historico"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'Impedimento não é apagado.' USING ERRCODE = 'insufficient_privilege';
  END IF;
  IF OLD."ativo" = false
     OR NEW."id" <> OLD."id" OR NEW."situacao_id" <> OLD."situacao_id"
     OR NEW."profissional_id" <> OLD."profissional_id" OR NEW."registrado_por" <> OLD."registrado_por"
     OR NEW."motivo" <> OLD."motivo" OR NEW."registrado_em" <> OLD."registrado_em" THEN
    RAISE EXCEPTION 'Impedimento é histórico: só o encerramento é permitido.'
      USING ERRCODE = 'insufficient_privilege';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER "impedimento_protegido" BEFORE UPDATE OR DELETE ON "impedimento"
  FOR EACH ROW EXECUTE FUNCTION "impedimento_historico"();

CREATE FUNCTION "instrumento_designacao_historico"() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  usado boolean;
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'Instrumento de designação não é apagado.' USING ERRCODE = 'insufficient_privilege';
  END IF;
  IF OLD."estado" = 'encerrado' THEN
    RAISE EXCEPTION 'Instrumento encerrado não é alterado.' USING ERRCODE = 'insufficient_privilege';
  END IF;
  IF NEW."id" <> OLD."id" OR NEW."designado_id" <> OLD."designado_id"
     OR NEW."autor_id" <> OLD."autor_id" OR NEW."registrado_em" <> OLD."registrado_em" THEN
    RAISE EXCEPTION 'Campos originais do instrumento não mudam.' USING ERRCODE = 'insufficient_privilege';
  END IF;
  SELECT EXISTS(SELECT 1 FROM "acionamento_designacao" WHERE "instrumento_id" = OLD."id") INTO usado;
  IF usado AND (
       NEW."competencias_autorizadas" <> OLD."competencias_autorizadas"
       OR NEW."tipos_situacao" <> OLD."tipos_situacao"
       OR NEW."inicio" <> OLD."inicio"
       OR NEW."fim" <> OLD."fim"
     ) THEN
    RAISE EXCEPTION 'Instrumento já acionado não pode ter vigência ou competências alteradas retroativamente.'
      USING ERRCODE = 'insufficient_privilege';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER "instrumento_designacao_protegido" BEFORE UPDATE OR DELETE ON "instrumento_designacao"
  FOR EACH ROW EXECUTE FUNCTION "instrumento_designacao_historico"();

CREATE FUNCTION "acionamento_designacao_historico"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'Acionamento de designação não é apagado.' USING ERRCODE = 'insufficient_privilege';
  END IF;
  IF OLD."ativo" = false
     OR NEW."id" <> OLD."id" OR NEW."situacao_id" <> OLD."situacao_id"
     OR NEW."instrumento_id" <> OLD."instrumento_id" OR NEW."atuante_id" <> OLD."atuante_id"
     OR NEW."acionado_por" <> OLD."acionado_por" OR NEW."fundamento" <> OLD."fundamento"
     OR NEW."acionado_em" <> OLD."acionado_em" THEN
    RAISE EXCEPTION 'Acionamento é histórico: só o encerramento é permitido.'
      USING ERRCODE = 'insufficient_privilege';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER "acionamento_designacao_protegido" BEFORE UPDATE OR DELETE ON "acionamento_designacao"
  FOR EACH ROW EXECUTE FUNCTION "acionamento_designacao_historico"();

CREATE FUNCTION "concessao_extraordinaria_historico"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'Concessão extraordinária não é apagada.' USING ERRCODE = 'insufficient_privilege';
  END IF;
  IF OLD."encerrada_em" IS NOT NULL
     OR NEW."id" <> OLD."id" OR NEW."beneficiario_id" <> OLD."beneficiario_id"
     OR NEW."decidido_por" <> OLD."decidido_por" OR NEW."escopo" <> OLD."escopo"
     OR NEW."justificativa" <> OLD."justificativa" OR NEW."inicio" <> OLD."inicio"
     OR NEW."fim" <> OLD."fim" OR NEW."registrado_em" <> OLD."registrado_em" THEN
    RAISE EXCEPTION 'Concessão extraordinária é histórico: só o encerramento é permitido.'
      USING ERRCODE = 'insufficient_privilege';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER "concessao_extraordinaria_protegida" BEFORE UPDATE OR DELETE ON "concessao_extraordinaria"
  FOR EACH ROW EXECUTE FUNCTION "concessao_extraordinaria_historico"();

-- 3. Permissões do papel da aplicação (sem DELETE).
GRANT SELECT, INSERT, UPDATE ON "situacao_institucional", "impedimento",
  "instrumento_designacao", "acionamento_designacao", "concessao_extraordinaria" TO "larmonia_app";
