# MMA-01 · Matriz de permissões

Data: 23/11/2026. Base: `Portal_Larmonia_Pacote_Mestre_AXION_FINAL_CANDIDATO_2026-11` (ramo `fase1-fundacoes`, commit `29ae7e3`). Instrumento de leitura: não altera o Portal, não cria regra e não declara a V1.0 operacional. Em divergência, vale o documento citado.

Reprodução filtrável da matriz consolidada do **E5 v1.6** (prevalece). O texto de cada célula é o original. Entre colchetes, as ações do Mapa (visualizar, criar, editar, aprovar, encaminhar, exportar, encerrar) **derivadas literalmente** das palavras da célula para permitir filtros; em caso de dúvida vale a célula. A coluna "Professor especializado" está **substituída** (Nível 3 com troca efetiva pela C-14) e não recebe rótulos.

Legenda do E5: L leitura; E escrita conforme a competência; LR leitura com registro técnico; LF leitura com finalidade declarada; "Não" sem acesso. Toda permissão é verificada no servidor, negando por padrão.

**Núcleos:** a matriz não diferencia KIDS, Base Musical e Formação Musical 7+; a mesma regra vale para qualquer núcleo, aplicada pela atribuição vigente (GOV-03). O Núcleo Singular é transversal.

**Telas por linha:** tela citada na própria linha ou tela do contrato citado (coluna Telas). Linhas sem tela própria aparecem como transversais.

