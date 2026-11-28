# D-PD-20 · Etapa 2 · Comparação das alternativas de arquitetura (E3)

Data: 17/11/2026. **Comparação técnica. Nenhuma arquitetura está aprovada; nenhum fornecedor foi escolhido.** Base: inventário de escritas (E1/E2), Etapa 1, Requisitos de backend v1.1, requisitos não funcionais consolidados.

**Marcação:** [Fato] · [Inferência].

## 1. Alternativas

| Alternativa | Descrição | Onde ficam as regras |
| --- | --- | --- |
| **A · Aplicação integrada com servidor** | O projeto atual deixa de ser exportação estática e passa a ter um servidor de aplicação no mesmo código. As telas chamam operações do servidor; o servidor aplica regras, autorização e auditoria e grava no banco | Camada de serviços no servidor, no mesmo repositório |
| **B · Frontend separado e API própria** | O frontend continua estático (como hoje) e conversa com uma API independente, publicada à parte | Na API |
| **C · Serviços gerenciados com regras protegidas** | Banco, identidade e armazenamento de um serviço gerenciado. As regras ficam em funções do lado do servidor oferecidas pelo serviço e em políticas do banco | Funções gerenciadas e políticas do banco |
| **A+C · Híbrida** | Arquitetura A, com banco relacional, cópias de segurança e, opcionalmente, identidade **gerenciados**. O navegador nunca acessa o banco diretamente | Camada de serviços da aplicação; banco como segunda barreira |

## 2. Comparação

**Escala:** ●●● forte · ●● adequado · ● fraco.

| # | Critério | A | B | C | A+C |
| --- | --- | --- | --- | --- | --- |
| 1 | Reaproveitamento do código | ●●● Telas, componentes e `src/domain` (TypeScript) rodam no servidor sem tradução | ●● Telas reaproveitadas; regras migram para a API e a interface precisa de uma camada de chamadas | ● Regras traduzidas para políticas do banco ou funções do fornecedor | ●●● Igual a A |
| 2 | Fidelidade visual Stitch | ●●● Interface intocada | ●●● Interface intocada | ●●● Interface intocada | ●●● |
| 3 | Segurança | ●●● Uma fronteira de confiança; banco sem exposição | ●●● Fronteira na API; mais superfície (CORS, tokens) | ●● Seguro se o navegador não acessar o banco; arriscado se acessar | ●●● |
| 4 | Autenticação e autorização | ●●● Regras complexas (titularidade por período, concessões, impedimentos, categorias) em código testável | ●●● Igual, na API | ● Essas regras em políticas de banco são difíceis de escrever, testar e auditar | ●●● Regras na aplicação; banco como segunda barreira |
| 5 | Persistência compartilhada | ●●● | ●●● | ●●● | ●●● |
| 6 | Versionamento | ●●● Padrão `previous` vira tabela de versões | ●●● | ●● Gatilhos no banco | ●●● |
| 7 | Auditoria | ●●● Transversal na camada de serviços | ●●● | ●● Gatilhos e registros do fornecedor | ●●● |
| 8 | Concorrência | ●●● Contrato de versão esperada já existe em 36 operações | ●●● | ●● | ●●● |
| 9 | Integração Emusys | ●● Rotina agendada no servidor; atenção ao IP compartilhado | ●●● Serviço próprio com saída controlada | ●● Funções agendadas do fornecedor; IP compartilhado | ●● Igual a A; pode ter executor dedicado |
| 10 | Manutenção | ●●● Um código, uma publicação | ● Dois códigos, duas publicações, contrato de API a manter | ●● Menos infraestrutura, regras espalhadas | ●●● Menos infraestrutura que A puro |
| 11 | Complexidade de desenvolvimento | ●●● Menor | ● Maior | ●● Média, alta nas políticas | ●●● |
| 12 | Facilidade de testes | ●●● Testes de domínio existentes (Node) reaproveitados | ●●● Testes de API | ● Testes de políticas de banco mais trabalhosos | ●●● |
| 13 | Recuperação de dados | Depende da infraestrutura | Igual | ●●● Cópias gerenciadas | ●●● Cópias gerenciadas |
| 14 | Escalabilidade proporcional | ●●● Dezenas de usuários internos | ●●● | ●●● | ●●● |
| 15 | Custo recorrente | ●● Hospedagem com servidor + banco | ● Duas hospedagens + banco | ●●● Pacote único | ●● |
| 16 | Dependência de fornecedores | ●●● Baixa (servidor Node em qualquer hospedagem) | ●●● Baixa | ● Alta (identidade e políticas proprietárias) | ●● Moderada, limitada ao banco gerenciado e, se usada, à identidade |
| 17 | Portabilidade | ●●● | ●●● | ● | ●● Banco relacional de código aberto é portável; identidade gerenciada reduz portabilidade |
| 18 | Continuidade institucional | ●●● Uma linguagem e uma base; menos pessoas | ●● Exige mais competências | ●● Depende do fornecedor | ●●● |

## 3. Riscos e dependências

| Alternativa | Principais riscos | Dependências |
| --- | --- | --- |
| A | Deixar regras nas telas por pressa (DV-09); acoplamento entre interface e serviços | Hospedagem que execute servidor Node; VJ-14 |
| B | Retrabalho de contrato de API; duplicação de validações; custo de manutenção | Duas hospedagens; equipe maior |
| C | Regras institucionais complexas traduzidas para políticas; aprisionamento ao fornecedor; acesso direto do navegador ao banco | Fornecedor; VJ-07 e VJ-14 |
| A+C | Uso de recursos proprietários do banco ou da identidade que reduzam a portabilidade | VJ-07 e VJ-14; escolha do banco gerenciado |

## 4. Esforço relativo [Inferência]

Ponto de partida: 42 operações institucionais a portar, 28 sem teste de domínio.

| Alternativa | Esforço relativo de desenvolvimento | Motivo |
| --- | --- | --- |
| A | 1,0 (referência) | Regras e telas em TypeScript reaproveitadas |
| A+C | 0,9 a 1,0 | Igual a A, com menos trabalho de infraestrutura e cópias |
| C | 1,1 a 1,4 | Tradução das regras para políticas e funções |
| B | 1,3 a 1,5 | Contrato de API, cliente HTTP, duas publicações |

Valores em reais só na Etapa 4.

## 5. Recomendação técnica preliminar

**A+C (híbrida): aplicação integrada com servidor e serviços gerenciados de infraestrutura.**

| Responsabilidade | Componente |
| --- | --- |
| Telas Stitch, navegação, rascunhos locais (classe B) | Aplicação (cliente) |
| Comandos de escrita, regras de domínio, autorização, auditoria, versões, data do servidor | **Camada de serviços da aplicação, no servidor** |
| Persistência relacional, transações, integridade, cópias | Banco relacional gerenciado; acesso **só** pelo servidor |
| Autenticação | Biblioteca na aplicação **ou** identidade gerenciada, usada só para autenticar (decisão na Etapa 3, com a E4 deste pacote) |
| Integração Emusys | Módulo isolado no servidor, com execução agendada |

**Preservar a evolução:** a camada de serviços deve ter fronteiras claras (um serviço por módulo), para que, se um dia houver outro cliente (por exemplo, um aplicativo), possa ser extraída como API (alternativa B) sem reescrever regras.

**Esta recomendação não é aprovação.** Depende da avaliação da Lari, da decisão da Direção, da VJ-14 e da VJ-07.
