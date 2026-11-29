# D-PD-20 · Etapa 2 · Autenticação, autorização, auditoria, versionamento e concorrência (E4 e E5)

Data: 17/11/2026. **Proposta sem implementação.** A ocultação de botões não é mecanismo de autorização.

## E4 · Autenticação

| Alternativa | Descrição | Vantagens | Limitações |
| --- | --- | --- | --- |
| AU-1 · Própria na aplicação | Biblioteca de autenticação no servidor da aplicação; senhas com proteção forte; sessão no servidor | Portável; sem dependência de fornecedor; controle total do ciclo de vida (RQ-04) | Recuperação de acesso, proteção contra tentativas repetidas e envio de e-mail ficam com a equipe |
| AU-2 · Identidade gerenciada | Serviço externo autentica e devolve a identidade; o Portal decide o resto | Recuperação, segundo fator e proteções prontos | Dependência e localização de dados pessoais (VJ-07, VJ-14) |
| AU-3 · Contas institucionais existentes | Login com contas de e-mail da escola, se existirem | Sem nova senha | **Não verificado** se a escola tem contas individuais para todos; sem isso, inviável |

Requisitos comuns a todas:

- conta individual (RQ-02);
- várias funções por pessoa;
- identidade só pela sessão (RQ-03);
- independência do Emusys (RA-01);
- resposta genérica na recuperação (S-04);
- ciclo de vida registrado.

[Inferência] O segundo fator de autenticação para quem acessa C2 (Direção) reduz bastante o risco. Não é requisito aprovado e fica como ponto para a Direção.

**Recomendação preliminar:** AU-1 ou AU-2, decidido na Etapa 3 com o resultado da VJ-14. AU-3 só se a escola confirmar contas individuais.

## E4 · Autorização: onde aplicar

| Modelo | Descrição | Segurança | Testes | Manutenção | Auditoria |
| --- | --- | --- | --- | --- | --- |
| **AZ-A · Aplicação** | Uma política central no servidor decide (usuário, função, operação, objeto, Jornada, data) | Boa, se ninguém acessar o banco por fora | Fácil: testes unitários de política, inclusive negativos (RQ-29) | Uma linguagem | A decisão pode ser registrada no mesmo ponto |
| **AZ-B · Banco** | Políticas por linha no banco | Boa como barreira | Difícil para titularidade por período, concessões e impedimentos | Regras em duas linguagens | Parcial |
| **AZ-C · Ambas** | Aplicação decide tudo; banco impõe garantias que não dependem da aplicação | **Melhor (defesa em profundidade)** | Política testada na aplicação; garantias do banco testadas à parte | Moderada | Completa |

**Recomendação: AZ-C**, com divisão clara de responsabilidades:

| Camada | Responsabilidade |
| --- | --- |
| Aplicação (política central) | Função, competência transversal da Direção, exclusões fixas, titularidade e substituição **por período**, categorias DI-08, concessões nos seis estados, designações, impedimentos (PS-06), segregação (D14-2/3), finalidade declarada (C3, D) |
| Banco | Sem acesso do navegador; credencial da aplicação com privilégio mínimo; **tabelas de versões e de auditoria só aceitam inclusão** (sem alteração nem exclusão); dados C2 separados, com acesso só por operação específica |
| Registro | Toda leitura de C1, C3 e D gera evento (RQ-12); toda decisão de acesso negada a restrito gera evento técnico |

**Situações sensíveis e R5:** a política trata C2 como exclusiva da Direção, com impedidos sem acesso. A reclassificação nunca rebaixa a categoria do original.

**Testes:** matriz de testes negativos por endereço, API, exportação e busca (RQ-29) e de inferência (RQ-30), escrita **antes** dos serviços.

## E5 · Auditoria, versionamento e concorrência

| Tema | Alternativas | Recomendação |
| --- | --- | --- |
| Identificadores | Gerados pelo navegador (hoje) · gerados pelo servidor | Gerados pelo servidor, estáveis, nunca reaproveitados (RQ-18) |
| Autoria | Texto (hoje) · identidade autenticada | Usuário e função atuante, pela sessão (DV-07) |
| Data e hora | Navegador (hoje) · servidor | Servidor; data de referência operacional como configuração versionada (PDV-06) |
| Versionamento | (1) Atualizar no lugar e guardar histórico à parte · (2) **Cada versão é uma linha nova, só inclusão**, com referência à anterior · (3) Fonte de eventos completa | **(2)**: corresponde ao `previous` do protótipo e à regra "correção como novo registro"; (3) é complexa demais para o porte |
| Auditoria | (1) Gatilhos no banco · (2) **Registro na camada de serviços** · (3) Ambos | **(3)**: serviços registram o ato com contexto (função, competência, origem); o banco impede alteração da trilha |
| Conteúdo na auditoria | Antes e depois completos (hoje, DV-02) · **referência à versão** | Referência à versão; nada de C2 duplicado na trilha |
| Leituras restritas | Não registradas (hoje) · registradas | Evento de leitura por objeto, usuário, função e finalidade (EN-33) |
| Concorrência | Última gravação vence · **versão esperada** · bloqueio pessimista | Versão esperada (padrão já existente em 36 operações). Conflito leva à tela S-09, sem sobrescrever |
| Envio duplicado | Sem proteção (DV-08) · **chave da operação** | Chave da operação nas criações |
| Proteção da trilha | Permissões · permissões + encadeamento por resumo criptográfico · cópia externa periódica | Permissões e cópia externa; encadeamento como opção, se a Direção quiser prova reforçada |

### Preservação histórica × retenção

O princípio "nada se apaga" é institucional. A retenção legal ainda depende da VJ-05. A arquitetura deve **permitir** arquivar, anonimizar e eliminar por categoria (RQ-20) sem apagar a trilha de decisões, mas **não presume** retenção ilimitada. A regra só será configurada depois da validação jurídica.

### Especificações existentes a preservar

Testes de domínio de pedidos, orientações e encaminhamentos (12 dos 15 arquivos de teste usam essas funções), Singular (2), titularidade e referência temporal (verificações em `tools/`) e as mensagens de conflito já usadas ("Este registro mudou…", "O pedido mudou…").
