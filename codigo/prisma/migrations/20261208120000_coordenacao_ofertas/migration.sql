-- Módulo da Coordenação · etapa 2, incremento 1: ofertas de Encontro e
-- Sessão Musical (EN-28; C-13; ESC-31, ESC-32, ESC-75; CT-02, CT-16) e
-- disponibilidade e participação docente por data (EN-40 proposta; ESC-15,
-- ESC-63, ESC-76; CT-03, CT-04, CT-05, CT-17).
--
-- Regras de dados:
-- - nenhum campo financeiro (valor, cobrança, pagamento): a condição de
--   participação é só um dos três valores da D-PD-26;
-- - a oferta nasce "Proposta" e é publicada só para os núcleos que
--   confirmaram; cada núcleo responde uma vez, com autoria;
-- - disponibilidade não é confirmação; depois da confirmação, a mudança do
--   professor é só sinalização, e só a decisão da Coordenação muda o estado;
-- - históricos só por inclusão; nenhum dado de aluno.

CREATE TABLE "oferta" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tipo" TEXT NOT NULL,
    "titulo" TEXT NOT NULL,
    "objetivo" TEXT NOT NULL,
    "publico" TEXT NOT NULL,
    "condicao" TEXT NOT NULL,
    "detalhe_condicao" TEXT NOT NULL,
    "vagas" INTEGER NOT NULL,
    "grupo" TEXT NOT NULL,
    "situacao" TEXT NOT NULL DEFAULT 'Proposta',
    "publicada_em" TIMESTAMPTZ(3),
    "origem" TEXT NOT NULL,
    "criada_por" UUID NOT NULL,
    "versao" INTEGER NOT NULL DEFAULT 1,
    "criada_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizada_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "oferta_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "oferta_tipo_check" CHECK ("tipo" IN ('Encontro Musical', 'Sessão Musical')),
    CONSTRAINT "oferta_condicao_check" CHECK ("condicao" IN ('Incluída', 'Inscrição específica', 'Exceção autorizada')),
    CONSTRAINT "oferta_situacao_check" CHECK ("situacao" IN ('Proposta', 'Aberta', 'Inscrições encerradas', 'Realizada', 'Cancelada')),
    CONSTRAINT "oferta_origem_check" CHECK ("origem" IN ('coordenacao', 'direcao')),
    CONSTRAINT "oferta_vagas_check" CHECK ("vagas" >= 1),
    CONSTRAINT "oferta_campos_check" CHECK (char_length(btrim("titulo")) > 0 AND char_length(btrim("objetivo")) > 0
      AND char_length(btrim("publico")) > 0 AND char_length(btrim("detalhe_condicao")) > 0
      AND char_length(btrim("grupo")) > 0)
);
ALTER TABLE "oferta" ADD CONSTRAINT "oferta_criada_por_fkey"
  FOREIGN KEY ("criada_por") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Uma ou mais datas por oferta (CT-02).
CREATE TABLE "oferta_data" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "oferta_id" UUID NOT NULL,
    "data" DATE NOT NULL,
    "hora" TIME NOT NULL,
    CONSTRAINT "oferta_data_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "oferta_data_key" ON "oferta_data"("oferta_id", "data", "hora");
ALTER TABLE "oferta_data" ADD CONSTRAINT "oferta_data_oferta_id_fkey"
  FOREIGN KEY ("oferta_id") REFERENCES "oferta"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Núcleos convidados e a resposta de cada um (CT-16).
