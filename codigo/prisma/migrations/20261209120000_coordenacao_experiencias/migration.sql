-- Módulo da Coordenação · etapa 2, incremento 2: edições do Recital
-- (CT-11; ESC-70, ESC-71, ESC-72), indicações de experiência (EN-25;
-- ESC-14, ESC-30; CT-01) e presença na oferta (ESC-33).
--
-- Regras de dados:
-- - edição do Recital única pela identificação; nunca sobrescrita; encerrada
--   só recebe retificação com justificativa, e continua encerrada;
-- - a indicação do professor não muda depois de enviada; a decisão da
--   Coordenação muda a condução, com nova versão e histórico;
-- - devolutiva ao professor e justificativa interna (C1) em lugares
--   distintos; a justificativa interna tem versões próprias e nunca vai ao
--   histórico que o professor lê;
-- - nenhum dado financeiro.

-- 1. Edições do Recital
CREATE TABLE "recital_edicao" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "nome" TEXT NOT NULL,
    "periodo" TEXT NOT NULL DEFAULT '',
    "local" TEXT NOT NULL DEFAULT '',
    "situacao" TEXT NOT NULL DEFAULT 'Em preparação',
    "criada_por" UUID NOT NULL,
    "versao" INTEGER NOT NULL DEFAULT 1,
    "criada_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizada_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "recital_edicao_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "recital_edicao_situacao_check" CHECK ("situacao" IN ('Em preparação', 'Realizada', 'Encerrada')),
    CONSTRAINT "recital_edicao_nome_check" CHECK (char_length(btrim("nome")) > 0)
);
CREATE UNIQUE INDEX "recital_edicao_nome_key" ON "recital_edicao"(lower(btrim("nome")));
ALTER TABLE "recital_edicao" ADD CONSTRAINT "recital_edicao_criada_por_fkey"
  FOREIGN KEY ("criada_por") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "recital_edicao_historico" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "edicao_id" UUID NOT NULL,
    "versao" INTEGER NOT NULL,
    "acao" TEXT NOT NULL,
    "antes" JSONB,
    "depois" JSONB,
    -- Observação da alteração ou justificativa da retificação.
    "texto" TEXT,
    "autor_id" UUID NOT NULL,
    "registrado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "recital_edicao_historico_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "recital_edicao_historico_acao_check" CHECK ("acao" IN ('Edição criada', 'Alteração',
      'Realização registrada', 'Edição encerrada', 'Retificação posterior ao encerramento')),
    CONSTRAINT "recital_edicao_historico_retificacao_check" CHECK (
      "acao" <> 'Retificação posterior ao encerramento' OR char_length(btrim(COALESCE("texto", ''))) > 0)
);
CREATE INDEX "recital_edicao_historico_edicao_id_idx" ON "recital_edicao_historico"("edicao_id");
ALTER TABLE "recital_edicao_historico" ADD CONSTRAINT "recital_edicao_historico_edicao_id_fkey"
  FOREIGN KEY ("edicao_id") REFERENCES "recital_edicao"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "recital_edicao_historico" ADD CONSTRAINT "recital_edicao_historico_autor_id_fkey"
  FOREIGN KEY ("autor_id") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- 2. Indicações de experiência
