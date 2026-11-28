# D-PD-20 · Etapa 1 · Requisitos não funcionais obrigatórios (item 4)

Data: 17/11/2026. **Consolidação; nenhum requisito novo foi criado.** Cada linha remete à fonte aprovada. Os identificadores RQ-01 a RQ-35 são os da D-PD-16 (`DPD16_REQUISITOS_PARA_ARQUITETURA.md`) e não foram renumerados. Requisitos de outras fontes recebem a marca **RA** (requisito de arquitetura), só para referência neste estudo.

**Momento:** D = antes de desenvolver · H = antes de homologar · P = antes de produzir.

## 1. Identidade e autorização

| Id | Requisito | Momento | Fonte |
| --- | --- | --- | --- |
| RQ-02 a RQ-04 | Autenticação individual; várias funções por pessoa; identidade só pela sessão; ciclo de vida do acesso registrado | D | D-PD-16; Governança, seção 16 |
| RA-01 | Autenticação **independente do Emusys** (os usuários do Emusys só têm identificador e nome) | D | `DPD20_PREPARACAO_ARQUITETURA.md` |
| RQ-05, RQ-06 | Autorização no servidor por função, operação e objeto; competência transversal da Direção; exclusões fixas | D | Requisitos de backend v1.1, seção 3 |
| RQ-07 | Professor só nas Jornadas em que é titular ou substituto, no período e escopo | D | Idem; depende da D-PD-18 |
| RQ-08, RQ-09 | Categorias DI-08 aplicadas também em busca, exportação e API; bloqueio de acesso por identificador indevido | D | DI-08 |
| RQ-10 | Concessões com escopo, operações e vigência, nos seis estados aprovados; segregação (D14-1 a D14-3) | D | D-PD-14 |
| RA-02 | Impedimentos por conflito de interesse aplicados ao acesso e à decisão (PS-06) | D | PS-06; D14-2/3 |
| RA-03 | Designação formal versionada, congelada por situação aberta (PS-06 C2) | D | PS-06; atos pendentes |
| RQ-25 | Acesso administrativo restrito, registrado e separado das funções institucionais | D | DP16-14 |

## 2. Integridade, autoria e auditoria

| Id | Requisito | Momento | Fonte |
| --- | --- | --- | --- |
| RQ-11 a RQ-14 | Trilha imutável (usuário, função, competência, ação, objeto, data do servidor); leitura registrada de C1, C3 e D; consulta só pela Direção; uso vedado a rankings | D | DI-10 |
| RQ-13 | Registro pedagógico distinto do evento técnico; correção como novo registro | D | Requisitos de backend, seção 5 |
| RQ-15 | Versões e histórico no servidor; controle de concorrência e conflito de versão (tela S-09) | D | Plano Diretor |
| RQ-16 | Datas e horas do servidor | D | PCD-16 |
| RQ-18 | Identificadores estáveis do servidor; pessoas nunca conciliadas pelo nome | D | DI-09 |
| RA-04 | Histórico de titularidade só no Portal; o vínculo atual do Emusys nunca apaga períodos anteriores | D | PDV-02 (direcionamento condicionado) |
| RA-05 | Configurações indispensáveis (data de referência operacional, fuso) no servidor, versionadas e auditadas | D | PDV-06 (pendente); `PORTAL_V1_FORMACAO_CONFIGURACOES.md` |

## 3. Proteção de dados e situações sensíveis

