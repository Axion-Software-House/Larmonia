# Portal Larmonia · Banco de dados · Impacto das D-PD-12, D-PD-18 e D-PD-22

Data: 16/11/2026. Autorização de continuidade, seção 13.

**O modelo preliminar de 38 entidades (adendo 1) está preservado sem alteração.** Este documento registra impactos e dependências, sem escolher SGBD, gerar schema ou SQL nem modificar o modelo.

## 1. Impacto por entidade

| Entidade | Decisão | Impacto | Situação para o BD-02 |
| --- | --- | --- | --- |
| EN-01 Pessoa | D-PD-18, D-PD-22 | Identificador externo do Emusys como atributo de vínculo; não confirmado (LQ-02) | Modelável, com vínculo externo opcional |
| EN-02 Jornada | D-PD-18 | Ancorada na matrícula do Emusys; registros no Portal | Modelável; vínculo com matrícula a confirmar (LQ-03) |
| EN-03 Matrícula | D-PD-22 | Disponibilidade não confirmada | Aguardar LQ-03 |
| EN-04 Responsável (referência) | DO-04, DO-05, PDV-03 | C3 recomendada; consulta sob demanda preferida | Aguardar LQ-07 e PDV-03 |
| EN-05 Profissional | D-PD-18 | Cadastro docente do Emusys | Aguardar LQ-02 e LQ-04 |
| EN-08 Titularidade | D-PD-18 (PDV-02) | Em qualquer alternativa: Jornada, professor, início, fim, origem, autor | **Estrutura mínima modelável**; a origem depende da PDV-02 |
| EN-09 Substituição | D-PD-18 | Fonte institucional (Portal) | Modelável |
| EN-10 Ocorrência de aula | D-PD-22 | Agenda do Emusys não confirmada | Aguardar LQ-08 |
| EN-17, EN-18, EN-20 | D-PD-12 | Vínculo com a situação sensível (encaminhamento, decisão) | Modeláveis; acrescentar vínculo quando EN-35 for aprovada |
| EN-32 Evento de auditoria | D-PD-12, D-PD-18 | Eventos novos: atos de S1 a S5; mudanças de titularidade; leituras de C3 (responsáveis); chamadas de integração | Modelável |
| EN-33 Registro de leitura | DO-04, PDV-03 | Inclui leitura de contatos de responsáveis, se C3 | Modelável após PDV-03 |
| EN-34 Vínculo de integração | D-PD-22 | Token só no servidor; registro de chamadas; tratamento do limite de 60 por minuto | Aguardar LQ-09 a LQ-11 |
| EN-35 Situação sensível | D-PD-12 | Estados propostos; critério; papéis; categoria C2 proposta | Aguardar deliberação de PS-01 a PS-08 |
| EN-37 Configuração institucional | PDV-06 | Configurações indispensáveis no servidor, versionadas e auditadas, sem a interface | Modelável |

## 2. Impacto por tema

| Tema | O que muda | Origem |
| --- | --- | --- |
| Identificadores | Separar o identificador do Portal do identificador externo; nunca usar o nome | DI-09; D-PD-18 |
| Relacionamentos | Situação sensível vinculável a pedido, Jornada, decisão e encaminhamento (PS-08) | D-PD-12 |
| Titularidade | Por período, com origem registrada | D-PD-18 |
| Histórico | Atos de S1 a S5 e mudanças de titularidade preservados | DI-10 |
| Permissões | C2 para S1 a S5; C3 para contatos dos responsáveis (proposta); acesso por titularidade vigente | DI-08; DO-04 |
| Auditoria | Novos tipos de evento (seção 1) | DI-10 |
| Integrações | Cópia mínima e consulta sob demanda, conforme a API | D-PD-22 |

## 3. Matriz de dependências para a D-PD-20

| Dependência | Bloqueia | Pode-se começar a arquitetura sem ela? |
| --- | --- | --- |
| Respostas do fornecedor (LQ-01 a LQ-15) | Forma de integração; EN-01, EN-03, EN-04, EN-10, EN-34 | **Sim, parcialmente**: a arquitetura pode prever a integração como módulo isolado com contingência |
| PDV-02 (titularidade) | Origem da EN-08; regra de conciliação | Sim, para a estrutura; não para a integração |
| PS-01 a PS-08 (S1 a S5) | EN-35 | Sim: os requisitos de restrição (C2, trilha, inferência) já são conhecidos |
| PDV-03 (C3) | EN-04, EN-33 | Sim |
| D-PD-04, 08, 09, 14, 19 | EN-21, EN-25, EN-26, EN-22, EN-23, EN-07 | Sim para a arquitetura; não para o BD-02 final |
| D-PD-15 (exportações) | Eventos de exportação | Sim |
| Lote jurídico VJ-01 a VJ-05, VJ-12, VJ-17, VJ-18 | Retenção, categorias e finalidades | Sim, se a arquitetura permitir aplicar retenção por categoria (RQ-20) |
| D-PD-21 (teto financeiro) | Escolha de serviços | Não para escolher fornecedores |

**Conclusão:** a arquitetura da V1.0 pode começar a ser **planejada** com as dependências atuais, desde que a integração com o Emusys seja tratada como módulo isolado, com contingência. **A D-PD-20 não foi iniciada.**
