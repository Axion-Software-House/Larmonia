# Relatório de consolidação · referências oficiais da MIL e preparação final da Etapa A

Data: 11/11/2026. Autorização: **oficialização documental das decisões pedagógicas e preparação final da Etapa A.**

## 1. Base

| Item | Situação |
| --- | --- |
| Pacote de origem | `Portal_Larmonia_Completo_Governanca_v1.1_MIL_Oficial_2026-11.zip`, SHA-256 `e73da161…40ed`, preservado como marco (não alterado) |
| Auditoria Comparativa | `Portal_Larmonia_Auditoria_Comparativa_MIL_2026-11.zip`, SHA-256 `83d22d26…fcc1`; os sete documentos foram incorporados sem alteração em `auditoria-comparativa-mil/` |
| Código | `e099e59`, tag `stitch-d04-2026-11-10`; árvore limpa; cópia idêntica à do pacote de origem |
| Fontes | Todo o conteúdo vem do ambiente de trabalho. A nova entrega não depende de arquivos da pasta `Downloads` |

## 2. O que foi feito

1. **Formalização das 12 decisões:** `DECISOES_INSTITUCIONAIS_MIL_APROVADAS_2026-11-11.md` (MIL-01 a MIL-12), com as cinco categorias de estado das referências.
2. **Atualização das referências oficiais:**
   - os documentos institucionais foram reorganizados por estado em `institucional/`, sem alteração de conteúdo;
   - o SHA-256 foi recalculado (`INVENTARIO_DOCUMENTOS_INSTITUCIONAIS_ATUALIZADO.md`);
   - a correspondência entre os caminhos antigos e os novos está no fim do inventário.
3. **Base Musical:** a regra "mesmo nivelamento da Formação Musical; muda a abordagem pedagógica" ficou registrada (MIL-06). Foi classificada como **regra institucional aprovada, coerente com o modelo atual do Portal**. O Guia Funcional da v1.1 já trazia a mesma regra.
4. **Documentos atualizados:**

| Documento pedido | Entrega |
| --- | --- |
| Inventário de Documentos Institucionais | `INVENTARIO_DOCUMENTOS_INSTITUCIONAIS_ATUALIZADO.md` |
| Matriz de Coerência MIL × Portal | `MATRIZ_COHERENCIA_MIL_PORTAL_ATUALIZADA.md` (M-01 a M-28) |
| Proposta de Referências Oficiais | `REFERENCIAS_OFICIAIS_LARMONIA_APROVADAS.md` (a proposta fica preservada como histórico) |
| Matriz de Decisões Aprovadas | `MATRIZ_DECISOES_APROVADAS_ATUALIZADA.md` (a matriz da v1.1 fica preservada) |
| Guia Funcional, onde necessário | Complemento na seção 6 do adendo (P-08, C-08, P-09, C-07, P-19, C-11, textos) |
| Requisitos do backend, onde necessário | Complemento na seção 7 do adendo (RB-MIL-1 a RB-MIL-5) |
| Índice das fontes institucionais | `INDICE_FONTES_INSTITUCIONAIS.md` |
| Manifesto documental | `MANIFESTO_DOCUMENTOS_AUSENTES.md` na raiz, atualizado; `historico-pacotes/INDICE-PACOTES.md` com os dois pacotes da série MIL |
| Adendo à Governança v1.1 | `ADENDO_GOVERNANCA_V1.1_2026-11-11.md` (planejamento privado, Singular, relatórios, referências pedagógicas) |
| Plano final da Etapa A | `PLANO_EXECUCAO_ETAPA_A.md` |
| Guia de reconstrução | `GUIA_RECONSTRUCAO_PACOTE.md` |

**Por que o Guia Funcional e os requisitos de backend foram complementados pelo adendo, e não editados:** os dois ficam dentro de `governanca-oficial-v1.1/`. Para preservar a v1.1 sem reescrita silenciosa, a pasta inteira foi mantida idêntica à do pacote de origem (conferido com `diff -r`).

## 3. Efeito das decisões sobre a Etapa A

**As 12 decisões não alteram nenhuma das correções A1 a A6** e não acrescentam correções. A A6 fica definida na alternativa A6.2, aprovada como referência e **não implementada**. O detalhe está na seção 1 do `PLANO_EXECUCAO_ETAPA_A.md`.

## 4. Pontos de atenção registrados

- **Registro de Validações da Parte III:** foi classificado como REVISÃO EM DESENVOLVIMENTO, porque é o instrumento de controle da revisão em curso. Sua lista de fontes tem escopo próprio (MIL-09).
- **Materiais fora da classificação:** os de apoio, de formação e complementares ficam numa tabela própria do inventário, para não serem confundidos com versões históricas.
- **Pendências futuras:** foram acrescentadas EF-08 a EF-10 (harmonização dos nomes dos níveis, conclusão da Parte 3, conferência do Drive), decorrentes das decisões MIL-02 a MIL-04, para rastreabilidade. Não autorizam desenvolvimento.

## 5. Integridade e reconstrução

A verificação foi feita a partir do ZIP, depois de gerado. Os resultados reais constam da versão deste relatório entregue fora do pacote, porque a cópia interna não pode conter o SHA do próprio pacote.

## 6. Controle

- Código, testes, sementes, modelos, rotas, estilos e dependências: não modificados.
- Nenhum commit.
- Etapa A não implementada; Etapa B não iniciada.
- Sem backend, schema SQL, Emusys ou publicação.
- Governança Oficial v1.1 preservada.
- Documentos originais com conteúdo intacto (SHA-256 iguais aos do inventário da Fase 1).
