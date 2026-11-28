# D-PD-20 · Etapa 4 · Autenticação, segurança e gestão de contas (E3)

Data: 17/11/2026. **A Direção ainda não escolheu entre AU-1 e AU-2.** O segundo fator para a Direção é recomendação da Lari e proposta técnica, **sujeito à aprovação**. A LF-01B é recomendação da Lari, **não decisão**. Valor-hora de referência: R$ 110 a 170.

## 1. AU-1 × AU-2

| Aspecto | AU-1 · Própria | AU-2a · Autenticação do banco gerenciado | AU-2b · Provedor de identidade dedicado |
| --- | --- | --- | --- |
| Desenvolvimento | 64 a 104 h (R$ 7.040 a 17.680): contas, sessões no servidor, recuperação, revogação, segundo fator por aplicativo, histórico, e-mail transacional | 32 a 52 h (R$ 3.520 a 8.840) | 32 a 52 h (R$ 3.520 a 8.840) |
| Credenciais | Protegidas pela aplicação, com biblioteca madura e sem criptografia própria | Pelo fornecedor do banco | Pelo provedor |
| Segundo fator | Por aplicativo autenticador, sem custo de licença | Disponibilidade e custo **a confirmar** na documentação do fornecedor | Referências: Clerk Pro inclui segundo fator; o plano gratuito não ([Clerk](https://clerk.com/articles/clerk-pricing-explained), preços conferidos em junho de 2026). Auth0: sem segundo fator no gratuito ([SSOJet](https://ssojet.com/blog/auth0-free-tier-limits), conferido em 11/11/2026) |
| Recorrente | E-mail transacional: plano gratuito de referência com 3.000 e-mails/mês e 100/dia ([Resend](https://resend.com/pricing)), suficiente para dezenas de usuários; plano pago US$ 20/mês (≈ R$ 116). Manutenção: +1 h/mês | Incluída no plano do banco (referência: Supabase Pro) | Clerk Pro US$ 25/mês (≈ R$ 145); Auth0 Essentials a partir de US$ 35/mês para 500 usuários (≈ R$ 203) |
| Revogação | Imediata (sessões no servidor) | Pelo fornecedor | Pelo provedor |
| Portabilidade | Alta | Baixa: acopla identidade ao fornecedor do banco | Média: migrar senhas entre provedores é difícil |
| Dependência | Baixa | Alta | Moderada |
| Condição jurídica | E-mail transacional: VJ-07 e VJ-14 | VJ-07, VJ-14 | VJ-07, VJ-14 |
| Custos futuros | Estáveis | Acompanham o plano do banco | Reajustes do provedor; cobrança por usuário |

**Leitura [Inferência]:** a diferença inicial é de 32 a 52 h (R$ 3.520 a 8.840). AU-1 custa até ≈ R$ 116 por mês, e na prática R$ 0 no porte da escola. AU-2b custa de R$ 145 a 203 por mês.

**Em 3 anos:**

- AU-1: R$ 7 mil a 18 mil com e-mail gratuito, ou até R$ 22 mil com e-mail pago, mais manutenção;
- AU-2b: R$ 8,7 mil a 16 mil, com dependência maior.

**AU-1 continua como referência preferencial.** O AU-2a é a opção mais barata se a Direção aceitar o acoplamento ao fornecedor do banco.

## 2. Gestão de contas (LF-01)

| Aspecto | LF-01A · Na D-03 | LF-01B · Procedimento administrativo seguro |
| --- | --- | --- |
| Esforço | 48 a 76 h (R$ 5.280 a 12.920), com tela Stitch nova | 16 a 28 h (R$ 1.760 a 4.760) |
| Funcionamento | A Direção cria, ativa, bloqueia e encerra contas pela tela | A Direção registra o pedido; o responsável técnico executa um comando administrativo auditado; o sistema envia a ativação à pessoa |
| Segurança | Função administrativa exposta na interface; exige testes negativos adicionais | Superfície menor; segregação entre quem pede (Direção) e quem executa (técnico) |
| Operação cotidiana | Imediata, sem depender de técnico | Depende do técnico; volume baixo (contratações e saídas) |
| Responsabilidade institucional | Direção executa e registra | Direção decide; técnico executa; trilha comprova |
| Impacto na D-03 | Nova seção na tela; amplia escopo e testes | Nenhum |
| Necessidade futura | Atendida | Pode evoluir para LF-01A depois da V1.0 sem retrabalho do serviço, que é o mesmo |

**Recomendação da Lari: LF-01B. Pendente de ratificação da Direção.** Os totais do E1 e do E6 usam LF-01B como hipótese, exceto o cenário robusto, que usa LF-01A.

## 3. Segurança: custos embutidos

A proteção de C1, C2 e C3 já está no desenvolvimento (E1):

- política de acesso (C01.5): 88 a 140 h;
- auditoria sem conteúdo restrito (C01.6): 32 a 52 h;
- situações sensíveis e R5 (C04.1): 64 a 104 h;
- testes negativos (C00.2): 24 a 40 h.

Não há custo recorrente específico de segurança além da manutenção e do monitoramento. A **avaliação de segurança independente (RQ-31)** é exigida antes da produção e **não está nos totais**: R$ 5.000 a 15.000 [Estimativa], a cotar.
