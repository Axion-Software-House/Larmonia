# Larmonia · Portal Larmonia

O repositório tem duas pastas:

| Pasta | Conteúdo |
| --- | --- |
| [`codigo/`](codigo/) | Projeto do Portal Larmonia (Next.js 16, React 19, TypeScript, Prisma). É a pasta de desenvolvimento. Antes de mexer, leia [`codigo/CLAUDE.md`](codigo/CLAUDE.md). |
| [`documentacao/`](documentacao/) | Pacote Mestre AXION (auditorias, decisões, governança, MIL, visual, conferências, testes históricos), além do Atlas MMA-02, da Diretriz de Recebimento Técnico e do Relatório de Alterações. Comece por [`documentacao/00-LEIA.md`](documentacao/00-LEIA.md). |

## Desenvolvimento

```bash
cd codigo
npm install
cp .env.example .env
docker compose up -d banco   # PostgreSQL local, para os testes da Fase 1
npm run dev
```

## Observações sobre a reorganização

- O código, que ficava em `06-codigo/retrato` dentro do pacote, agora está em `codigo/`.
- `documentacao/06-codigo/portal-larmonia.bundle` guarda o histórico git completo do código (ramos e marcas), como registro.
- Os documentos históricos que citam `06-codigo/retrato/...` não foram reescritos. Esse caminho agora corresponde a `codigo/...`.
- Os scripts de QA em `documentacao/09-testes-historicos-navegador` são evidência histórica e ficaram com a documentação.
- O `MANIFESTO-SHA256.txt` usa os caminhos originais do pacote. As linhas de `06-codigo/retrato/` não batem mais a partir de `documentacao/`.
