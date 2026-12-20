-- BC-X-06 · O dia da instituição é o de Fortaleza, não o do servidor do banco
-- (UTC). Entre 21h e 24h em Fortaleza, current_date já é o dia seguinte.
-- Esta função vale em qualquer conexão, inclusive atrás de pooler em modo
-- transação, onde o fuso da sessão não é confiável.

CREATE OR REPLACE FUNCTION "larmonia_hoje"() RETURNS DATE
  LANGUAGE sql STABLE
  AS $$ SELECT (now() AT TIME ZONE 'America/Fortaleza')::date $$;

REVOKE ALL ON FUNCTION "larmonia_hoje"() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION "larmonia_hoje"() TO "larmonia_app";

-- Colunas que usavam CURRENT_DATE como padrão (as tabelas são as criadas em
-- 20261209120000, 20261210120000, 20261211120000 e 20261212120000).
ALTER TABLE "indicacao_experiencia" ALTER COLUMN "data" SET DEFAULT "larmonia_hoje"();
ALTER TABLE "apresentacao_realizacao" ALTER COLUMN "data" SET DEFAULT "larmonia_hoje"();
ALTER TABLE "relatorio_versao" ALTER COLUMN "data" SET DEFAULT "larmonia_hoje"();
ALTER TABLE "mapa_versao" ALTER COLUMN "data" SET DEFAULT "larmonia_hoje"();
