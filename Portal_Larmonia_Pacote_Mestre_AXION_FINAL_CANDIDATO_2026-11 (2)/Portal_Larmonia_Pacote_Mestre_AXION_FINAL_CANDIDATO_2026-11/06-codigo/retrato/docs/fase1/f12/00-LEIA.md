# Fase 1 · F1.2 e frentes paralelas · Guia de leitura

Data: 23/11/2026.

| Entregável                                | Arquivo                                                                                                            |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| E1 · Novas diretrizes institucionais      | `E1_REGISTRO_NOVAS_DIRETRIZES.md`                                                                                  |
| E2 · Governança e autorização por núcleos | `E2_GOVERNANCA_AUTORIZACAO_NUCLEOS.md`                                                                             |
| E3 · Núcleo Singular e Conselho           | `E3_SINGULAR_CONSELHO.md`                                                                                          |
| E4 · DV-12                                | `E4_DV12_REGISTRO_ENCAMINHAMENTO.md`                                                                               |
| E5 · Alinhamento com a Axion              | `E5_ALINHAMENTO_AXION.md`                                                                                          |
| E6 · Design System                        | `docs/design-system/INVENTARIO_E_PLANO_CONSOLIDACAO.md` e `docs/design-system/DS-LARMONIA.md`; `CLAUDE.md` na raiz |
| E7 · Controle de continuidade da F1.2     | `E7_CONTROLE_CONTINUIDADE_F12.md`                                                                                  |
| E8 · Relatório executivo                  | `E8_RELATORIO_EXECUTIVO.md`                                                                                        |
| Evidências                                | `docs/fase1/f12-evidencias/`                                                                                       |

## Reprodução (dados fictícios)

```bash
cp .env.example .env           # trocar por valores fictícios
docker compose up -d banco     # PostgreSQL 17
npm ci
npx tsc --noEmit && npm test
npm run test:fase1             # cria bancos descartáveis
npm run db:migrar && npm run db:carga-ficticia
npm run build && npm start     # http://127.0.0.1:3000/nova/api/saude/
```
