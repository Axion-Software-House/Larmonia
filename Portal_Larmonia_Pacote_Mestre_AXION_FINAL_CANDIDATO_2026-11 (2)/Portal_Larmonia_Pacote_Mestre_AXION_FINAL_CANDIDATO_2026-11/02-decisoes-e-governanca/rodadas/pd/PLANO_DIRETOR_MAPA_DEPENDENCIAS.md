# Plano Diretor · Mapa de dependências

Data: 16/11/2026.

**Tipos de dependência:**

- **Obrigatória:** sem ela o trabalho seguinte não pode ser feito ou validado.
- **Recomendada:** pode ser feito sem ela, com risco de retrabalho.
- **Independente:** não há dependência real.

Nenhuma dependência foi criada artificialmente.

## 1. Respostas às perguntas da autorização (seção 10)

| Pergunta | Resposta | Tipo |
| --- | --- | --- |
| Situações sensíveis dependem de quais controles de acesso? | **Uso real:** autenticação individual, autorização no servidor por função, operação e objeto, categoria C2 exclusiva da Direção, registro de leitura e trilha imutável. **Planejamento e representação demonstrativa:** de nenhum controle técnico, só de decisão institucional | Obrigatória (uso real); independente (planejamento) |
| A auditoria imutável depende de quais decisões de arquitetura? | Identidade autenticada (quem); carimbo do servidor (quando); modelo de eventos e de versões; forma de garantir que registros não sejam alterados; política de retenção (pendência complementar 6) | Obrigatória |
| A integração Emusys depende da modelagem de quais entidades? | Pessoa (identificador estável), profissional e cadastro docente, matrícula e Jornada, vínculo professor-turma, agenda e ocorrências, titularidade (Requisitos, seção 6). E, antes de tudo, de **informação externa** sobre a API | Obrigatória |
| A autenticação precisa estar concluída antes da homologação dos perfis? | **Sim** para a homologação operacional e de segurança dos perfis: permissões reais só existem com identidade real. A validação funcional dos perfis já foi feita no protótipo | Obrigatória |
| A consolidação visual pode ocorrer independentemente do backend? | **Sim.** P-13, P-03, C-11, D-04 (nota) e C-05 dependem de decisão, não de infraestrutura | Independente |
| Quais testes poderão ser reaproveitados? | Testes de domínio (especificação das regras); QA de navegador (critérios de aceite, com nova forma de semear dados); regressão visual; axe. Ver `PLANO_DIRETOR_ESTRATEGIA_TESTES.md` | Recomendada |
| Quais decisões institucionais devem preceder escolhas técnicas? | DI-05 detalhada; modelo de concessões; política de exportações; retenção e proteção de dados; fonte oficial de pessoas, matrículas e titularidade (Portal ou Emusys); perfis e papéis (inclusive o professor do Singular) | Obrigatória para a modelagem |

## 2. Matriz de dependências entre entregas

| Entrega | Depende de | Tipo |
| --- | --- | --- |
| A-1 Ajustes de texto e apresentação | A-0 Decisões de texto | Obrigatória |
| A-2 Incorporação visual da C-05 | Decisão visual | Obrigatória |
| A-3 Testes e ferramentas | Autorização para alterar teste histórico | Obrigatória |
| A-S Planejamento institucional S1 a S5 | DEC-04 (aprovada); autorização do bloco | Obrigatória |
| Representação demonstrativa de S1 a S5 | A-S | Obrigatória |
| B-0 Requisitos e decisões de dados (retenção, LGPD, fonte oficial) | Decisões institucionais e assessoria jurídica | Obrigatória |
| B-1 Investigação Emusys | Acesso à documentação e à conta da escola (informação externa) | Obrigatória |
| B-2 Definição de arquitetura | B-0; B-1 (para integração); A-S (para modelar situações sensíveis); modelo de concessões | Obrigatória (B-0); recomendada (B-1, A-S) |
| B-3 Núcleo operacional (autenticação, autorização, persistência, auditoria) | B-2; contratação autorizada | Obrigatória |
| B-4 Migração das regras de domínio e das telas | B-3; Frente A concluída | Obrigatória (B-3); recomendada (Frente A) |
| B-5 Situações sensíveis operacionais | A-S; B-3 | Obrigatória |
| B-6 Integração Emusys | B-1; B-3; modelo de pessoa e Jornada | Obrigatória |
| B-7 Homologação de segurança | B-3 a B-6 | Obrigatória |
| B-8 Homologação institucional e operacional; treinamento | B-7; material de treinamento | Obrigatória |
| Autorização de produção | B-8; decisão da Direção | Obrigatória |

## 3. Trabalhos independentes

Podem ocorrer em paralelo, sem prejuízo:

- A-0, A-1, A-2, A-3 e A-4, entre si e em relação à Frente B, desde que concluídos antes da B-4;
- A-S (planejamento) e B-1 (investigação Emusys);
- B-0 (decisões de dados), em paralelo com toda a Frente A.

## 4. Dependências críticas (caminho que define a ordem)

1. **Decisões institucionais** (B-0 e A-S) → **arquitetura** (B-2). Sem elas, a modelagem fica provisória.
2. **Núcleo operacional** (B-3) → **qualquer uso real**, inclusive S1 a S5 e Emusys.
3. **Informação externa do Emusys** → desenho da integração. Pode bloquear a B-6 sem bloquear a B-3, se a carga inicial puder ser feita por cadastro (a decidir).
