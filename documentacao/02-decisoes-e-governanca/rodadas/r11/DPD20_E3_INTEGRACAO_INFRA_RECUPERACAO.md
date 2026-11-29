# D-PD-20 · Etapa 3 · Integração, infraestrutura e recuperação (E5)

Data: 17/11/2026. **Proposta condicionada. Nenhuma infraestrutura escolhida, nenhum fornecedor contratado ou validado juridicamente, nenhuma chamada à API.** Preços: consulta de 17/11/2026, sempre no valor de **renovação**. Câmbio de referência: R$ 5,60.

## 1. Conector Emusys

### 1.1 Componentes

| Componente | Função |
| --- | --- |
| Agendador | Dispara a sincronização em horários definidos e também sob demanda técnica registrada |
| Cliente da API | Execução só no servidor; token lido do cofre de segredos; só leitura; cabeçalho de autenticação conforme a documentação (pergunta 10 pendente) |
| Limitador | Teto abaixo do limite publicado (por exemplo, 50 de 60 requisições por minuto), com espera progressiva em caso de recusa |
| Paginação | Cursor e páginas de até 50 itens; retomada do último cursor em caso de falha |
| Filtro de entrada | **Lista de campos permitidos**: tudo o que não estiver nela é descartado na memória, antes de qualquer gravação ou registro de erro (VJ-19) |
| Área de preparação | Dados mínimos recebidos, com a execução de origem |
| Conciliador | Compara com as referências do Portal (EN-01 a EN-05, EN-10). Diferenças simples atualizam a referência (VP-4); conflitos ou ausências viram inconsistência (EN-29, C-10). Nunca altera registros pedagógicos |
| Registro de execução | Início, fim, páginas, itens, falhas, divergências (EN-34) |
| Alertas | Falha, atraso da última leitura válida, limite atingido |

### 1.2 Falhas e continuidade

| Falha | Tratamento |
| --- | --- |
| Emusys indisponível | Mantém a última leitura válida, com indicação de defasagem; registros pedagógicos seguem normalmente |
| Limite atingido | Pausa e retomada pelo cursor |
| Resposta fora do esperado | Execução marcada como parcial; nada é conciliado com dados inválidos |
| Token inválido ou revogado | Alerta técnico; integração suspensa sem afetar o Portal |

### 1.3 Pontos ajustáveis depois das respostas do fornecedor

| Ponto | Desenho que permite ajuste |
| --- | --- |
| Correspondência de identificadores | A regra de vínculo fica no conciliador, separada do núcleo |
| Histórico de professor e matrícula | Se existir, alimenta a titularidade inicial; se não, a titularidade continua só no Portal (PDV-02) |
| Responsáveis legais | Campo opcional, ativado só depois da PDV-03 e da pergunta 4 |
| Frequência e estratégia | Configuração do agendador; consulta incremental pode substituir a releitura |
| Homologação | Ambiente de testes do fornecedor, se existir (pergunta 13); senão, plano específico de validação autorizado pela Direção |
| Permissões do token e limites | Configuração do cliente e do limitador |

### 1.4 IP de saída

Se o limite valer por IP (pergunta 12), o conector precisa de **IP próprio**:

- na IN-2, a VPS já oferece isso (típico; a confirmar);
- na IN-1, seria preciso contratar IP fixo (exemplo: US$ 100/mês no plano Pro da Vercel, ≈ R$ 560) ou rodar o conector numa VPS pequena.

## 2. Infraestrutura

| Aspecto | IN-1 · Gerenciada | IN-2 · Aplicação em VPS + banco gerenciado |
| --- | --- | --- |
| Componentes | Aplicação em plataforma gerenciada; banco relacional gerenciado (região São Paulo); cópias gerenciadas; armazenamento externo das cópias; monitoramento | Aplicação e conector em VPS (data center brasileiro declarado); banco relacional gerenciado (São Paulo); cópias gerenciadas; armazenamento externo; monitoramento |
| Responsabilidades | Plataforma: execução, certificados, escala. Prestador: aplicação, configuração, cópias externas | Prestador: sistema da VPS, atualizações, proxy, certificados, aplicação. Fornecedor: banco |
| Requisitos técnicos | Execução de servidor Node; tarefas agendadas; segredos; região próxima do banco | Node; agendador; firewall; atualizações automáticas de segurança; segredos |
| Segurança | Menos superfície a manter; região de execução a verificar | Mais responsabilidade do prestador; IP próprio |
| Custo de infraestrutura (renovação) | ≈ R$ 314/mês (com homologação), mais IP fixo, se necessário | ≈ R$ 262/mês (com homologação) |
| Operação e monitoramento | Painéis da plataforma + monitoramento externo | Monitoramento externo + do servidor |
| Cópias | Gerenciadas + exportação horária (RR-2) | Iguais |
| Riscos | Consumo acima do crédito; dependência; IP compartilhado | Manutenção do servidor; dependência de uma pessoa, se não houver documentação |
| Dependência de fornecedores | Maior (plataforma + banco) | Menor (banco gerenciado) |
| Portabilidade | Média | Boa |
| Manutenção (relativa) | Baixa | Média |