CREATE TABLE "oferta_nucleo" (
    "oferta_id" UUID NOT NULL,
    "nucleo_id" TEXT NOT NULL,
    "resposta" TEXT NOT NULL DEFAULT 'Pendente',
    "respondido_por" UUID,
    "respondido_em" TIMESTAMPTZ(3),
    "observacao" TEXT,
    -- Incluído na publicação vigente.
    "publicado" BOOLEAN NOT NULL DEFAULT false,
    CONSTRAINT "oferta_nucleo_pkey" PRIMARY KEY ("oferta_id", "nucleo_id"),
    CONSTRAINT "oferta_nucleo_resposta_check" CHECK ("resposta" IN ('Pendente', 'Confirmado', 'Recusou')),
    CONSTRAINT "oferta_nucleo_autoria_check" CHECK (("resposta" = 'Pendente') = ("respondido_por" IS NULL)),
    CONSTRAINT "oferta_nucleo_publicado_check" CHECK (NOT "publicado" OR "resposta" = 'Confirmado')
);
ALTER TABLE "oferta_nucleo" ADD CONSTRAINT "oferta_nucleo_oferta_id_fkey"
  FOREIGN KEY ("oferta_id") REFERENCES "oferta"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "oferta_nucleo" ADD CONSTRAINT "oferta_nucleo_nucleo_id_fkey"
  FOREIGN KEY ("nucleo_id") REFERENCES "nucleo_formacao"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "oferta_nucleo" ADD CONSTRAINT "oferta_nucleo_respondido_por_fkey"
  FOREIGN KEY ("respondido_por") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Histórico da oferta (versões, respostas, publicações, alterações).
CREATE TABLE "oferta_historico" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "oferta_id" UUID NOT NULL,
    "versao" INTEGER NOT NULL,
    "acao" TEXT NOT NULL,
    "nucleo_id" TEXT,
    "detalhe" JSONB NOT NULL DEFAULT '{}',
    "texto" TEXT,
    "origem" TEXT NOT NULL,
    "autor_id" UUID NOT NULL,
    "registrado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "oferta_historico_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "oferta_historico_acao_check" CHECK ("acao" IN ('Proposta', 'Resposta do núcleo', 'Publicação',
      'Atualização da publicação', 'Alteração da oferta')),
    CONSTRAINT "oferta_historico_origem_check" CHECK ("origem" IN ('coordenacao', 'direcao'))
);
CREATE INDEX "oferta_historico_oferta_id_idx" ON "oferta_historico"("oferta_id");
ALTER TABLE "oferta_historico" ADD CONSTRAINT "oferta_historico_oferta_id_fkey"
  FOREIGN KEY ("oferta_id") REFERENCES "oferta"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "oferta_historico" ADD CONSTRAINT "oferta_historico_autor_id_fkey"
  FOREIGN KEY ("autor_id") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Disponibilidade e participação do professor, por data (EN-40).
CREATE TABLE "participacao_docente" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "oferta_data_id" UUID NOT NULL,
    "profissional_id" UUID NOT NULL,
    "resposta" TEXT NOT NULL,
    -- Nula até a confirmação pela Coordenação (CT-05).
    "confirmacao" TEXT,
    "confirmada_por" UUID,
    "confirmada_em" TIMESTAMPTZ(3),
    -- Mudança sinalizada depois da confirmação (CT-03, CT-17).
    "sinal_resposta" TEXT,
    "sinal_em" TIMESTAMPTZ(3),
    "versao" INTEGER NOT NULL DEFAULT 1,
    "atualizada_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "participacao_docente_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "participacao_docente_resposta_check" CHECK ("resposta" IN ('Posso participar', 'Não posso')
      AND ("sinal_resposta" IS NULL OR "sinal_resposta" IN ('Posso participar', 'Não posso'))),
    CONSTRAINT "participacao_docente_confirmacao_check" CHECK ("confirmacao" IS NULL
      OR "confirmacao" IN ('Confirmada', 'Alterada', 'Cancelada')),
    CONSTRAINT "participacao_docente_autoria_check" CHECK (("confirmacao" IS NULL) = ("confirmada_por" IS NULL))
);
CREATE UNIQUE INDEX "participacao_docente_key" ON "participacao_docente"("oferta_data_id", "profissional_id");
ALTER TABLE "participacao_docente" ADD CONSTRAINT "participacao_docente_oferta_data_id_fkey"
  FOREIGN KEY ("oferta_data_id") REFERENCES "oferta_data"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "participacao_docente" ADD CONSTRAINT "participacao_docente_profissional_id_fkey"
  FOREIGN KEY ("profissional_id") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "participacao_docente" ADD CONSTRAINT "participacao_docente_confirmada_por_fkey"
  FOREIGN KEY ("confirmada_por") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "participacao_docente_historico" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "participacao_id" UUID NOT NULL,
    "versao" INTEGER NOT NULL,
    "acao" TEXT NOT NULL,
    "resposta" TEXT,
    "decisao" TEXT,
    "justificativa" TEXT,
    "autor_id" UUID NOT NULL,
    "registrado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "participacao_docente_historico_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "participacao_docente_historico_acao_check" CHECK ("acao" IN ('Resposta', 'Sinalização',
      'Participação confirmada', 'Decisão da Coordenação')),
    CONSTRAINT "participacao_docente_historico_decisao_check" CHECK ("decisao" IS NULL
      OR "decisao" IN ('Manter', 'Alterar', 'Cancelar'))
);
CREATE INDEX "participacao_docente_historico_participacao_id_idx" ON "participacao_docente_historico"("participacao_id");
ALTER TABLE "participacao_docente_historico" ADD CONSTRAINT "participacao_docente_historico_participacao_id_fkey"
  FOREIGN KEY ("participacao_id") REFERENCES "participacao_docente"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "participacao_docente_historico" ADD CONSTRAINT "participacao_docente_historico_autor_id_fkey"
  FOREIGN KEY ("autor_id") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Proteções: versão sobe de um em um; históricos só por inclusão.
