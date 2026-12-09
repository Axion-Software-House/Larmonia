# Retirada da Área do ministrante (F-12)

**Data:** 09/12/2026
**Origem:** manifestação da Direção do projeto, comunicada pelo desenvolvedor responsável pelas telas na AXION.
**O que muda em relação à documentação:** a F-12 (perfil Ministrante, `PORTAL_V1_FORMACAO_CONFIGURACOES.md` e inventário E3) deixa de existir.

## O que muda

- A tela F-12 e o perfil "Ministrante" saem do portal. O endereço `/formacao/f-12/` passa a responder "página não encontrada".
- A Gestão da formação (F-11) continua listando as ofertas, agora sem o link "Acompanhar oferta".
- O campo "Ministrante" da oferta continua, para indicar quem conduz a formação. Ele é uma função interna, não uma conta (`docs/REVISAO-DIRECAO.md`).

## Onde está no código

- `src/data/screen-catalog.json` (entrada F-12), `src/domain/navigation.ts` (rota), `src/domain/areas.ts` e `src/domain/models.ts` (perfil), `src/components/templates/portal-shell.tsx` (ícone).
- `src/features/institutional/formation.tsx`: trecho da F-12 e link da F-11.
- `src/features/institutional/technical-support.tsx`: nome do solicitante "Ministrante interno".
- Nenhum teste nem verificador dependia da F-12.

## Pendências

- A F-12 era a única tela que registrava presença, materiais e devolutivas das ofertas (`presence:`, `material:`, `feedback:`). As telas do professor continuam lendo essas chaves, mas sem quem as registre. A Direção precisa decidir se esses registros passam para a Coordenação (F-11) ou deixam de existir.
- Anexar a manifestação formal da Direção em `documentacao/` quando ela existir por escrito.
- Os documentos históricos (`docs/afi-01/`, `dist/`, `tools/screens.json`) não foram alterados.