| Objeto ou operação | Categoria | Telas | Diretoras | Coordenador com o núcleo | Coordenador sem o núcleo | Professor titular | Substituto (no período) | Professor especializado (vínculo vigente) | Gestão técnica |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| A · Visão institucional | A | Transversal | L (todos os núcleos) [visualizar] | L (seus núcleos) [visualizar] | L agregada, sem casos [visualizar] | O que lhe diz respeito | Idem | O que lhe diz respeito | Não |
| B · Operacional e pedagógica da Jornada | B | Transversal | L/E [visualizar, criar, editar] | L/E [visualizar, criar, editar] | Não | L/E nas suas Jornadas [visualizar, criar, editar] | L/E nas aulas do período [visualizar, criar, editar] | L das informações pedagógicas necessárias; E dos atendimentos Singular da Jornada vinculada | Não |
| C1 · Interna da Coordenação (inclui a justificativa interna da C-09, D1) | C1 | C-09 | LR/E [visualizar, criar, editar] | L/E [visualizar, criar, editar] | Não | Não | Não | Não | Não |
| C2 · Institucional restrita (inclui o HOI) | C2 | D-02 | L/E das duas, integral e equivalente, sem bloqueio recíproco (GOV-02 vigente) [visualizar, criar, editar] | Não (só o encaminhamento, DI-02) | Não | Não | Não | Não | Não |
| C3 · Pessoais sensíveis | C3 | Transversal | LF [visualizar] | LF (seus núcleos) [visualizar] | Não | Não | Não | Não | Não |
| D · Pessoal de formação | D | Transversal | Conforme a DI-08 (aprovada; Governança Oficial v1.1, §11) | Conforme a DI-08 | Não | Próprio | Próprio | Próprio | Não |
| E · Planejamento privado | E | P-19 | Não | Não | Não | L/E do autor [visualizar, criar, editar] | L/E do autor [visualizar, criar, editar] | Não ao do titular; L/E do próprio | Não |
| Contatos de responsáveis (PDV-03 atualizada) | Não se aplica | C-05 | L (todos). O responsável da matrícula é exibido como responsável financeiro (contratante), nunca como responsável legal [visualizar] | L (seus núcleos), com o mesmo rótulo [visualizar] | Não | Não | Não | Não | Não |
| Conector Emusys (INT-01) | Não se aplica | C-10 | Não chamam a API; veem divergências na C-10 | Idem | Não | Não | Não | Não | Executa o serviço isolado, só leitura; a credencial fica no cofre do servidor |
| Exportação (D-PD-15) | Não se aplica | C-12 | Todos os núcleos, sem C1, C2, C3, E [criar, editar] | Seus núcleos, listas operacionais [exportar] | Não | Não | Não | Não | Não |
| Decisão de indicação: justificativa interna (D1) | Não se aplica | C-09 | L/E [visualizar, criar, editar] | L/E [visualizar, criar, editar] | Não | Não | Não | Não | Não |
| Decisão de indicação: devolutiva (D1) | Não se aplica | C-09, P-07 | L/E [visualizar, criar, editar] | L/E [visualizar, criar, editar] | Não | L (indicações suas) [visualizar] | Não | Não | Não |
| Oferta de Encontro ou Sessão (D6, P-R2) | Não se aplica | C-13 | L/E [visualizar, criar, editar] | Propõe, inclusive com núcleos fora da atribuição; publica só para os núcleos confirmados; inclui confirmação tardia por atualização; L [visualizar, criar] | Pode propor envolvendo o núcleo; não responde por ele | L depois da publicação, só se o seu núcleo foi incluído [visualizar] | Idem | Idem | Não |
| Disponibilidade para Encontro (D2, P-R3) | Não se aplica | P-07, C-13 | L [visualizar] | L [visualizar] | Não | E sobre si; depois da confirmação, só sinaliza, sem mudar o estado [criar, editar] | Idem | Idem | Não |
| Confirmação de participação (D2, P-R3) | Não se aplica | C-13, P-07 | E [criar, editar] | E (núcleo participante da oferta)¹: confirma, mantém, altera ou cancela [criar, editar, aprovar, encerrar] | Não | L da própria [visualizar] | L da própria [visualizar] | L da própria | Não |
| Resposta de núcleo em oferta conjunta (P-R2) | Não se aplica | C-13 | L [visualizar] | E: confirma ou recusa, uma resposta por núcleo, com autoria (inclusive o proponente pelos núcleos que coordena) [criar, editar, aprovar] | Não | Não | Não | Não | Não |
| Decisão sobre sinalização depois da confirmação (P-R3) | Não se aplica | C-13, P-07 | E [criar, editar] | E (núcleo participante da oferta)¹ [criar, editar] | Não | Sinaliza; vê o resultado na P-07 [visualizar, criar] | Idem | Idem | Não |
| Fila de demandas do núcleo (D3, P-R4) | Não se aplica | C-02, D-01 | L; reatribui; identifica demandas pendentes de atribuição institucional [visualizar, encaminhar] | L de toda a fila, inclusive as devolvidas por perda de atribuição; assume demanda disponível [visualizar, encaminhar] | Não | Não | Não | Não | Não |
| Demanda pendente de atribuição institucional (P-R4) | Não se aplica | D-01 | L (identifica) [visualizar] | Assume quando passar a ter o núcleo [encaminhar] | Não | Não | Não | Não | Não |
| Transferir ou devolver demanda (D3) | Não se aplica | C-03 | Reatribui [encaminhar] | Só o responsável atual, com justificativa, para coordenador do mesmo núcleo ou para a fila | Não (não pode receber) | Não | Não | Não | Não |
| Acompanhar demanda assumida por outro (D3) | Não se aplica | C-02, C-03 | L [visualizar] | L, respeitando a proteção das informações [visualizar] | Não | Não | Não | Não | Não |
| [Substituído] [Substituído] Vínculo do professor especializado (D4) | Não se aplica | Transversal | Não se aplica | Não se aplica | Não se aplica | Não se aplica | Não se aplica | Não se aplica | Não se aplica |
| Registro no Nível 3 do Singular (CT-09) | Não se aplica | P-04, C-11 | L [visualizar] | L (acompanha pela C-11) [visualizar] | Não | E na P-04, com natureza "Atendimento Singular" e nível de suporte (titular depois da troca pela C-14) [criar, editar] | L/E nas aulas do período [visualizar, criar, editar] | Não se aplica (substituído) | Não |
| Troca efetiva no Nível 3 (C-14, CT-10) | Não se aplica | C-14 | L [visualizar] | E (formaliza a troca) [criar, editar] | Não | Titular anterior: L do histórico conforme as regras de titularidade; novo titular: permissões de titular [visualizar] | Não | Não se aplica | Não |
| Edição do Recital (D5) | Não se aplica | C-12 | L (visão institucional) [visualizar] | E (cria, organiza, encerra) [criar, editar, encerrar] | L da edição; Jornadas de outros núcleos: Não [visualizar] | L (ESC-16, ESC-17) [visualizar] | Idem | Não | Não |
| Retificação de edição encerrada do Recital (P-R1) | Não se aplica | C-12 | L (acompanha) [visualizar] | E (Coordenação autorizada), com justificativa, sem reabrir; Jornadas de outros núcleos: Não [criar, editar] | Idem | Não | Não | Não | Não |
| Retificação de relatório (DV-10, P-R7) | Não se aplica | P-09, C-07 | L [visualizar] | Decide a solicitação (autoriza ou recusa) e revisa a nova versão [criar, editar, aprovar] | Não | Solicita, com justificativa; corrige [criar, editar] | Não | Não | Não |
| Marco consolidado de evolução (CF-23, P-R6) | Não se aplica | C-08, P-13 | L [visualizar] | Gerado pela validação formal (um por validação) | Não | L (P-13) [visualizar] | L (P-13, período) [visualizar] | L (P-13 da Jornada vinculada) | Não |
| Observação MISA (3.4) | Não se aplica | P-16 | L [visualizar] | L [visualizar] | Não | E (P-16) [criar, editar] | E (P-16, período) [criar, editar] | Não | Não |
| Categoria de ocorrência no HOI (3.3) | Não se aplica | D-02 | E (seleciona), com a alternativa B [criar, editar] | Não | Não | Não | Não | Não | Não |
| Comunicação sensível que menciona uma diretora | Não se aplica | D-02, C-03 | Mencionada: L integral; não decide. Não envolvida: L/E, conduz. Ativação depois da validação jurídica já prevista (C-01) [visualizar] | Conforme o fluxo S4 | Não | Não | Não | Não | Não |
| Identidade de quem comunicou | Não se aplica | D-02, C-03 | L das duas (GOV-02; A-01, art. 4º). Item da alternativa B substituído (RFD-01.2) [visualizar] | Conforme o fluxo ordinário (C1) | Não | Não | Não | Não | Não |
| Impedimento (PS-06; A-01) e impedimento simultâneo (3.5; A-01, art. 6º) | Não se aplica | D-02, D-03 | Registra o impedimento ou o declara sobre si, com motivo. Impedida mantém acesso integral e não aprova nem encerra o mérito. Com as duas impedidas: "Decisão pendente de encaminhamento institucional" [criar, editar, encaminhar] | Impedido perde o acesso à situação (PS-06) | Não | Não | Não | Não | Não |
| Designação excepcional: registrar o instrumento (A-01, arts. 8º e 10) | Não se aplica | D-03 | E (integrante da Direção apta) [criar, editar] | Não | Não | Não | Não | Não | Não |
| Designação excepcional: acionar e registrar o desfecho (A-01, art. 10, § 1º) | Não se aplica | D-02 | E (qualquer integrante da Direção; não equivale a mérito). A pessoa designada também pode, com as competências do instrumento, só na situação abrangida e na vigência [criar, editar] | Não | Não | Não | Não | Não | Não |
| Resposta institucional da Direção (GOV-06) | Não se aplica | Transversal | Escolhe Sim ou Não; autoria interna sempre gravada [aprovar] | Vê a assinatura exibida [visualizar] | Não | Vê a assinatura exibida [visualizar] | Idem | Não | Não |
| Conselho Singular: abrir discussão (GOV-04; CT-20) | Não se aplica | C-11 | Acompanha (L) [visualizar] | Coordenador responsável pela Jornada: E [criar, editar] | Não | Não | Não | Não | Não |
| Conselho Singular: contribuir | Não se aplica | C-11 | Acompanha (L) [visualizar] | Participante: E, só no recorte disponibilizado [criar, editar] | Participa só nos casos disponibilizados, no recorte | Não | Não | Não | Não |
| Conselho Singular: síntese, encaminhamentos e encerramento (A-02) | Não se aplica | C-11 | Acompanha (L) [visualizar] | Só o coordenador responsável pela discussão: E [criar, editar] | Não | Não | Não | Não | Não |
| Concessões e designações (D14) | Não se aplica | D-03 | Decide; não decide a própria nem impedida [aprovar] | Não | Não | Beneficiário | Beneficiário | Beneficiário | Não |
| Atribuição de núcleo (D7, P-R4) | Não se aplica | Transversal | Autoriza inclusão, alteração e encerramento [editar, aprovar] | Não | Não | Não | Não | Não | Executa o procedimento autorizado; no encerramento, devolve as demandas abertas na mesma transação; não decide [encaminhar] |
| Contas (LF-01B) | Não se aplica | Transversal | Decide e registra o pedido [criar, aprovar] | Não | Não | Não | Não | Não | Executa; não atribui competência |
| Configurações (PDV-06) | Não se aplica | Transversal | Autoriza [aprovar] | Não | Não | Não | Não | Não | Executa |

## Perfis e vigência (E5 v1.6, seção 1)

| Perfil | Origem do acesso | Vigência |
| --- | --- | --- |
| Diretora 1 e Diretora 2 | GOV-01; contas individuais com MFA | Permanente, salvo impedimento (PS-06, D14, 3.5) |
| Coordenador com o núcleo | Atribuição vigente (GOV-03; PROC-01) | Vigência da atribuição |
| Coordenador sem o núcleo | Conta de coordenador sem atribuição àquele núcleo | Não se aplica |
| Professor titular | Titularidade (EN-08) | Vigência da titularidade |
| Professor substituto | Substituição (EN-09) | Período e aulas da substituição |
| [Substituído] Professor especializado | Vínculo de acompanhamento Singular (D4, EN-42\*) | Do início ao encerramento do vínculo |
| Gestão técnica (AXION) | LF-01B; PDV-06; PROC-01 | Execução autorizada |

**Observação:** o E5 v1.6 conserva nas seções 3 e 4 textos anteriores sobre o professor especializado e o "atendimento adicional". Vale a definição final do Nível 3 (E1 v1.6; Documento Mestre v5, seção 4).
