# Portal Larmonia · Fase 1 · Alinhamento técnico para iniciar a F1.2

Para: desenvolvedor responsável pelo Portal Larmonia
De: Direção da Escola de Música Larmonia
Data: 23/11/2026

## 1. O que já está decidido (não precisa de nova análise)

- **Autenticação AU-1:** integrada ao Portal, com biblioteca madura e mantida, sem criptografia própria.
- **Segundo fator TOTP** obrigatório para contas com competências da Direção e da Coordenação.
- **Gestão de contas LF-01B:** sem tela nova na V1.0. A Direção registra o pedido e o responsável técnico executa um comando auditado. Nenhum prestador atribui competências institucionais por iniciativa própria.
- **Desenvolvimento:** PostgreSQL local em contêiner, ambiente isolado, somente dados fictícios, nenhuma conexão com o Emusys e nenhum serviço pago sem autorização.
- **Segredos:** fora do repositório.
- **Contrato:** a Fase 1 está abrangida pelo contrato existente.
- **Hospedagem definitiva:** será escolhida depois, em conjunto com você. Nada de produção nesta fase.

**O que é a F1.2:**
- converter o Next.js 16 atual para execução com servidor;
- criar uma camada de serviços;
- implementar persistência básica em PostgreSQL, com migrações versionadas, transações e identificadores internos estáveis;
- preparar a base de auditoria e de versionamento;
- manter as telas aprovadas sem mudança visual.

## 2. O que precisamos que você confirme

Para cada item, responda **"confirmo a sugestão"** ou indique a alternativa e o motivo.

| Item | Requisitos obrigatórios | Sugestão técnica |
| --- | --- | --- |
| A · Biblioteca de autenticação | Madura e mantida; sem criptografia própria; sessões protegidas e revogáveis; recuperação segura de acesso; TOTP; compatível com LF-01B e com Next.js 16 | Better Auth (com extensão de segundo fator) ou equivalente |
| B · Migração e acesso ao banco | Migrações versionadas; integridade referencial; transações; credenciais separadas (migração, aplicação, auditoria); proteção de versões e auditoria; PostgreSQL | Drizzle ou Prisma |
| C · Versão do PostgreSQL | Estável, suportada, compatível com A e B e com o que se pretende usar na hospedagem futura | A que você indicar, dentro desses critérios; a mais recente não é obrigatória |
| D · Ambiente local | Contêiner; banco isolado; segredos descartáveis; dados fictícios | Docker Compose |
| E · Repositório e versões | Ver regra institucional abaixo | Repositório privado em conta institucional da Larmonia; ramo principal protegido; mudanças por pedido de revisão; testes automáticos a cada envio |
| F · Integração entre ambientes | Rastreabilidade de commits, testes e versões | O ambiente de execução do Claude entrega ramos ao repositório institucional (ou por bundle git); você revisa e integra; cada marco tem testes registrados |

**Regra institucional para o item E:** o repositório e as contas administrativas ficam **sob titularidade e controle da Larmonia**. Você recebe os acessos técnicos necessários, mas a escola não pode depender de uma única pessoa para recuperar o código.

## 3. Quando a alteração volta para a Direção

Se alguma alternativa sua mudar segurança, arquitetura, custos, competências ou escopo, ela vai à Direção antes de ser executada. Escolhas de ferramenta e versão dentro dos requisitos acima não precisam de nova aprovação.

## 4. Resposta

| Item | Confirmo a sugestão | Alternativa e motivo |
| --- | --- | --- |
| A | | |
| B | | |
| C (versão) | | |
| D | | |
| E (onde fica o repositório; quem administra) | | |
| F | | |

Material de apoio, se quiser detalhes: `docs/fase1/F1.1_PROPOSTA_DECISOES_TECNICAS.md` e `docs/fase1/F1.1_REGISTRO_DECISOES.md`.
