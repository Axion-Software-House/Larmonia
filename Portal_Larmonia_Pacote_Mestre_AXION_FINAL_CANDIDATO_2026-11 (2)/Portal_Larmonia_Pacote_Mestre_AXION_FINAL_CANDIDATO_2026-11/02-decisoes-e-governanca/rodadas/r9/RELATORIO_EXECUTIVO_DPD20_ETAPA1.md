# Relatório executivo · D-PD-20 · Etapa 1 (levantamento arquitetural)

Data: 17/11/2026. Para a Direção e a Lari. **Nenhuma arquitetura foi escolhida.**

## 1. Registros

- **D-PD-20 iniciada** para estudo: estado "Em planejamento autorizado". Matriz das 24 D-PD: só ela mudou.
- **Retorno do advogado** registrado como informado pela Direção (favorável à continuidade). Forma e data não informadas; **nenhuma VJ é considerada respondida**; a D-PD-16 não mudou.

## 2. Principais achados

1. **O Portal é um protótipo sem servidor.** Ele é publicado como site estático, guarda tudo na sessão do navegador e não tem autenticação, autorização no servidor nem integração. O que existe de "backend" são as regras de domínio no navegador e os Requisitos de backend v1.1.
2. **A interface e as regras de domínio são reaproveitáveis.** As telas Stitch estão incorporadas: P aprovado; C-01 a C-14 e D-01 a D-04 incorporadas. As regras estão isoladas em `src/domain`, com fontes únicas (titular, Momento Atual, data de referência) e testes que servem de especificação.
3. **Precisam ser construídos:** persistência multiusuário, identidade, autorização no servidor, auditoria real, datas do servidor e integração. Também será preciso rever o modo de publicação estática.
4. **As gravações estão dentro das telas**, em cerca de 12 componentes, e não numa camada de serviço. Esse é o maior risco de retrabalho e o principal insumo para estimar o desenvolvimento.
5. **Identidade e titularidade (M1 e M2) são a base de tudo** e são os módulos mais dependentes do Emusys.
6. **Sete decisões de integração podem ser tomadas agora**, porque independem do fornecedor. As que dependem das 15 respostas estão mapeadas pergunta a pergunta.
7. **Achado novo:** se o limite de 60 requisições por minuto do Emusys valer por IP (pergunta 12), a escolha de hospedagem com IP compartilhado pode ser afetada.
8. **As telas S-01 a S-10 entram na V1.0, mas não têm referência Stitch.** É preciso pedi-la antes da implementação, para não voltar ao visual antigo.

## 3. Entregáveis da Etapa 1

| Item | Documento |
| --- | --- |
| 1 a 3 · Diagnóstico, inventário e mapa de módulos | `DPD20_E1_DIAGNOSTICO_INVENTARIO_MODULOS.md` |
| 4 · Requisitos não funcionais | `DPD20_E1_REQUISITOS_NAO_FUNCIONAIS.md` |
| 5 e 6 · Dependências, riscos e decisões que aguardam o Emusys | `DPD20_E1_DEPENDENCIAS_RISCOS_EMUSYS.md` |
| 7 · Sequência | Seção 4 deste relatório |

## 4. Sequência proposta para as próximas etapas (item 7)

| Etapa | Conteúdo | Pode começar | Depende de |
| --- | --- | --- | --- |
| **2 · Alternativas** | Abre com o inventário das operações de escrita por tela (insumo de custo). Depois compara: (a) aplicação com servidor no mesmo projeto, frontend estático com API separada, ou banco e autenticação gerenciados com regras no servidor; (b) autorização na aplicação, no banco, ou nos dois; (c) auditoria e versionamento; (d) autenticação própria ou gerenciada; (e) hospedagem com dados no Brasil; (f) backup e recuperação | **Já**, com hipóteses declaradas | Nada que bloqueie |
| **3 · Proposta** | Arquitetura recomendada; modelo lógico a partir das 38 entidades (sem SQL); camada de integração; elementos condicionados | Depois da Etapa 2 | VJ-14 para fechar a infraestrutura; respostas do Emusys para o conector |
| **4 · Dimensionamento** | Custos de desenvolvimento por módulo, implantação, infraestrutura, manutenção, backup e serviços; **proposta de RPO e RTO** | Depois da Etapa 3 | Referências da D-PD-21 |
| **5 · Aprovação** | Submissão à Direção e à Lari | Depois da Etapa 4 | D-PD-15, PDV-03, VJ, Emusys, PS-06, PDV-06, tetos definitivos, RPO e RTO |

### Em paralelo, sem esperar a arquitetura

1. **Autorizar o envio ao Emusys**, com remetente, e o envio da versão 3 ao advogado, se ainda não houver resposta documentada às VJ. As respostas são condição de aprovação.
2. **Atos da PS-06** (C1, depois C2) e **canais da R5**.
3. **Bloco B1:** D-PD-04, 08, 09 e 19 antes do banco definitivo, com a Coordenação.
4. **D-PD-15 e PDV-03:** preparação das deliberações.
5. **PDV-06** e **H3-06**.
6. **Referência visual Stitch** para as telas S-01 a S-10.

## 5. Decisões solicitadas à Direção

1. Avaliar a Etapa 1 e autorizar a Etapa 2 (alternativas técnicas).
2. Decidir sobre os envios ao Emusys e ao advogado.
3. Se houver documento do advogado, fornecê-lo para registrar as respostas às VJ.

## 6. Escopo preservado

- Código só lido no marco `71796a1`, com a árvore de trabalho limpa.
- Nenhuma alteração de telas, permissões ou entidades; nenhum banco, SQL, dado real, chamada à API, contratação, implantação, homologação ou envio.
- Mantidos: as 38 entidades; a Governança v1.1; a MIL; B28-S01 e B28-CON em P2; o inventário P0 = 0, P1 = 0, P2 = 9, P3 = 12; H1 a H5 não homologados.
