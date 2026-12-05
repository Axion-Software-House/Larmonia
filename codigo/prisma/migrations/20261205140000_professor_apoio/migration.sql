-- Módulo do professor · incremento 3: pedidos de apoio (EN-16, EN-17;
-- ESC-10, ESC-11, ESC-12; P-06).
--
-- 1. Pedido: aberto pelo professor da Jornada, conduzido pela Coordenação.
--    Situação, próximo ator, prioridade da Coordenação, responsável pelo
--    próximo passo e prazo mudam com a condução; nunca é apagado. Um pedido
--    aberto por assunto e Jornada.
-- 2. Histórico do pedido: só cresce (só inclusão). Entradas internas da
--    Coordenação (C1) ficam marcadas e fora da leitura do professor.
-- 3. Leitura do pedido pelo professor (ESC-12): marca técnica por pessoa,
--    para a novidade da orientação; não é confirmação de recebimento.

CREATE TABLE "pedido_apoio" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "jornada_id" UUID NOT NULL,
    "assunto" TEXT NOT NULL,
    "contexto" TEXT NOT NULL,
    "estrategias" TEXT[] NOT NULL,
    "prioridade_professor" TEXT NOT NULL,
    "prioridade_coordenacao" TEXT,
    "situacao" TEXT NOT NULL DEFAULT 'Aguardando orientação',
    "proximo_ator" TEXT NOT NULL DEFAULT 'Ação da coordenação',
    -- Responsável pelo próximo passo e prazo (decisão da C-03).
    "responsavel" TEXT,
    "prazo" DATE,
    "criado_por" UUID NOT NULL,
    "versao" INTEGER NOT NULL DEFAULT 1,
    "criado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "pedido_apoio_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "pedido_apoio_campos_check" CHECK (
      char_length(btrim("assunto")) > 0 AND char_length(btrim("contexto")) > 0
      AND cardinality("estrategias") > 0),
    CONSTRAINT "pedido_apoio_prioridade_professor_check" CHECK ("prioridade_professor" IN
      ('Preciso de orientação', 'Precisa ser visto em breve', 'É urgente')),
    CONSTRAINT "pedido_apoio_prioridade_coordenacao_check" CHECK ("prioridade_coordenacao" IS NULL
      OR "prioridade_coordenacao" IN ('A definir', 'Regular', 'Alta', 'Urgente')),
    CONSTRAINT "pedido_apoio_situacao_check" CHECK ("situacao" IN ('Aguardando orientação',
      'Orientação disponível', 'Precisa de complemento', 'Em acompanhamento', 'Concluído',
      'Cancelado', 'Reaberto')),
    CONSTRAINT "pedido_apoio_proximo_ator_check" CHECK ("proximo_ator" IN
      ('Ação da coordenação', 'Aguardando professor'))
);
CREATE INDEX "pedido_apoio_jornada_id_idx" ON "pedido_apoio"("jornada_id");
-- Um pedido aberto por assunto na Jornada.
CREATE UNIQUE INDEX "pedido_apoio_aberto_assunto_key" ON "pedido_apoio"("jornada_id", lower(btrim("assunto")))
  WHERE "situacao" NOT IN ('Concluído', 'Cancelado');
