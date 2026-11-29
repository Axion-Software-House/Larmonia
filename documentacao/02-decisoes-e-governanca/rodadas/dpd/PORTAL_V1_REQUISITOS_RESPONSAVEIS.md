# Portal Larmonia · V1.0 · Requisitos dos dados dos responsáveis legais

Data: 16/11/2026. Autorização de continuidade, seção 10.

## 1. Decisões preservadas (DO-04, DO-05)

- Cadastro completo dos responsáveis: no Emusys.
- Coordenação e Direção consultam **nome** e **telefone** do responsável legal no Portal.
- Professor **não** acessa esses dados pela funcionalidade prevista.
- **E-mail:** só no mecanismo autorizado de envio de relatórios, sem exposição desnecessária.

## 2. Conferência da proposta C3 com a Governança v1.1

| Categoria | Definição oficial (DI-08 e Matriz de visibilidade) | Professor | Coordenação | Direção | Compatível com DO-04? |
| --- | --- | --- | --- | --- | --- |
| B · Operacional e pedagógica | Pedidos, orientações, registros, relatórios, campos compartilhados do Singular | Suas Jornadas | Conforme competência | Livre | **Não**: daria acesso ao professor titular |
| C1 · Interna da Coordenação | Entradas internas da C-03; campos restritos do Singular | Sem acesso | Acesso | Livre, com registro de leitura | Em parte: a C1 é **interna da Coordenação** e se refere a registros pedagógicos, não a dados cadastrais de terceiros |
| C3 · Dados pessoais de acesso controlado | "Contato de recuperação de acesso (S-04); dados de família além do necessário" | Conforme vínculo | Conforme competência | **Mediante finalidade declarada** | **Sim**, se "conforme vínculo" significar sem acesso nesta funcionalidade |

**Significado normativo da C3:** é a categoria de **dados pessoais cujo acesso é controlado**. A Governança registra que ela "é classificação institucional de acesso e não substitui as definições jurídicas da LGPD". Os exemplos oficiais incluem dados de família.

**Conclusão da conferência:** **C3 é a categoria compatível.** As consequências normativas devem ser aceitas expressamente:

1. **Direção:** consulta **mediante finalidade declarada** (DI-08). A finalidade declarada **não é** pedido de autorização à Coordenação.
2. **Leitura registrada:** os Requisitos de backend preveem registro das leituras de C3.
3. **Professor:** "conforme vínculo" passa a significar, para esta funcionalidade, **sem acesso** (DO-04), sem alterar a regra geral.
4. **Coordenação:** "conforme competência", isto é, consulta para comunicação institucional.

**A categoria não foi aprovada.** A decisão é a PDV-03, e a finalidade e as condições vão ao advogado (VJ-17, VJ-18).

## 3. Requisitos

| Id | Requisito | Fonte |
| --- | --- | --- |
| RR-01 | Nome e telefone exibidos só a Coordenação e Direção, aplicado no servidor | DO-04 |
| RR-02 | Nenhum dado do responsável em telas, buscas, exportações ou respostas de API do perfil Professor | DO-04 |
| RR-03 | Consulta da Direção com finalidade declarada; leitura registrada | DI-08 (C3) |
| RR-04 | Consulta sob demanda ao Emusys preferida a cópia permanente, se a API permitir | DO-05; minimização |
| RR-05 | E-mail usado só pelo mecanismo de envio, sem exibição; não armazenado além do necessário ao envio | DO-05 |
| RR-06 | Envio de relatórios respeita MIL-11 (aluno adulto como destinatário prioritário; familiares conforme contexto e autorização registrada) | MIL-11; RB-MIL-5 |
| RR-07 | Divergência de dado do responsável é corrigida no Emusys | DO-03 |
| RR-08 | Testes negativos: professor não obtém dados do responsável por nenhuma via | H4-03 |

## 4. Dependências

| Dependência | Situação |
| --- | --- |
| Leitura de responsáveis pela API | Não confirmada (LQ-07) |
| Categoria DI-08 | PDV-03 |
| Finalidade e condições jurídicas | VJ-17, VJ-18 |
| Tela | A definir na Frente A (provável C-05) |
| Envio de relatórios | Definição posterior (DP16-12) |