CREATE TABLE "indicacao_experiencia" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "jornada_id" UUID NOT NULL,
    "tipo" TEXT NOT NULL,
    -- "Outra experiência": descrição; demais tipos (exceto Recital): oferta ou edição informada.
    "outra" TEXT,
    "referencia" TEXT,
    "edicao_id" UUID,
    -- Leitura para a edição do Recital (vazia: "Não avaliado").
    "leitura" TEXT,
    "contribuicao" TEXT NOT NULL,
    "evidencias" TEXT NOT NULL,
    "cuidados" TEXT,
    "funcao_banda" TEXT,
    "autor_id" UUID NOT NULL,
    "data" DATE NOT NULL DEFAULT CURRENT_DATE,
    -- Condução pela Coordenação (ESC-30).
    "decisao" TEXT NOT NULL DEFAULT 'Em análise',
    "disponibilidade" TEXT,
    "motivo_espera" TEXT,
    "familia" TEXT NOT NULL DEFAULT 'Aguardando',
    "condicoes" BOOLEAN NOT NULL DEFAULT false,
    "participacao" TEXT NOT NULL DEFAULT 'Não confirmada',
    "devolutiva" TEXT,
    "plano_acompanhamento" TEXT,
    "oferta_id" UUID,
    -- Presença na oferta (ESC-33).
    "presenca" TEXT,
    "observacao_presenca" TEXT,
    "versao" INTEGER NOT NULL DEFAULT 1,
    "criada_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizada_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "indicacao_experiencia_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "indicacao_experiencia_tipo_check" CHECK ("tipo" IN ('Recital / apresentação', 'Encontro Musical',
      'Sessão Musical', 'Prática de Banda', 'Outra experiência', 'Quero avaliar com a Coordenação')),
    CONSTRAINT "indicacao_experiencia_recital_check" CHECK (("tipo" = 'Recital / apresentação') = ("edicao_id" IS NOT NULL)),
    CONSTRAINT "indicacao_experiencia_outra_check" CHECK (
      "tipo" <> 'Outra experiência' OR char_length(btrim(COALESCE("outra", ''))) > 0),
    CONSTRAINT "indicacao_experiencia_leitura_check" CHECK ("leitura" IS NULL OR "leitura" IN ('Apto para esta edição',
      'Apto com acompanhamento', 'Continuar em preparação para outra oportunidade', 'Avaliar com a Coordenação')),
    CONSTRAINT "indicacao_experiencia_campos_check" CHECK (
      char_length(btrim("contribuicao")) > 0 AND char_length(btrim("evidencias")) > 0),
    CONSTRAINT "indicacao_experiencia_decisao_check" CHECK ("decisao" IN ('Em análise', 'Pedir complemento',
      'Favorável', 'Continuar em preparação')),
    CONSTRAINT "indicacao_experiencia_disponibilidade_check" CHECK ("disponibilidade" IS NULL
      OR ("disponibilidade" = 'Aguardando vaga' AND "decisao" = 'Favorável' AND "participacao" <> 'Confirmada'
          AND char_length(btrim(COALESCE("motivo_espera", ''))) > 0)),
    CONSTRAINT "indicacao_experiencia_familia_check" CHECK ("familia" IN ('Aguardando', 'Confirmou interesse',
      'Não participará', 'Não se aplica')),
    CONSTRAINT "indicacao_experiencia_participacao_check" CHECK ("participacao" IN ('Não confirmada', 'Confirmada', 'Cancelada')),
    CONSTRAINT "indicacao_experiencia_presenca_check" CHECK ("presenca" IS NULL OR ("presenca" IN ('Presente', 'Ausente')
      AND "oferta_id" IS NOT NULL))
);
CREATE INDEX "indicacao_experiencia_jornada_id_idx" ON "indicacao_experiencia"("jornada_id");
CREATE INDEX "indicacao_experiencia_oferta_id_idx" ON "indicacao_experiencia"("oferta_id");
ALTER TABLE "indicacao_experiencia" ADD CONSTRAINT "indicacao_experiencia_jornada_id_fkey"
  FOREIGN KEY ("jornada_id") REFERENCES "jornada"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "indicacao_experiencia" ADD CONSTRAINT "indicacao_experiencia_edicao_id_fkey"
  FOREIGN KEY ("edicao_id") REFERENCES "recital_edicao"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "indicacao_experiencia" ADD CONSTRAINT "indicacao_experiencia_autor_id_fkey"
  FOREIGN KEY ("autor_id") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "indicacao_experiencia" ADD CONSTRAINT "indicacao_experiencia_oferta_id_fkey"
  FOREIGN KEY ("oferta_id") REFERENCES "oferta"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "indicacao_historico" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "indicacao_id" UUID NOT NULL,
    "versao" INTEGER NOT NULL,
    "acao" TEXT NOT NULL,
    -- Anterior → posterior, por camada (sem a justificativa interna).
    "alteracoes" TEXT[] NOT NULL DEFAULT '{}',
    -- Devolutiva ao professor ou observação do ato.
    "texto" TEXT,
    "origem" TEXT,
    "autor_id" UUID NOT NULL,
    "registrado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "indicacao_historico_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "indicacao_historico_acao_check" CHECK ("acao" IN ('Indicação', 'Decisão', 'Presença',
      'Cancelamento da oferta')),
    CONSTRAINT "indicacao_historico_origem_check" CHECK ("origem" IS NULL OR "origem" IN ('coordenacao', 'direcao'))
);
CREATE INDEX "indicacao_historico_indicacao_id_idx" ON "indicacao_historico"("indicacao_id");
ALTER TABLE "indicacao_historico" ADD CONSTRAINT "indicacao_historico_indicacao_id_fkey"
  FOREIGN KEY ("indicacao_id") REFERENCES "indicacao_experiencia"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "indicacao_historico" ADD CONSTRAINT "indicacao_historico_autor_id_fkey"
  FOREIGN KEY ("autor_id") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Justificativa interna da decisão (C1), versionada à parte (CT-01).
