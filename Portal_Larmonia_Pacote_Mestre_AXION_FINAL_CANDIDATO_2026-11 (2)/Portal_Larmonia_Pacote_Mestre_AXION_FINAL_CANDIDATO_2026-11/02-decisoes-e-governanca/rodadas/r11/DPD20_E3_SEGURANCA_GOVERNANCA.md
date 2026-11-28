# D-PD-20 · Etapa 3 · Segurança e governança (E4)

Data: 17/11/2026. **Proposta sem implementação.** A interface nunca é mecanismo de segurança.

## 1. Autorização em duas camadas

### 1.1 Aplicação: política central de acesso

Uma única função de decisão no servidor, usada por **todas** as operações e leituras.

| Ordem | Verificação | Fonte |
| --- | --- | --- |
| 1 | Identidade autenticada e conta ativa | RQ-02 a RQ-04 |
| 2 | Funções da pessoa e competência para a operação (consultar, registrar, decidir, aprovar, executar, supervisionar) | DI-01; Requisitos de backend, seção 3 |
| 3 | Exclusões fixas: impersonação de professor; planejamento privado de outro; competências exclusivas da Direção para a Coordenação | Requisitos de backend, seção 3, item 4 |
| 4 | Categoria da informação (A, B, C1, C2, C3, D, E) | DI-08 |
| 5 | Vínculo com o objeto: Jornada; titularidade **vigente na data do ato**; titularidade histórica para leitura do que o próprio professor registrou; substituição no período e nas aulas | RQ-07; DI-06 |
| 6 | Concessão em vigor (estado "Em vigor", dentro de início e término, escopo e operações) | D-PD-14 |
| 7 | Designação formal vigente | DI-07; PS-06 C2 |
| 8 | **Impedimento** (prevalece sobre qualquer permissão) | PS-06 |
| 9 | Segregação: ninguém aprova o que solicitou, aquilo de que é beneficiário ou em que está impedido | D14-2/3 |
| 10 | Finalidade declarada (C3; D fora das ofertas ministradas) | DI-08 |
| 11 | Resultado: permitir ou negar, com motivo genérico; registro de leitura ou de negação quando restrito | RQ-12 |

**Regra-base:** nega por padrão. Uma permissão só existe se houver regra explícita.

### 1.2 Banco: proteções complementares

| Proteção | Proposta |
| --- | --- |
| Acesso | Só o servidor da aplicação; nenhuma credencial no navegador |
| Privilégio mínimo | Credenciais separadas: execução da aplicação (sem alterar estrutura); manutenção de estrutura (só na publicação); cópias (só leitura); integração (só área de preparação e vínculos) |
| Versões e auditoria | Tabelas só por inclusão: a credencial da aplicação não tem permissão de alterar nem excluir |
| C2 | Estruturas separadas; acesso só por operações específicas, com credencial ou função própria do banco |
| Exclusão física | Bloqueada para registros institucionais; eliminação futura só pelo procedimento aprovado depois da VJ-05 |
| Transações | Titularidade, concessões e decisões em transações com isolamento suficiente para impedir períodos sobrepostos |
| Restrições | Períodos sem sobreposição (titularidade, substituição); unicidade da chave da operação; referências obrigatórias |

## 2. Autenticação

| Critério | AU-1 · Própria da aplicação | AU-2 · Serviço de identidade gerenciado |
| --- | --- | --- |
| Segurança | Boa, se seguir práticas consolidadas (proteção forte de senhas, bloqueio por tentativas, sessões no servidor) | Boa; proteções prontas |
| Recuperação de acesso | A construir, incluindo envio de e-mail; resposta genérica (S-04) | Pronta; a resposta genérica precisa ser configurada |
| Controle de sessões e revogação | Total (sessões no servidor, revogação imediata) | Depende do serviço; revogação via provedor |
| Proteção das credenciais | Responsabilidade da escola e do prestador | Responsabilidade do fornecedor |
| Segundo fator | Biblioteca adicional | Normalmente disponível |
| Custo | Sem licença; serviço de envio de e-mail; mais horas de manutenção | Gratuito ou baixo no porte da escola (a cotar na Etapa 4) |
| Manutenção | Maior | Menor |
| Portabilidade | Alta | Média; migrar senhas entre provedores pode ser difícil |
| Governança (DI-01, RQ-04) | Funções e ciclo de vida no próprio Portal | Funções continuam no Portal; o provedor só autentica |
| Dependência de fornecedor | Baixa | Moderada; localização dos dados pessoais (VJ-14, VJ-07) |

