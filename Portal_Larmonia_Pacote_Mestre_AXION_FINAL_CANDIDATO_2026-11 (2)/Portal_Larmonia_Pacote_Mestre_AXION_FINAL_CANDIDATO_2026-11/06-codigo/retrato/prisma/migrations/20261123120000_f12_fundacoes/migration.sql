-- F1.2 · Fundações: persistência mínima (dados fictícios).
-- Escrita à mão no formato do Prisma Migrate, porque o motor do Prisma não
-- pôde ser baixado no ambiente isolado (bloqueio de rede). A conferência
-- `prisma migrate diff` contra prisma/schema.prisma fica a cargo da Axion.
-- Compatível com PostgreSQL 16 e 17.

-- Núcleos de formação (Diretriz da Direção, 23/11/2026). O Núcleo Singular é
-- transversal e NÃO é um núcleo de formação: não entra nesta tabela.
CREATE TABLE "nucleo_formacao" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "ordem" INTEGER NOT NULL,
    CONSTRAINT "nucleo_formacao_pkey" PRIMARY KEY ("id")
);
INSERT INTO "nucleo_formacao" ("id", "nome", "ordem") VALUES
    ('kids', 'KIDS', 1),
    ('base-musical', 'Base Musical', 2),
    ('formacao-musical-7', 'Formação Musical 7+', 3);

-- Profissionais (professores, coordenação, Direção). A função institucional
-- e as competências não ficam aqui: dependem de atribuição registrada
-- (PS-06 C1). Nesta fase, somente identidades fictícias.
CREATE TABLE "profissional" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "nome_exibicao" TEXT NOT NULL,
    "criado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT now(),
    CONSTRAINT "profissional_pkey" PRIMARY KEY ("id")
);

-- Pessoas (alunos). O identificador interno nunca é o nome (homônimos).
CREATE TABLE "pessoa" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "nome" TEXT NOT NULL,
    "referencia_prototipo" TEXT,
    "criado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT now(),
    CONSTRAINT "pessoa_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "pessoa_referencia_prototipo_key" ON "pessoa"("referencia_prototipo");

