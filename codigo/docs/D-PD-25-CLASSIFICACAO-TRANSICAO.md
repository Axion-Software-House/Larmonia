# D-PD-25 · Incorporação do adendo de 03/12/2026 (classificação e transição curricular)

Fonte: `documentacao/01-auditoria-afi-01/v1.6/ADENDO_D-PD-25_CLASSIFICACAO_TRANSICAO_2026-12-03.md`, que transcreve o PDF da Direção. O adendo prevalece sobre o núcleo fixo por disciplina (E1, E7A EN-02/EN-37, carga G-03 da versão 0.5.0) e sobre a proibição de usar a idade na classificação inicial de modalidades regulares.

## 1. Requisitos de integração do Emusys (atualizados)

| Requisito | Como ficou |
| --- | --- |
| Mapeamento institucional (EN-37) | Disciplina (e tipo) → **modalidade**: `im1`, `im2`, `im3`, `regular` ou `nao_contemplada`. É decidido pela Direção, versionado e com histórico protegido. Mapeamentos antigos, que fixavam um núcleo por disciplina, ficam só como histórico e não classificam. |
| Planilha do G-03 | As colunas passam a ser `modalidade_sugerida` e `modalidade`. A sugestão só aponta a etapa IM explícita no nome do Emusys ("IM 2 - …", "Iniciação Musical 1") e nunca vale sozinha. |
| Idade | Vem da data de nascimento do aluno em `GET /matriculas`. Ela é lida, normalizada (AAAA-MM-DD ou DD/MM/AAAA) e usada **só em memória**: não é gravada em tabela, auditoria nem sinal. **Pendente:** o nome exato do campo não foi conferido na documentação do fornecedor. O conector aceita `data_nascimento`, `dt_nascimento`, `nascimento` e `data_de_nascimento` (`CAMPOS_NASCIMENTO`). Sem campo válido, a matrícula regular não é classificada. |
| Data de referência | É a data da carga, pelo relógio do banco (`current_date`). Fica registrada em `vigencia_curricular.data_referencia` e no resultado da carga (`dataReferencia`). |
| Dados inconsistentes | A matrícula não é classificada e gera o sinal `classificacao_curricular_pendente`, que vai para a C-10. O cadastro do Emusys nunca é alterado, porque a integração continua só de leitura. |
| Sincronização | A releitura nunca escreve núcleo ou etapa. Ela só sinaliza `idade_referencia_atingida`. |

## 2. Regras de negócio implementadas

### Classificação inicial, por matrícula (`src/domain/classificacao-curricular.ts`)

| Modalidade | Idade na data de referência | Resultado |
| --- | --- | --- |
| `im1`, `im2`, `im3` | qualquer | KIDS na etapa IM1, IM2 ou IM3. A etapa explícita prevalece. Idade fora da faixa (IM1: 6 a 35 meses; IM2: 3 anos; IM3: 4 anos) ou ausente gera o alerta `classificacao_curricular_alerta`. |
| `regular` | 5–6 anos | Base Musical |
| `regular` | 7 anos ou mais | Formação Musical 7+ |
| `regular` | menos de 5 anos | Não classifica (`idade_abaixo_da_base_musical`) |
| `regular` | sem data válida | Não classifica (`sem_data_nascimento`) |
| `nao_contemplada` | qualquer | Não classifica (`modalidade_nao_contemplada`) |
| sem mapeamento | qualquer | Não classifica. Conta como disciplina sem mapeamento. |

A carga (`src/server/servicos/emusys/carga.ts`) cria Pessoa, Jornada, titular e a vigência `classificacao_inicial` **somente para matrícula classificada**. Uma Jornada já existente nunca é reclassificada.

### Sinal de idade de referência (`reconciliacao.ts`, `persistencia.ts`)

As idades de referência da etapa seguinte são:
- IM1 → IM2 aos 3 anos;
- IM2 → IM3 aos 4 anos;
- IM3 → Base Musical aos 5 anos;
- Base Musical → Formação Musical 7+ aos 7 anos.

Quando a idade é atingida e a Coordenação ainda não decidiu sobre a etapa atual, a reconciliação registra `idade_referencia_atingida` com o id da Jornada e o destino de referência. O sinal não muda nada na Jornada e não se repete. Depois de uma decisão de permanência ou de transição para a etapa atual, o sinal não volta.