**Recomendação preliminar:**

- **AU-1 como referência preferencial**, por portabilidade e independência, com **segundo fator para a Direção**. O segundo fator é proposta, não requisito aprovado.
- **AU-2** é alternativa válida se a VJ-14 admitir o fornecedor e a Direção preferir reduzir manutenção.

Em ambas, a autenticação é **independente do Emusys** e as **funções ficam no Portal**.

## 3. Auditoria

### 3.1 Eventos auditáveis

| Grupo | Eventos |
| --- | --- |
| Atos institucionais | As 42 operações da classe A (evento por operação, E2) |
| Leituras | Leitura de C1, C3 e D (RQ-12). [Proposta] Também de C2, pela Direção, por causa dos impedimentos |
| Acesso negado | Tentativa negada sobre objeto restrito |
| Autenticação | Entrada, falha, bloqueio, recuperação, encerramento de sessão |
| Administração | Contas, funções, concessões, designações, configurações (LF-01) |
| Integração | Execuções de sincronização, falhas, divergências |
| Exportações | Toda exportação (RQ-28; D-PD-15) |
| Operação | Cópias, restaurações, ensaios |

### 3.2 Conteúdo do registro

| Campo | Observação |
| --- | --- |
| Identificador do evento | Do servidor |
| Data e hora | Do servidor |
| Autor | Usuário autenticado |
| Função atuante e base da competência | Inclui concessão ou designação usada, se houver |
| Origem institucional | Por exemplo "direcao" ou "coordenacao" (A6.2) |
| Operação e resultado | Permitido, negado, concluído, falhou |
| Objeto | Tipo e identificador |
| Versão | **Referência** à versão criada ou lida |
| Chave da operação | Idempotência |
| Finalidade | Quando exigida |

**Não entra:** conteúdo de C1, C2 ou C3, nem textos livres. A trilha aponta para a versão, que continua protegida pela própria categoria. Isso resolve o DV-02.

### 3.3 Proteção da trilha

- Inclusão apenas.
- Consulta só pela Direção (D-04), e a própria consulta também é registrada.
- Cópia externa periódica com as demais cópias.
- [Opção] Encadeamento por resumo criptográfico, para prova reforçada de integridade.
- Uso vedado a rankings e comparações (DI-10).

Isso resolve o DV-01: **todas** as 42 operações passam a ser auditadas pelo componente transversal, e não só a família `saveRecord`.

## 4. Versionamento

| Aspecto | Proposta |
| --- | --- |
| Versões anteriores | Preservadas (VP-1); nenhuma sobrescrita |
| Versão vigente | A última válida; o número da versão acompanha cada leitura |
| Correção | Nova versão com motivo (regra "correção como novo registro") |
| Autoria | Autor de cada versão preservado; editar o registro de outra pessoa continua proibido onde o protótipo proíbe |
| Períodos | Titularidade, substituição e vínculos por VP-3 |
| Retenção | Mecanismos de arquivamento e anonimização previstos (RQ-20); nada configurado antes da VJ-05 |

## 5. Concorrência e idempotência

| Item | Proposta |
| --- | --- |
| Versão esperada | Obrigatória em toda atualização. Preserva o padrão das 36 operações e passa a valer para todas |
| **Troca e substituição de professor (ESC-36)** | **Incluída**: a operação envia a versão esperada do conjunto de titularidades e substituições da Jornada. Conflito leva à S-09. Resolve o DV-03 |
| Conflito | E-VER, sem gravar; a tela mostra a versão atual e preserva o rascunho (S-09) |
| Idempotência | Chave da operação gerada pela tela a cada envio; o servidor guarda a chave por prazo definido e devolve o resultado anterior em repetição. Resolve o DV-08 |
| Duplicações (DV-04) | Um comando por regra (E2, seção 4) |

## 6. Testes de segurança previstos (sem escrever agora)

- Testes negativos por endereço, API, exportação e busca (RQ-29).
- Inferência de situações sensíveis (RQ-30).
- Impedimento prevalecendo sobre concessão.
- Concessão fora do período.
- Tentativa de alterar versão ou auditoria pela credencial da aplicação.
- Repetição da mesma chave de operação.
- Auditoria sem conteúdo restrito.
