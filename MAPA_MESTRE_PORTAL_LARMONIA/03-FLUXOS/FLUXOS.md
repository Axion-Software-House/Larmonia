# MMA-01 · E3 · Fluxos entre perfis

Data: 23/11/2026. Base: `Portal_Larmonia_Pacote_Mestre_AXION_FINAL_CANDIDATO_2026-11` (ramo `fase1-fundacoes`, commit `29ae7e3`). Instrumento de leitura: não altera o Portal, não cria regra e não declara a V1.0 operacional. Em divergência, vale o documento citado.

12 fluxos e 90 passos. Raias: Professor, Coordenação, Direção, Serviços do Portal, Emusys. Só passos documentados; cada passo cita a fonte. As setas seguem a ordem dos passos e não representam automação. Diagramas: `FX-nn.svg` (abre no navegador) e `FX-nn.mmd` (fonte Mermaid).

## FX-01 · Jornada Musical

Da matrícula vigente no Emusys à Jornada acompanhada por professor, Coordenação e Direção.

| # | Raia | Tela | Ação | Fundamento |
| --- | --- | --- | --- | --- |
| 1 | Emusys | Sem tela | Matrícula vigente, disciplina e modalidade lidas pelo conector (somente leitura) | INT-01; EMUSYS-A §2 |
| 2 | Serviços do Portal | Sem tela | Núcleo e etapa da Jornada pelo mapeamento institucional disciplina → núcleo e etapa (nunca por idade ou nome) | EMUSYS-A §2; E7A v1.6 (EN-02); PDV-06 |
| 3 | Serviços do Portal | Sem tela | Titularidade oficial do Portal: carga inicial conferida ou C-14 | EMUSYS-A §3; E7A v1.6 (EN-08) |
| 4 | Professor | P-02 | Encontra os vínculos sob sua responsabilidade | CAT P-02; TR01 |
| 5 | Professor | P-03 | Abre a Jornada do aluno e registra a leitura de orientação | TR01; ESC-13 |
| 6 | Coordenação | C-05 | Consulta a Jornada e publica orientação geral (vista Jornada completa) | ESC-37; VT-14 |
| 7 | Professor | P-13 | Linha do tempo reúne os eventos da Jornada | ESC-60; TR01 |
| 8 | Direção | D-01 | Visão institucional de todos os núcleos | CAT D-01; E5 v1.6 (A) |

Diagrama: `FX-01.svg`.

## FX-02 · Registro pedagógico da aula

Planejamento privado, registro da aula, Momento Atual e linha do tempo.

| # | Raia | Tela | Ação | Fundamento |
| --- | --- | --- | --- | --- |
| 1 | Emusys | Sem tela | Ocorrência de aula na agenda; o professor da aula não define titularidade | EMUSYS-A §2 (EN-10) |
| 2 | Professor | P-18 | Abre a aula pela Agenda (ou pela P-01) | TR01 |
| 3 | Professor | P-19 | Planejamento privado, opcional, visível só ao autor | ESC-09; E5 v1.6 (E) |
| 4 | Professor | P-04 | Registra a aula com participação por aluno (titular) | ESC-01 |
| 5 | Professor | P-10 | Substituto registra a aula do período, sem transferir titularidade | ESC-02; EN-09 |
| 6 | Professor | P-05 | Nova versão do Momento Atual | ESC-03 |
| 7 | Serviços do Portal | P-13 | Evento de atividade acrescentado à linha do tempo | ESC-60 |
| 8 | Coordenação | C-05 | Leitura da informação pedagógica da Jornada nos seus núcleos | E5 v1.6 (B) |

Diagrama: `FX-02.svg`.

## FX-03 · Pedido de apoio

Pedido do professor, fila compartilhada do núcleo e condução pela Coordenação.

> Fluxo S4 com menção a diretora: ativação só depois da validação jurídica (E8 v1.6, C-01).