### Decisão da Coordenação (`src/server/servicos/transicao-curricular.ts`)

- `registrarDecisaoCurricularAutorizada` exige:
  - sessão apta;
  - competência de Coordenação;
  - Jornada no núcleo atribuído a quem decide.

  Uma sessão só com a competência de Direção recebe E-PERM, porque a decisão é da Coordenação (adendo, itens 3 e 6).
- **Permanência:** registra fundamentação obrigatória, continuidade esperada, autoria e data. Incrementa a versão da Jornada e encerra o sinal aberto.
- **Transição:** registra destino, fundamentação, autoria, data da decisão e início da vigência. No KIDS, a etapa de destino é obrigatória.
  - Com início hoje, vale na hora.
  - Com início futuro, fica pendente e é aplicada por `aplicarVigenciasDevidas`, chamada na execução agendada (`execucao-http.ts`) antes da releitura.
  - Só uma transição pendente é permitida por Jornada.
- **Sempre:**
  - versão esperada (E-VER) e chave de operação;
  - auditoria referencial, categoria B, sem a fundamentação;
  - a mesma Jornada, sem criar outra;
  - titular e níveis instrumentais intactos;
  - histórico em `vigencia_curricular`, sem DELETE nem reescrita (trigger).

### Banco (`prisma/migrations/20261203120000_d_pd_25_classificacao`)

- `mapeamento_disciplina.modalidade`. A coluna `nucleo_id` passa a aceitar nulo e fica só como histórico.
- Tabela `vigencia_curricular`, com histórico protegido.
- Novos tipos em `divergencia_integracao`: `classificacao_curricular_pendente`, `classificacao_curricular_alerta` e `idade_referencia_atingida`.
- A C-10 (`divergencias.ts`) mostra as pendências de classificação a toda a Coordenação, porque elas ainda não têm núcleo. Os demais sinais seguem o escopo do núcleo da Jornada.

## 3. Critérios de aceite × testes

| Critério do adendo (item 6) | Teste |
| --- | --- |
| IM → KIDS; 5–6 → Base; 7+ → 7+ | `tests/classificacao-curricular.test.ts`; `tests/fase1/emusys-carga.test.ts` ("carga: classifica cada matrícula…") |
| Base que completa 7 mantém a etapa até a decisão | `emusys-carga.test.ts` ("aluno da Base que completa 7 anos…") |
| Coordenação registra permanência ou transição; a vigência só vale na data autorizada | `emusys-carga.test.ts` ("Coordenação decide…" e "transição com início futuro…") |
| Histórico, autoria e titularidade intactos; a sincronização não reverte | `emusys-carga.test.ts` ("Coordenação decide…": titulares e Jornadas inalterados, sinal não volta, trigger recusa reescrita e DELETE) |
| Matrículas excepcionais sinalizadas, sem classificação arbitrária | `emusys-carga.test.ts` (pendências `sem_data_nascimento`, `idade_abaixo_da_base_musical` e `modalidade_nao_contemplada`) |
| Data de nascimento não é gravada | `emusys-carga.test.ts` (varredura de pessoa, jornada, vigência, sinais, auditoria e chave) |

## 4. Planejamento e pendências

1. **Confirmar o campo de nascimento na API do Emusys** (documentação do "Integrador API" ou suporte). Ajustar `CAMPOS_NASCIMENTO`, se preciso, antes da carga real.
2. **A Direção preencher a modalidade das 18 disciplinas** (IM1, IM2, IM3, regular compatível com a MIL ou não contemplada). Isso substitui o formulário de núcleo por disciplina.
3. **Interface (F2, `/nova-tela`):**
   - sinal na C-05, a Jornada completa, como prefere o adendo;
   - formulário de permanência e transição.

   Exigem referência visual aprovada (Regra de Ouro 5). Até lá, os sinais aparecem pela C-10 e a decisão existe no servidor.
4. **Classificação manual das matrículas pendentes pela Coordenação:** operação a definir. O adendo só exige o sinal.
5. **Registro formal no Pacote Mestre** (MMA-02 e fluxos de Jornada): cabe ao responsável pelo pacote. As notas de atualização foram acrescentadas a E1, E7A, CA, E4E e ao Documento Mestre.