ALTER TABLE "pedido_apoio" ADD CONSTRAINT "pedido_apoio_jornada_id_fkey"
  FOREIGN KEY ("jornada_id") REFERENCES "jornada"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "pedido_apoio" ADD CONSTRAINT "pedido_apoio_criado_por_fkey"
  FOREIGN KEY ("criado_por") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "pedido_apoio_entrada" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "pedido_id" UUID NOT NULL,
    "ordem" INTEGER NOT NULL,
    -- request | teacher-return | orientation | decision | decision-record | ...
    "tipo" TEXT NOT NULL,
    "texto" TEXT NOT NULL,
    "autor_id" UUID NOT NULL,
    "interna" BOOLEAN NOT NULL DEFAULT false,
    -- Origem institucional explícita (direcao | coordenacao), quando houver.
    "origem" TEXT,
    -- Ação da decisão (C-03), quando a entrada é uma decisão.
    "decisao" TEXT,
    "espera_resposta" BOOLEAN,
    "responder_a" TEXT,
    "em_resposta_a" UUID,
    -- Como a orientação ajudou (retorno do professor).
    "resultado" TEXT,
    "tipo_retorno" TEXT,
    "motivo" TEXT,
    "pertinencia" JSONB,
    "registrado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "pedido_apoio_entrada_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "pedido_apoio_entrada_origem_check" CHECK ("origem" IS NULL OR "origem" IN ('direcao', 'coordenacao')),
    CONSTRAINT "pedido_apoio_entrada_tipo_retorno_check" CHECK ("tipo_retorno" IS NULL OR "tipo_retorno" = 'atualizacao')
);
CREATE UNIQUE INDEX "pedido_apoio_entrada_ordem_key" ON "pedido_apoio_entrada"("pedido_id", "ordem");
ALTER TABLE "pedido_apoio_entrada" ADD CONSTRAINT "pedido_apoio_entrada_pedido_id_fkey"
  FOREIGN KEY ("pedido_id") REFERENCES "pedido_apoio"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "pedido_apoio_entrada" ADD CONSTRAINT "pedido_apoio_entrada_autor_id_fkey"
  FOREIGN KEY ("autor_id") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "pedido_apoio_entrada" ADD CONSTRAINT "pedido_apoio_entrada_em_resposta_a_fkey"
  FOREIGN KEY ("em_resposta_a") REFERENCES "pedido_apoio_entrada"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "leitura_pedido_apoio" (
    "pedido_id" UUID NOT NULL,
    "profissional_id" UUID NOT NULL,
    -- Orientações vistas (identificadores das entradas), para a novidade.
    "chave" TEXT NOT NULL,
    "lida_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "leitura_pedido_apoio_pkey" PRIMARY KEY ("pedido_id", "profissional_id")
);
ALTER TABLE "leitura_pedido_apoio" ADD CONSTRAINT "leitura_pedido_apoio_pedido_id_fkey"
  FOREIGN KEY ("pedido_id") REFERENCES "pedido_apoio"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "leitura_pedido_apoio" ADD CONSTRAINT "leitura_pedido_apoio_profissional_id_fkey"
  FOREIGN KEY ("profissional_id") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Proteções
CREATE FUNCTION "pedido_apoio_sem_exclusao"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'Pedido de apoio não é apagado.' USING ERRCODE = 'insufficient_privilege';
  END IF;
  IF NEW."id" <> OLD."id" OR NEW."jornada_id" <> OLD."jornada_id"
     OR NEW."criado_por" <> OLD."criado_por" OR NEW."criado_em" <> OLD."criado_em"
     OR NEW."assunto" <> OLD."assunto" OR NEW."contexto" <> OLD."contexto"
     OR NEW."estrategias" <> OLD."estrategias" OR NEW."prioridade_professor" <> OLD."prioridade_professor"
     OR NEW."versao" <> OLD."versao" + 1 THEN
    RAISE EXCEPTION 'Pedido de apoio: o pedido original não muda; só a condução, com nova versão.'
      USING ERRCODE = 'insufficient_privilege';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER "pedido_apoio_protegido" BEFORE UPDATE OR DELETE ON "pedido_apoio"
  FOR EACH ROW EXECUTE FUNCTION "pedido_apoio_sem_exclusao"();
CREATE TRIGGER "pedido_apoio_entrada_so_inclusao" BEFORE UPDATE OR DELETE ON "pedido_apoio_entrada"
  FOR EACH ROW EXECUTE FUNCTION "registro_so_inclusao"();

GRANT SELECT, INSERT, UPDATE ON "pedido_apoio", "leitura_pedido_apoio" TO "larmonia_app";
GRANT SELECT, INSERT ON "pedido_apoio_entrada" TO "larmonia_app";