| # | Raia | Tela | Ação | Fundamento |
| --- | --- | --- | --- | --- |
| 1 | Professor | P-06 | Cria o pedido de apoio | ESC-10 |
| 2 | Coordenação | C-02 | Fila compartilhada do núcleo; coordenador com o núcleo assume | CT-06; ESC-64 (proposta); D3 |
| 3 | Coordenação | C-03 | Conduz: orientar, solicitar complemento, manter, encerrar, cancelar, reabrir | ESC-23; ESC-24 |
| 4 | Coordenação | C-03 | Transfere ou devolve à fila (responsável atual, com justificativa) | CT-07; ESC-65 (proposta) |
| 5 | Direção | D-02 | Reatribui a demanda quando necessário | CT-07; ESC-66 (proposta) |
| 6 | Professor | P-12 | Recebe a orientação e responde pelo fluxo da P-06 | TR01; ESC-11; ESC-12 |
| 7 | Serviços do Portal | Sem tela | Perda de atribuição devolve as demandas à fila na mesma transação | CT-18; P-R4 |
| 8 | Direção | D-01 | Identifica demandas pendentes de atribuição institucional | E5 v1.6 (P-R4); E3 v1.3 (D-01) |

Diagrama: `FX-03.svg`.

## FX-04 · Nivelamento e MISA

Ciclo de nivelamento, revisão pelo professor, validação pela Coordenação e marco consolidado.

> MISA: uso definitivo depois da homologação formal da Coordenação (E8 v1.6, B-02).

| # | Raia | Tela | Ação | Fundamento |
| --- | --- | --- | --- | --- |
| 1 | Coordenação | C-06 | Abre o ciclo e cria tarefas por Jornada elegível | ESC-26 |
| 2 | Professor | P-08 | Revisa o mapa de nivelamento por critério | ESC-07 |
| 3 | Coordenação | C-08 | Valida ou devolve a leitura (com dimensão) e orienta | ESC-28; ESC-25 |
| 4 | Coordenação | C-08 | Valida ou devolve exceção "Não aplicável" | ESC-29 |
| 5 | Serviços do Portal | P-13 | Marco consolidado gerado pela validação formal (um por validação) | CT-12; CF-23; VT-13 |
| 6 | Professor | P-16 | Jornadas IM1 a IM3: observação MISA (único local de criação) | CT-13; ESC-08 |
| 7 | Coordenação | C-08 | Consulta a leitura MISA da P-16 | CAT C-08; CT-13 |
| 8 | Coordenação | C-06 | Atualiza prazo, encerra ou reabre o ciclo | ESC-27 |

Diagrama: `FX-04.svg`.

## FX-05 · Relatório semestral

Elaboração, revisão por bloco, aprovação, entrega e retificação.

| # | Raia | Tela | Ação | Fundamento |
| --- | --- | --- | --- | --- |
| 1 | Coordenação | C-06 | Ciclo de relatórios | CAT C-06; ESC-26 |
| 2 | Professor | P-09 | Salva ou reenvia a versão do relatório | ESC-04 |
| 3 | Coordenação | C-07 | Aprova a versão ou solicita ajuste por bloco | ESC-05; ESC-58 |
| 4 | Coordenação | C-07 | Registra a entrega à família (falha registrada como falha) | ESC-06 |
| 5 | Professor | P-09 | Solicita retificação de relatório aprovado, com justificativa | CT-19; ESC-77 (proposta) |
| 6 | Coordenação | C-07 | Decide a solicitação e revisa a nova versão | CT-19; ESC-78 (proposta); VT-20 |

Diagrama: `FX-05.svg`.

## FX-06 · Núcleo Singular

Acompanhamento transversal em três níveis; troca efetiva no Nível 3.

> Nível 3: uso definitivo depois da homologação formal da Coordenação (E8 v1.6, B-01). Reabertura da discussão: fora da V1.0.