**Sem escolha definitiva.** [Inferência] IN-2 tende a ser mais simples para o conector e mais portável. IN-1 reduz manutenção. A Etapa 4 compara o custo total, com horas.

### 2.1 Condições jurídicas antes de contratar

| Decisão | Depende de |
| --- | --- |
| Usar fornecedor com sede ou servidores no exterior (plataforma, identidade, monitoramento, armazenamento de cópias) | **VJ-14** (localização) e **VJ-07** (contratos e papéis) |
| Guardar cópias fora do Brasil | VJ-14 |
| Identidade gerenciada (AU-2) | VJ-14, VJ-07 |
| Qualquer contratação | VJ-07; autorização da Direção |

O retorno favorável do advogado à continuidade **não** equivale a resposta documentada da VJ-07 e da VJ-14. Até lá, só são consideradas alternativas condicionadas.

## 3. Backup e recuperação

### 3.1 Comparação

| Aspecto | RR-1 · Mais simples | **RR-2 · Candidata** | RR-3 · Mais robusta |
| --- | --- | --- | --- |
| RPO | 24 h | **1 h** | Minutos |
| RTO | 1 dia útil | **4 h** | 1 h |
| Cópias | Diária gerenciada (7 dias) + externa semanal | Diária gerenciada + **exportação lógica a cada hora**, cifrada, para armazenamento externo | Recuperação a um ponto no tempo (complemento gerenciado) + exportações |
| Custo adicional | ≈ R$ 0 a 10/mês | ≈ R$ 10 a 30/mês + cerca de 2 h/mês de ensaio | ≈ R$ 560/mês (complemento) + ensaios |

### 3.2 Como a RR-2 funcionaria (demonstração de viabilidade)

| # | Item | Proposta |
| --- | --- | --- |
| 1 | Realização | Rotina horária gera exportação consistente (transacional) do banco, comprime, cifra e envia ao armazenamento externo. Retenção proposta: 48 horárias, 30 diárias, 12 mensais. A cópia diária gerenciada continua como segunda linha |
| 2 | Proteção | Cifragem antes de sair do servidor; chave no cofre de segredos, com cópia de custódia em poder da escola (modelo combinado); armazenamento em conta da escola, com proteção contra exclusão; acesso restrito e registrado |
| 3 | Verificação | Resumo de integridade de cada arquivo; alerta se a última cópia tiver mais de 70 minutos; restauração automática semanal num ambiente isolado, com conferência de contagens e de uma amostra de registros |
| 4 | Restauração | Roteiro escrito: declarar o incidente (Direção), escolher o ponto, criar banco novo, restaurar, conferir, apontar a aplicação, registrar e comunicar. Nada é restaurado por cima do banco danificado |
| 5 | Medição do RTO | Ensaio cronometrado (mensal no início, depois trimestral), do acionamento até o serviço conferido; o tempo vira evidência |
| 6 | Medição da perda | Diferença entre a hora do incidente e a hora da última cópia válida; idade da última cópia monitorada continuamente |
| 7 | Recursos | Agendador; armazenamento de objetos; cofre de segredos; ambiente isolado para ensaios; roteiro; pessoa treinada (prestador) e responsável interno |
| 8 | Custos adicionais | Armazenamento (banco pequeno; cópias comprimidas): ≈ R$ 10 a 30/mês; horas de ensaio; ambiente de ensaio temporário |
| 9 | Riscos que permanecem | Exportação que demora mais à medida que o banco cresce (nesse caso, migrar para RR-3); falha silenciosa da rotina (mitigada por alerta); perda da chave de cifragem (mitigada por custódia); indisponibilidade simultânea dos dois fornecedores; localização das cópias (VJ-14) |

**Os objetivos de 1 h e 4 h não estão garantidos.** Eles só se confirmam com os primeiros ensaios cronometrados, e isso deve ser critério de homologação (RQ-22). RPO e RTO continuam **pendentes de decisão da Direção**.
