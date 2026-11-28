# Relatório de consolidação · Governança Oficial v1.1 e pacote completo

Data: 11/11/2026. Autorização: consolidação documental e empacotamento completo do Portal Larmonia. Nada além disso.

## 1. Base

| Item | Situação |
| --- | --- |
| Pacote consolidado de 10/11 | Indisponível no computador do usuário. **O pacote foi refeito do zero**, sem depender dele |
| Código | Repositório de desenvolvimento do ambiente de trabalho, conferido: HEAD `e099e59`, tag `stitch-d04-2026-11-10`, árvore limpa, 53 commits, 54 tags. `git fsck` sem erros (só commits soltos não referenciados no repositório de trabalho; o clone do pacote não os contém) |
| Cópia do código | `git clone --no-local`, remoto removido; nenhuma alteração; nenhum commit |
| Documentos e evidências anteriores | Copiados das pastas de trabalho das etapas anteriores, que contêm o mesmo conteúdo dos pacotes entregues |
| Documentos institucionais | Originais copiados do computador do usuário (`Downloads/LARI` e `Downloads`) |
| Fonte normativa | `GOVERNANCA_INTEGRADA_PORTAL_LARMONIA_BASE_APROVADA_PARA_V1_1.md`, preservada sem alteração |

## 2. O que foi produzido

| Documento | Conteúdo |
| --- | --- |
| `GOVERNANCA_INTEGRADA_PORTAL_LARMONIA_OFICIAL_V1.1.md` | DI-01 a DI-10, decisões complementares, princípios, matriz sintética, requisitos, pendências. Cada regra com: aprovado, existente no protótipo, implementação pendente, dependente de backend |
| `MATRIZ_DECISOES_APROVADAS.md` | Decisões, situação no protótipo, backend, achados |
| `MATRIZ_COMPETENCIAS_ATUALIZADA.md` | Ações × perfis × operações, competência, natureza, registro |
| `MATRIZ_INTEGRACAO_ATUALIZADA.md` | Processos: funcionamento atual × aprovado |
| `MATRIZ_VISIBILIDADE_INFORMACOES.md` | Categorias A a E |
| `INVENTARIO_COMPLETO_PORTAL.md` | 66 telas, com o impacto da v1.1 |
| `GUIA_FUNCIONAL_ATUALIZADO.md` | Regras gerais e cada tela, com atual × aprovado; o original preservado |
| `PLANO_ADEQUACAO_FUNCIONAL.md` | Matriz de pendências e etapas A a E (não executadas) |
| `REQUISITOS_BACKEND_ATUALIZADOS.md` | Conceitos, estados, autorização, operações, auditoria, Emusys, migração, matriz por decisão |
| `GUIA_RECONSTRUCAO_PORTAL_LARMONIA.md` | Reconstrução por um desenvolvedor externo |

## 3. Fidelidade às decisões aprovadas

- As dez diretrizes e as decisões complementares foram transcritas sem restrição adicional:
  - Núcleo Singular;
  - confirmação de recebimento;
  - visibilidade ao professor.
- As propostas anteriores divergentes estão listadas como superadas (Governança v1.1, seção 19). Entre elas:
  - restrição da Direção;
  - mediação obrigatória;
  - reabertura só pela Coordenação;
  - limite de duração da substituição;
  - "uma orientação vigente por pedido".
- As oito pendências complementares continuam abertas, sem decisão presumida.

## 4. Divergências entre o aprovado e o protótipo

| Regra | Divergência | Achado |
| --- | --- | --- |
| DI-01 | Natureza e competência não registradas; vínculo C-03 × D-02 ausente | PCD-03 |
| DI-02 | Encaminhamento e confirmação inexistentes | PCD-02 |
| DI-03 | Orientação da Direção rotulada como da Coordenação | PCD-01 |
| DI-04 | Orientação aceita em pedido encerrado | PCD-05 |
| DI-05 | Recorte por urgência; sem "Em acompanhamento institucional" | Pendência D-02 |
| DI-06 / DI-07 | Modelo `access:<nome>`; situação temporal divergente C-14 × D-03 | PCD-04, PCD-08 |
| DI-08 / DI-10 | Proteção só de interface; sem trilha | AUD-15, PCD-16 |
| DI-09 | Titular como autor em C-01, C-07, C-08 Evolução | AUD-22, PCD-06 |

## 5. Testes e reconstrução

Os testes obrigatórios e a reconstrução foram executados **depois da geração do ZIP**, a partir dele, numa pasta nova. Por isso, o resultado não pode constar desta cópia, que está dentro do ZIP. Está na versão deste relatório entregue junto com o pacote, fora dele.

## 6. Controle

- Código não modificado; nenhum commit; nenhuma funcionalidade nova.
- Sem backend, schema SQL, integração Emusys nem início da D-05.
- Nada publicado.
- Pacote sem `node_modules`, caches, `.env` ou credenciais.
