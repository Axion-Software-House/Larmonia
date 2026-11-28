#!/bin/sh
# Somente desenvolvimento local. Cria os papéis do Portal no cluster do
# contêiner. Senhas vêm do arquivo .env (fictícias e descartáveis), nunca do
# repositório. Executado uma vez pela imagem oficial do PostgreSQL na criação
# do volume.
set -eu
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<SQL
CREATE ROLE larmonia_migracao LOGIN PASSWORD '${LARMONIA_SENHA_MIGRACAO}';
CREATE ROLE larmonia_app LOGIN PASSWORD '${LARMONIA_SENHA_APP}';
CREATE ROLE larmonia_auditoria NOLOGIN;
-- O papel de migração precisa poder transferir a função de auditoria ao
-- papel larmonia_auditoria (dono da função, sem login).
GRANT larmonia_auditoria TO larmonia_migracao;
CREATE DATABASE larmonia_dev OWNER larmonia_migracao;
SQL
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname larmonia_dev <<SQL
REVOKE ALL ON SCHEMA public FROM PUBLIC;
ALTER SCHEMA public OWNER TO larmonia_migracao;
SQL