CREATE TABLE "indicacao_justificativa_interna" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "indicacao_id" UUID NOT NULL,
    "versao" INTEGER NOT NULL,
    "texto" TEXT NOT NULL,
    "autor_id" UUID NOT NULL,
    "registrado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "indicacao_justificativa_interna_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "indicacao_justificativa_interna_key" ON "indicacao_justificativa_interna"("indicacao_id", "versao");
ALTER TABLE "indicacao_justificativa_interna" ADD CONSTRAINT "indicacao_justificativa_interna_indicacao_id_fkey"
  FOREIGN KEY ("indicacao_id") REFERENCES "indicacao_experiencia"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "indicacao_justificativa_interna" ADD CONSTRAINT "indicacao_justificativa_interna_autor_id_fkey"
  FOREIGN KEY ("autor_id") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Proteções
CREATE TRIGGER "recital_edicao_versionada" BEFORE UPDATE OR DELETE ON "recital_edicao"
  FOR EACH ROW EXECUTE FUNCTION "versao_sequencial"();
CREATE FUNCTION "indicacao_protegida"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'Indicação não é apagada.' USING ERRCODE = 'insufficient_privilege';
  END IF;
  IF NEW."id" <> OLD."id" OR NEW."jornada_id" <> OLD."jornada_id" OR NEW."tipo" <> OLD."tipo"
     OR NEW."outra" IS DISTINCT FROM OLD."outra" OR NEW."referencia" IS DISTINCT FROM OLD."referencia"
     OR NEW."edicao_id" IS DISTINCT FROM OLD."edicao_id" OR NEW."leitura" IS DISTINCT FROM OLD."leitura"
     OR NEW."contribuicao" <> OLD."contribuicao" OR NEW."evidencias" <> OLD."evidencias"
     OR NEW."cuidados" IS DISTINCT FROM OLD."cuidados" OR NEW."funcao_banda" IS DISTINCT FROM OLD."funcao_banda"
     OR NEW."autor_id" <> OLD."autor_id" OR NEW."data" <> OLD."data" OR NEW."criada_em" <> OLD."criada_em"
     OR NEW."versao" <> OLD."versao" + 1 THEN
    RAISE EXCEPTION 'Indicação: o envio do professor não muda; só a condução, com nova versão.'
      USING ERRCODE = 'insufficient_privilege';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER "indicacao_experiencia_protegida" BEFORE UPDATE OR DELETE ON "indicacao_experiencia"
  FOR EACH ROW EXECUTE FUNCTION "indicacao_protegida"();
CREATE TRIGGER "recital_edicao_historico_so_inclusao" BEFORE UPDATE OR DELETE ON "recital_edicao_historico"
  FOR EACH ROW EXECUTE FUNCTION "registro_so_inclusao"();
CREATE TRIGGER "indicacao_historico_so_inclusao" BEFORE UPDATE OR DELETE ON "indicacao_historico"
  FOR EACH ROW EXECUTE FUNCTION "registro_so_inclusao"();
CREATE TRIGGER "indicacao_justificativa_interna_so_inclusao" BEFORE UPDATE OR DELETE ON "indicacao_justificativa_interna"
  FOR EACH ROW EXECUTE FUNCTION "registro_so_inclusao"();

GRANT SELECT, INSERT, UPDATE ON "recital_edicao", "indicacao_experiencia" TO "larmonia_app";
GRANT SELECT, INSERT ON "recital_edicao_historico", "indicacao_historico", "indicacao_justificativa_interna" TO "larmonia_app";