| Id | Requisito | Momento | Fonte |
| --- | --- | --- | --- |
| RQ-17 | Minimização; nenhum campo de diagnóstico clínico | D | D-PD-16 |
| RA-06 | Descarte, na entrada, de dados excedentes da API (CPF, endereço, anamnese, financeiros), sem gravá-los em banco, logs, cache, filas, backups ou monitoramento | D | D-PD-22; VJ-19 |
| RQ-19 | Proteção em trânsito e em repouso, inclusive nas cópias | H | Fase 0 |
| RQ-20 | Arquivamento, anonimização e eliminação por categoria, sem violar "nada se apaga" | D | VJ-05 |
| RQ-21 | Proteção reforçada para crianças e adolescentes e para C1 do Singular | D | VJ-02, VJ-03 |
| RA-07 | Situações sensíveis S1 a S5 em C2; comunicação neutra; nenhuma marca ao professor da Jornada; Coordenação impedida sem acesso | D | D-PD-12, D-PD-13, S4 |
| RA-08 | **R5:** registro posterior permitido; original sempre em C2; reclassificação sem rebaixamento; nenhuma notificação automática; o Portal não é o canal de acionamento imediato | D | Rodada 8 |
| RA-09 | Frequência administrativa (Emusys, secretaria) separada da participação pedagógica (Portal), sem correção automática entre elas | D | PDV-10 |
| RQ-30 | Testes negativos de inferência de situações sensíveis | H | D-PD-12 |

## 4. Integração

| Id | Requisito | Momento | Fonte |
| --- | --- | --- | --- |
| RQ-27 | Só dados necessários; nenhum restrito do Portal enviado; credenciais protegidas | D | D-PD-22 |
| RA-10 | Módulo isolado no servidor; token nunca no navegador; **somente leitura** na primeira versão | D | D-PD-22 |
| RA-11 | Indisponibilidade do Emusys não paralisa os registros pedagógicos | D | Autorização da Rodada 9; requisitos de integração |
| RA-12 | Divergências tratadas como inconsistência a conciliar (C-10), sem sobrescrever registros do Portal | D | Regra existente |
| RA-13 | Respeito ao limite publicado de 60 requisições por minuto | D | Documentação pública (validação pendente) |

## 5. Operação e continuidade

| Id | Requisito | Momento | Fonte |
| --- | --- | --- | --- |
| RQ-22 | Backup protegido; restauração testada; **objetivos de recuperação a aprovar** (RPO e RTO serão propostos na Etapa 4) | H | D-PD-21 (Rodada 8) |
| RQ-23 | Monitoramento de disponibilidade, erros e segurança | H | Plano Diretor |
| RQ-24 | Procedimento de incidentes definido e simulado | H | VJ-09 |
| RA-14 | Ambientes de desenvolvimento, testes, homologação e produção separados; nenhum dado real fora de produção | D | Plano Diretor; RQ-34 |
| RA-15 | Guarda segura de segredos (token do Emusys) | D | D-PD-22 |
| RA-16 | Contas, credenciais e documentação sob titularidade da escola; nenhuma dependência exclusiva de um profissional | D | D-PD-21 (modelo combinado) |
| RA-17 | Custos dentro das referências preliminares (R$ 500 infraestrutura; R$ 1.000 manutenção), **sem reduzir requisitos essenciais de segurança** | Estudo | D-PD-21 |

## 6. Fornecedores, testes e produção

| Id | Requisito | Momento | Fonte |
| --- | --- | --- | --- |
| RQ-26 | Avaliação de fornecedores (segurança, papel no tratamento, localização, portabilidade) | D | VJ-07, VJ-14 |
| RQ-28 | Exportação só conforme política aprovada | H | D-PD-15 |
| RQ-29 | Testes negativos por endereço, API, exportação e busca | H | Requisitos de backend |
| RQ-31 a RQ-35 | Avaliação de segurança independente; tratamento autorizado com validação jurídica; P0 = P1 = P2 = 0; nenhum dado real antes da produção; informação aos titulares | P | D-PD-16 |

## 7. Interface

| Id | Requisito | Fonte |
| --- | --- | --- |
| RA-18 | A arquitetura permite implementar as telas Stitch aprovadas, sem restaurar o visual antigo | Autorização da Rodada 9, seção 2 |
| RA-19 | Comportamentos pedagógicos conforme a MIL e os documentos institucionais | Idem |
