# Mapa Mestre da Aplicação · Portal Larmonia (MMA-01)

Data: 23/11/2026. Base: `Portal_Larmonia_Pacote_Mestre_AXION_FINAL_CANDIDATO_2026-11` (ramo `fase1-fundacoes`, commit `29ae7e3`). Situação: **candidato**, até a aprovação da Direção.

Instrumento visual e didático para entender o Portal: telas, funcionalidades, fluxos, permissões, arquitetura, estado de desenvolvimento e plano. Foi construído só com fontes existentes no Pacote Mestre FINAL_CANDIDATO e no código do ramo `fase1-fundacoes`. **Não altera o Portal, não cria regras e não declara a V1.0 operacional.** Em divergência, vale o documento citado.

## Como abrir

1. Extraia o `.zip`.
2. Abra `01-MAPA-INTERATIVO/index.html` com dois cliques (Chrome, Edge, Firefox ou Safari atuais).
3. Não precisa de internet, instalação, serviço externo nem credencial.

No mapa: menu lateral por camada; busca no topo (tela, operação, contrato, fluxo, entidade, permissão, pendência); filtros em Perfis, Permissões, Operações, Contratos, Navegação e Estado; fichas com partes expansíveis; diagramas de fluxo clicáveis; legenda em "Legenda e limites".

## Conteúdo

| Pasta | Entrega | Conteúdo |
| --- | --- | --- |
| `01-MAPA-INTERATIVO` | E1 (MMA-01A) | `index.html` autocontido |
| `02-MAPA-DOCUMENTAL` | E2 (MMA-01B) | Visão geral e fichas de todas as telas, por perfil |
| `03-FLUXOS` | E3 | 12 fluxos com raias: tabela de passos, `FX-nn.svg` e fonte Mermaid `FX-nn.mmd` |
| `04-PERMISSOES` | E4 | Matriz de navegação e relações (`.md` e `.csv`), matriz de permissões, operações |
| `05-ARQUITETURA` | Camada 6 | Arquitetura A+C, Emusys, dados e estados; diagramas `.svg` |
| `06-IMPLEMENTACAO` | E5 | Indicadores por tela, fases, VT-01 a VT-20, pendências |
| `07-REFERENCIAS` | E6 | Relatório de validação, fontes, dados extraídos e gerador |
| `MANIFESTO-SHA256.txt` | E7 | Somas SHA-256 de todos os arquivos (`sha256sum -c MANIFESTO-SHA256.txt`) |

## Números

46 telas da V1.0 com ficha (de 66 no catálogo); 12 fluxos com 90 passos; 121 relações de navegação; 23 contratos; 62 operações do protótipo e 19 propostas; 43 linhas de permissão; 42 entidades; 28 fontes. Testes de interatividade: 59 de 59 aprovados.

## Limites principais

- A V1.0 existe só como protótipo; nenhuma tela está implementada no servidor ou homologada.
- A integração com o Emusys não está implementada.
- As referências A01 a A03 não foram localizadas.
- Navegação das telas C, D e S vem dos links do protótipo, não de documento.
- Lista completa: `07-REFERENCIAS/E6_RELATORIO_VALIDACAO.md`, seção 4.

Sem dados pessoais reais. Sem credenciais. Sem o Ato A-01 reservado.
