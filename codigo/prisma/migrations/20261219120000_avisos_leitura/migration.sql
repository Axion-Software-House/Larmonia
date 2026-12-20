-- S-02 · Notificações (EN-30; ESC-50; DPD20 D1): marca de leitura de avisos
-- por usuário no servidor, sem valor de confirmação formal de recebimento
-- (DI-02). Marcar como lido não resolve a pendência subjacente.
CREATE TABLE "leitura_aviso" (
    "profissional_id" UUID NOT NULL,
    "aviso_id" TEXT NOT NULL,
    "lida_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "leitura_aviso_pkey" PRIMARY KEY ("profissional_id", "aviso_id"),
    CONSTRAINT "leitura_aviso_id_check" CHECK (char_length(btrim("aviso_id")) > 0 AND char_length("aviso_id") <= 120)
);
ALTER TABLE "leitura_aviso" ADD CONSTRAINT "leitura_aviso_profissional_id_fkey"
  FOREIGN KEY ("profissional_id") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

GRANT SELECT, INSERT, UPDATE ON "leitura_aviso" TO "larmonia_app";