| # | Raia | Tela | Ação | Fundamento |
| --- | --- | --- | --- | --- |
| 1 | Coordenação | C-11 | Abre e mantém o acompanhamento Singular e registra o nível de suporte | ESC-35; E7A v1.6 (EN-21) |
| 2 | Coordenação | C-11 | Nível 1: a Coordenação organiza; o aluno segue com o professor regular | DMv5 §4; E1 v1.6 |
| 3 | Coordenação | C-11 | Nível 2: Conselho abre a discussão e disponibiliza o recorte | CT-20; ESC-79 (proposta); GOV-04 |
| 4 | Coordenação | C-11 | Participantes registram contribuições no recorte | CT-20; ESC-80 (proposta) |
| 5 | Coordenação | C-11 | Coordenador responsável registra síntese e encaminhamentos e encerra | CT-20; ESC-81 (proposta); A-02 |
| 6 | Direção | C-11 | Acompanha o Conselho (leitura) | E5 v1.6 |
| 7 | Coordenação | C-14 | Nível 3: troca efetiva do professor formalizada pela Coordenação | CT-10; ESC-36 |
| 8 | Professor | P-04 | Novo titular registra com natureza "Atendimento Singular" e nível de suporte | CT-09; VT-15 |
| 9 | Coordenação | C-11 | Continua acompanhando o caso depois da troca | CT-10; VT-11 |

Diagrama: `FX-06.svg`.

## FX-07 · Experiências musicais (indicações)

Indicação pelo professor e decisão com justificativa interna separada da devolutiva.

| # | Raia | Tela | Ação | Fundamento |
| --- | --- | --- | --- | --- |
| 1 | Professor | P-07 | Indica o aluno para uma experiência musical ou para o Recital | ESC-14 |
| 2 | Coordenação | C-09 | Decide: aprovar, aguardar vaga, não indicar agora, confirmar, cancelar | ESC-30; CT-01 |
| 3 | Coordenação | C-09 | Justificativa interna (C1) e devolutiva em campos distintos | CT-01; D1 |
| 4 | Professor | P-07 | Vê só a devolutiva | CT-01 |
| 5 | Direção | C-09 | Lê e escreve justificativa e devolutiva | E5 v1.6 (D1) |

Diagrama: `FX-07.svg`.

## FX-08 · Recital Larmonia

Edição, apresentações, realização, exportação, encerramento e retificação.

| # | Raia | Tela | Ação | Fundamento |
| --- | --- | --- | --- | --- |
| 1 | Coordenação | C-12 | Cria a edição do Recital | CT-11; ESC-70 (proposta); D5 |
| 2 | Professor | P-07 | Indica e registra apresentação (repertório) | ESC-14; ESC-16 |
| 3 | Coordenação | C-12 | Decide a indicação e organiza apresentações | ESC-30; ESC-16; CT-01 |
| 4 | Coordenação | C-12 | Registra a realização da apresentação | ESC-17 |
| 5 | Coordenação | C-12 | Exporta listas do Recital | ESC-62; D-PD-15 |
| 6 | Coordenação | C-12 | Encerra a edição | CT-11; ESC-71 (proposta) |
| 7 | Coordenação | C-12 | Retifica edição encerrada, com justificativa, sem reabrir | CT-11; ESC-72 (proposta); P-R1 |
| 8 | Direção | C-12 | Visão institucional da edição (leitura) | E5 v1.6 (D5) |

Diagrama: `FX-08.svg`.

## FX-09 · Encontros e Sessões Musicais

Proposta entre núcleos, confirmação por núcleo, disponibilidade e confirmação dos professores.

| # | Raia | Tela | Ação | Fundamento |
| --- | --- | --- | --- | --- |
| 1 | Coordenação | C-13 | Propõe oferta para um, vários ou todos os núcleos | CT-02; ESC-31; D6 |
| 2 | Coordenação | C-13 | Coordenadores dos núcleos convidados confirmam ou recusam | CT-16; ESC-75 (proposta); P-R2 |
| 3 | Coordenação | C-13 | Publica para os núcleos confirmados | CT-02 |
| 4 | Professor | P-07 | Informa e altera a disponibilidade por data | CT-03; ESC-15 |
| 5 | Coordenação | C-13 | Acompanha as respostas dos professores | CT-04 |
| 6 | Coordenação | C-13 | Confirma a participação; retorno ao professor na P-07 | CT-05; ESC-63 (proposta) |
| 7 | Professor | P-07 | Depois da confirmação, só sinaliza mudança | CT-17; P-R3 |
| 8 | Coordenação | C-13 | Decide sobre a sinalização | CT-17; ESC-76 (proposta) |
| 9 | Coordenação | C-13 | Registra presença e altera situação, vagas ou data | ESC-33; ESC-32 |

