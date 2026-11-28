# D-PD-20 · Etapa 2 · Mapa funcional das telas S-01 a S-10 (E7)

Data: 17/11/2026. **Nenhuma tela foi criada ou modificada.** O visual será autorizado e validado à parte, sem reproduzir automaticamente o visual antigo.

## 1. Correção do levantamento da Etapa 1

A Etapa 1 disse que as telas S não tinham referência Stitch. **Isso vale para S-02, S-03 e S-05 a S-10.** As rotas de S-01 e S-04 já exibem telas de acesso no padrão Stitch (A01 login, A02 primeiro acesso, A03 recuperar acesso), em `features/access/access.tsx`, chamadas por `screen-page.tsx` (linhas 129 e 130). Não encontrei registro de aprovação dessas telas nos documentos do repositório.

## 2. Mapa

| Tela | Estados funcionais | Requisitos ligados | Componentes existentes reutilizáveis | Dependência visual |
| --- | --- | --- | --- | --- |
| **S-01** Acesso ao Portal | Entrar; primeiro acesso (definir senha); erro de credencial genérico; bloqueio por tentativas; conta inativa; direcionamento pela função | RQ-02 a RQ-04; "o usuário não escolhe privilégios ao entrar" | `LoginScreen` (padrão Stitch A01/A02) | Confirmar aprovação das telas A01 e A02 |
| **S-02** Notificações | Lista de avisos; aberto e não aberto; abrir a ação; histórico | Autorização conferida de novo ao abrir; mensagem externa sem dado sensível; R5 sem notificação automática de situação sensível | `Section`, `Badge`, `PortalLink` | Pendente |
| **S-03** Sem acesso | Vínculo encerrado; escopo insuficiente; concessão vencida ou revogada; impedimento | Não revelar conteúdo protegido; não sugerir autoconcessão; RQ-08, RQ-09 | `Section`, `Links` | Pendente |
| **S-04** Recuperar acesso | Pedido; confirmação genérica; link vencido; nova senha | Não revelar se a conta existe; C3 | `RecoveryScreen` (padrão Stitch A03) | Confirmar aprovação da A03 |
| **S-05** Tudo em dia | Ausência real de tarefas | Não inventar alertas | `Empty`, `Section` | Pendente |
| **S-06** Carregamento | Carregando; carregado; erro | Não exibir dados de outra sessão | `PageLoading` | Pendente |
| **S-07** Erro recuperável | Falha; tentar de novo; voltar com rascunho | Sem detalhes técnicos; sucesso só após confirmação do servidor | Indicador de rascunho do `RecordForm` | Pendente |
| **S-08** Conexão interrompida | Envio aguardando conexão; retomada; nova tentativa controlada | Rascunho preservado; sem operação off-line completa; chave da operação contra envio duplicado | `useDraft`; indicador de rascunho | Pendente |
| **S-09** Conflito de versão | Versão atual × rascunho; reabrir a atual; reaplicar | Concorrência por versão esperada (E5); nunca descartar a alteração de outra pessoa | `ConfirmDialog`; mensagens de conflito já usadas no domínio | Pendente |
| **S-10** Confirmação e próximo passo | Salvo; Enviado para análise; Aprovado; Entregue; protocolo | Mensagens distintas por resultado real; autoria e data do servidor | `ConfirmDialog`; `notice` do provedor | Pendente |

## 3. Observações para a arquitetura

- S-07, S-08, S-09 e S-10 dependem de **respostas do servidor padronizadas** (sucesso, conflito, sem permissão, falha temporária). Isso deve constar do contrato dos serviços na Etapa 3.
- S-03 precisa de motivos **genéricos** vindos da política de acesso, sem expor o objeto protegido.
- S-02 depende das preferências por usuário (ESC-20, classe C).
- O ramo de S-01 e S-04 em `screens.tsx` (seletor de demonstração) parece não ser alcançado pelas rotas [Inferência]. Ele não deve servir de referência visual.

## 4. Dependências da aprovação visual

1. Confirmar se as telas de acesso A01 a A03 já incorporadas são a referência aprovada de S-01 e S-04.
2. Produzir e aprovar no Stitch as referências de S-02, S-03 e S-05 a S-10, antes da implementação correspondente.