CREATE FUNCTION "versao_sequencial"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION '% não é apagado.', TG_TABLE_NAME USING ERRCODE = 'insufficient_privilege';
  END IF;
  IF NEW."id" <> OLD."id" OR NEW."versao" <> OLD."versao" + 1 THEN
    RAISE EXCEPTION '%: alteração só com nova versão.', TG_TABLE_NAME USING ERRCODE = 'insufficient_privilege';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER "oferta_versionada" BEFORE UPDATE OR DELETE ON "oferta"
  FOR EACH ROW EXECUTE FUNCTION "versao_sequencial"();
CREATE TRIGGER "participacao_docente_versionada" BEFORE UPDATE OR DELETE ON "participacao_docente"
  FOR EACH ROW EXECUTE FUNCTION "versao_sequencial"();
-- Uma resposta por núcleo (CT-16): respondida, não muda; só a publicação.
CREATE FUNCTION "oferta_nucleo_resposta_unica"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'Núcleo da oferta não é apagado.' USING ERRCODE = 'insufficient_privilege';
  END IF;
  IF OLD."resposta" <> 'Pendente' AND (NEW."resposta" <> OLD."resposta"
     OR NEW."respondido_por" IS DISTINCT FROM OLD."respondido_por"
     OR NEW."respondido_em" IS DISTINCT FROM OLD."respondido_em") THEN
    RAISE EXCEPTION 'Este núcleo já respondeu.' USING ERRCODE = 'insufficient_privilege';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER "oferta_nucleo_protegido" BEFORE UPDATE OR DELETE ON "oferta_nucleo"
  FOR EACH ROW EXECUTE FUNCTION "oferta_nucleo_resposta_unica"();
CREATE TRIGGER "oferta_historico_so_inclusao" BEFORE UPDATE OR DELETE ON "oferta_historico"
  FOR EACH ROW EXECUTE FUNCTION "registro_so_inclusao"();
CREATE TRIGGER "participacao_docente_historico_so_inclusao" BEFORE UPDATE OR DELETE ON "participacao_docente_historico"
  FOR EACH ROW EXECUTE FUNCTION "registro_so_inclusao"();

GRANT SELECT, INSERT, UPDATE ON "oferta", "oferta_data", "oferta_nucleo", "participacao_docente" TO "larmonia_app";
GRANT SELECT, INSERT ON "oferta_historico", "participacao_docente_historico" TO "larmonia_app";