Diagrama: `FX-09.svg`.

## FX-10 · Ocorrências e situações sensíveis

Histórico de Ocorrências Institucionais, decisão restrita, encaminhamento, impedimento e designação excepcional.

> Fluxos sensíveis preparados com a chave desligada; ativação só depois da validação jurídica (E8 v1.6, C-01). Uso real da designação depois do A-01 assinado e do anexo A-01.1.

| # | Raia | Tela | Ação | Fundamento |
| --- | --- | --- | --- | --- |
| 1 | Direção | D-02 | Registra ocorrência no Histórico de Ocorrências Institucionais, com categoria | CT-14; ESC-73 (proposta); 3.3 |
| 2 | Direção | D-02 | Registra decisão institucional versionada (fundamentação C2) | ESC-41 |
| 3 | Direção | D-02 | Encaminha à Coordenação, reenvia ou encerra com justificativa | ESC-40 |
| 4 | Coordenação | C-03 | Confirma recebimento, registra providência, conclui ou devolve | ESC-39 |
| 5 | Direção | D-02 | Registra impedimento ou autodeclaração; impedimento simultâneo | CT-15; ESC-74 (proposta); PS-06; A-01 |
| 6 | Direção | D-02 | Aciona a designação excepcional e registra o desfecho | CT-21; ESC-83; ESC-84 (propostas) |

Diagrama: `FX-10.svg`.

## FX-11 · Governança de acessos

Atribuições de núcleo, contas, concessões, designações, auditoria e configurações.

| # | Raia | Tela | Ação | Fundamento |
| --- | --- | --- | --- | --- |
| 1 | Direção | Sem tela | Autoriza inclusão, alteração e encerramento de núcleo de coordenador | PROC-01; D7; E5 v1.6 |
| 2 | Serviços do Portal | Sem tela | Gestão técnica executa o procedimento autorizado e devolve demandas no encerramento | PROC-01; CT-18 |
| 3 | Direção | Sem tela | Decide e registra pedido de conta; técnica executa sem atribuir competência | E5 v1.6 (LF-01B) |
| 4 | Direção | D-03 | Registra concessão extraordinária | ESC-42 (diverge do modelo aprovado); D14 |
| 5 | Direção | D-03 | Registra o instrumento de designação excepcional | CT-21; ESC-82 (proposta) |
| 6 | Direção | D-04 | Consulta a auditoria central (inclui eventos do Singular e da C-03) | EN-32; VT-19; D-PD-06 |
| 7 | Direção | Sem tela | Autoriza configurações institucionais; técnica executa | E5 v1.6 (PDV-06) |

Diagrama: `FX-11.svg`.

## FX-12 · Integração Emusys (somente leitura)

Conector isolado, minimização, reconciliação e tratamento de divergências.

> Integração não implementada. Nenhuma escrita no Emusys. Uso operacional depois de C-03, E-01 a E-03 e de procedimento autorizado (E9 v1.6, seção 2).

| # | Raia | Tela | Ação | Fundamento |
| --- | --- | --- | --- | --- |
| 1 | Emusys | Sem tela | API v1 com cabeçalho token; 120 requisições por minuto; sem consulta incremental | EMUSYS-R §5 |
| 2 | Serviços do Portal | Sem tela | Conector isolado no servidor, só consultas, credencial em cofre | INT-01; EMUSYS-A §1 |
| 3 | Serviços do Portal | Sem tela | Minimiza antes de persistir: descarta CPF, endereço e dados financeiros | EMUSYS-A §2 |
| 4 | Emusys | Sem tela | Webhooks como gatilho; a consulta é a verdade de reconciliação | EMUSYS-A §4 |
| 5 | Serviços do Portal | C-10 | Divergências aparecem na C-10 para conferência | INT-01; E5 v1.6 |
| 6 | Professor | P-14 | Professor informa inconsistência cadastral | ESC-18 |
| 7 | Coordenação | C-10 | Encaminha, confere, encerra ou reabre inconsistência | ESC-34 |
| 8 | Coordenação | C-14 | Professor da disciplina no Emusys é só indício; titularidade oficial pela C-14 | EMUSYS-A §2; PDV-02 |

Diagrama: `FX-12.svg`.
