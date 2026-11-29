# Matriz de visibilidade das informações · v1.1

Data: 11/11/2026. Categorias e acesso da Direção conforme **DI-08 (APROVADO PELA DIREÇÃO)**. Os acessos de Professor e Coordenação seguem a matriz sintética aprovada ("conforme vínculo" e "conforme competência") e as regras existentes no protótipo. **No protótipo, toda restrição é só de interface.** A aplicação real é DEPENDENTE DE BACKEND.

| Categoria | Exemplos no Portal | Professor | Coordenação | Direção (aprovado) | Estado no protótipo `e099e59` |
| --- | --- | --- | --- | --- | --- |
| A · Visão institucional | Sínteses da D-01, ciclos, transições, Recital | O que lhe diz respeito (mural, agenda, tarefas) | Conforme competência | Livre | D-01 só com contagens e sínteses |
| B · Operacional e pedagógica | Pedidos e orientações, registros de aula, mapas, relatórios, Momento Atual, campos compartilhados do Singular | Suas Jornadas (titular) e, como substituto, o período e o escopo | Conforme competência | Livre, incluindo atuação | Professor vê só as Jornadas do titular na carteira; abertura por URL ainda possível (AUD-07) |
| C1 · Interna da Coordenação | Justificativa da C-03; barreira, nota, decisão conjunta e comunicação à família no Singular | Sem acesso | Acesso | Livre, com registro técnico de leitura | Só na C-03 e na C-11 (varredura de 69 rotas); sem registro de leitura |
| C2 · Institucional restrita da Direção | Fundamentação da D-02; justificativa da D-03 | Sem acesso | Sem acesso (recebe o encaminhamento e a decisão compartilhável, DI-02) | Exclusivo | Só na D-02, D-03 e no detalhe da D-04 |
| C3 · Dados pessoais de acesso controlado | Contato de recuperação de acesso (S-04); dados de família além do necessário | Conforme vínculo | Conforme competência | Mediante finalidade declarada | D-04 mostra só metadados da S-04; sem finalidade declarada |
| D · Reflexões e devolutivas individuais da Formação MIL | Reflexões, devolutivas, evidências | A própria pessoa | Conforme competência (ministrante da oferta) | Livre nas ofertas ministradas; finalidade declarada nas demais; gestão geral acessível | Telas F demonstrativas sem controle; D-04 só metadados |
| E · Planejamento privado do professor | P-19 | Próprio professor | Sem acesso | Sem acesso | D-04 mostra só o evento, sem conteúdo; substituto não recebe o planejamento |

## Visibilidade ao professor de situações institucionais (DI-05)

| Situação | O professor vê | Não vê automaticamente |
| --- | --- | --- |
| Pedido encaminhado à Direção | "Em acompanhamento institucional" | Fundamentações, critérios restritos, justificativas, discussões |
| Situação especialmente restrita | Comunicação neutra de acompanhamento | A própria indicação de encaminhamento |
| Orientação da Direção | "Orientação da Direção", com autoria e data | Fundamentação |

Estado no protótipo: **ausente**. O professor não vê nenhuma marca de encaminhamento, porque o encaminhamento não existe.

## Observações

- A finalidade declarada não é solicitação de autorização à Coordenação.
- A categoria C3 é classificação institucional e não substitui as definições jurídicas da LGPD.
- Os registros de leitura servem à integridade institucional, nunca a rankings ou comparações (DI-10).