-- Jornadas: o vínculo com o núcleo de formação é da Jornada, não da Pessoa.
-- A mesma pessoa pode ter Jornadas em núcleos diferentes.
CREATE TABLE "jornada" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "pessoa_id" UUID NOT NULL,
    "nucleo_id" TEXT NOT NULL,
    "descricao" TEXT NOT NULL,
    "etapa" TEXT,
    "referencia_prototipo" TEXT,
    "versao" INTEGER NOT NULL DEFAULT 1,
    "criado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT now(),
    "atualizado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT now(),
    CONSTRAINT "jornada_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "jornada_versao_check" CHECK ("versao" >= 1)
);
CREATE UNIQUE INDEX "jornada_referencia_prototipo_key" ON "jornada"("referencia_prototipo");
CREATE INDEX "jornada_nucleo_id_idx" ON "jornada"("nucleo_id");
ALTER TABLE "jornada" ADD CONSTRAINT "jornada_pessoa_id_fkey" FOREIGN KEY ("pessoa_id") REFERENCES "pessoa"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "jornada" ADD CONSTRAINT "jornada_nucleo_id_fkey" FOREIGN KEY ("nucleo_id") REFERENCES "nucleo_formacao"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Períodos de titularidade e substituição (EN-08, EN-09). Histórico: um
-- período encerrado não muda mais (gatilho na migração seguinte).
CREATE TABLE "periodo_titularidade" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "jornada_id" UUID NOT NULL,
    "profissional_id" UUID NOT NULL,
    "tipo" TEXT NOT NULL,
    "inicio" DATE NOT NULL,
    "fim" DATE,
    "registrado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT now(),
    "registrado_por" UUID NOT NULL,
    CONSTRAINT "periodo_titularidade_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "periodo_titularidade_tipo_check" CHECK ("tipo" IN ('titular', 'substituicao')),
    CONSTRAINT "periodo_titularidade_vigencia_check" CHECK ("fim" IS NULL OR "fim" >= "inicio")
);
CREATE INDEX "periodo_titularidade_jornada_id_idx" ON "periodo_titularidade"("jornada_id");
-- No máximo um titular em aberto por Jornada.
CREATE UNIQUE INDEX "periodo_titularidade_titular_aberto_key" ON "periodo_titularidade"("jornada_id") WHERE "tipo" = 'titular' AND "fim" IS NULL;
ALTER TABLE "periodo_titularidade" ADD CONSTRAINT "periodo_titularidade_jornada_id_fkey" FOREIGN KEY ("jornada_id") REFERENCES "jornada"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "periodo_titularidade" ADD CONSTRAINT "periodo_titularidade_profissional_id_fkey" FOREIGN KEY ("profissional_id") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "periodo_titularidade" ADD CONSTRAINT "periodo_titularidade_registrado_por_fkey" FOREIGN KEY ("registrado_por") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Atribuição de coordenador a núcleo de formação (um, dois ou os três), com
-- vigência, responsável pela decisão e histórico (nunca apagada).
CREATE TABLE "atribuicao_nucleo" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "profissional_id" UUID NOT NULL,
    "nucleo_id" TEXT NOT NULL,
    "decidido_por" UUID NOT NULL,
    "inicio" DATE NOT NULL,
    "fim" DATE,
    "registrado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT now(),
    CONSTRAINT "atribuicao_nucleo_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "atribuicao_nucleo_vigencia_check" CHECK ("fim" IS NULL OR "fim" >= "inicio"),
    CONSTRAINT "atribuicao_nucleo_autoatribuicao_check" CHECK ("decidido_por" <> "profissional_id")
);
CREATE UNIQUE INDEX "atribuicao_nucleo_aberta_key" ON "atribuicao_nucleo"("profissional_id", "nucleo_id") WHERE "fim" IS NULL;
ALTER TABLE "atribuicao_nucleo" ADD CONSTRAINT "atribuicao_nucleo_profissional_id_fkey" FOREIGN KEY ("profissional_id") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "atribuicao_nucleo" ADD CONSTRAINT "atribuicao_nucleo_nucleo_id_fkey" FOREIGN KEY ("nucleo_id") REFERENCES "nucleo_formacao"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "atribuicao_nucleo" ADD CONSTRAINT "atribuicao_nucleo_decidido_por_fkey" FOREIGN KEY ("decidido_por") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Chaves de operação (idempotência, E-DUP). Guarda só referências.
CREATE TABLE "chave_operacao" (
    "chave" TEXT NOT NULL,
    "operacao" TEXT NOT NULL,
    "ator_id" UUID NOT NULL,
    "resultado" JSONB NOT NULL,
    "criado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT now(),
    CONSTRAINT "chave_operacao_pkey" PRIMARY KEY ("chave")
);

-- Auditoria referencial (DV-02): identificadores, versões e categoria da
-- informação (A, B, C1, C2, C3, D, E; DI-08). Nunca
-- o conteúdo C1, C2 ou C3. Só acrescenta (gatilho e permissões na migração seguinte).
CREATE TABLE "auditoria" (
    "id" BIGSERIAL NOT NULL,
    "ocorrido_em" TIMESTAMPTZ(3) NOT NULL DEFAULT now(),
    "ator_id" UUID,
    "operacao" TEXT NOT NULL,
    "entidade" TEXT NOT NULL,
    "entidade_id" TEXT NOT NULL,
    "versao_antes" INTEGER,
    "versao_depois" INTEGER,
    "categoria" TEXT NOT NULL,
    "referencias" JSONB NOT NULL DEFAULT '{}',
    CONSTRAINT "auditoria_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "auditoria_categoria_check" CHECK ("categoria" IN ('A', 'B', 'C1', 'C2', 'C3', 'D', 'E'))
);
CREATE INDEX "auditoria_entidade_idx" ON "auditoria"("entidade", "entidade_id");
