# Plano Diretor · Estratégia de testes e homologação

Data: 16/11/2026.

## 1. Marcos distintos (não equivalentes)

| Marco | O que valida | Quem aceita | Situação atual |
| --- | --- | --- | --- |
| **Validação funcional do protótipo** | Regras, fluxos, estados, autoria e apresentação, com dados fictícios | Direção, a partir de parecer técnico | **Feita** na B2.8 (parecer B, com ressalvas) |
| **Validação da implementação operacional** | Que a plataforma reproduz o comportamento aprovado, com persistência real | Equipe técnica, com parecer à Direção | Não iniciada |
| **Homologação institucional** | Coerência com Governança, MIL, decisões e identidade, na plataforma | Direção | Não iniciada (a do protótipo está pendente de definição; ver decisão D-PD-17) |
| **Homologação de segurança** | Autenticação, autorização, proteção de dados, trilha, backup e recuperação | Direção, com parecer técnico e, se possível, avaliação independente | Não iniciada |
| **Autorização de produção** | Decisão de operar com dados reais | Direção | Não iniciada |

Um marco não substitui outro. A aprovação de testes automatizados não equivale a nenhum desses marcos (autorização B2.8, seção 2).

## 2. Aproveitamento dos testes existentes

| Conjunto | Hoje | Na plataforma |
| --- | --- | --- |
| Testes de domínio (145, `tests/*.test.ts`) | Regras puras em TypeScript | **Especificação executável.** Mantidos para as regras que continuarem no mesmo código; reescritos como testes do servidor se a regra mudar de lugar, com os mesmos casos e expectativas |
| Verificações `verify_*` (17) e legadas (4 grupos) | Integridade do build estático e da navegação | Parte se aplica à interface; parte perde sentido se a exportação estática for abandonada; revisão caso a caso |
| QA de navegador (78 roteiros, 31 sementes) | Playwright semeando a sessão do navegador | **Critérios de aceite funcionais** (Requisitos, seção 7); adaptar a semeadura para um ambiente de teste do servidor; manter as asserções sobre o registro gravado |
| Integração P + C + D (101 verificações) | Fluxos entre perfis | Base dos testes de ponta a ponta com usuários de teste autenticados |
| Acessibilidade (axe, suítes `a11y_*`) | Automatizada | Mantida; acrescentar **avaliação manual** com tecnologia assistiva (nunca executada) |
| Regressão visual (pixel a pixel) | Contra o marco anterior e contra `e099e59` | Mantida, comparando a plataforma com o protótipo aprovado; diferenças só V1 |

## 3. Testes novos necessários

| Tipo | Objetivo | Origem do requisito |
| --- | --- | --- |
| Permissões reais (testes negativos) | P → telas C e D; C → competências exclusivas da Direção; D → planejamento privado; D → categoria D sem finalidade; por endereço, API, exportação e busca | Requisitos, seção 3, item 8 |
| Persistência | Gravação, leitura, versões e integridade referencial | Governança, seção 16 |
| Concorrência | Gravação simultânea; conflito de versão | Requisitos; S-09 |
| Imutabilidade e trilha | Nenhuma alteração de registro auditado; autor e carimbo do servidor | DI-10 |
| Segurança | Sessão, transporte, armazenamento, exportações | DI-08; B28-EXP |
| Recuperação | Restauração de backup em ambiente separado | Governança, seção 16 |
| Integração Emusys | Contrato, falhas, divergência de identificadores | Fase 6 |
| Operacionais | Desempenho com volume representativo; monitoramento | Fase 7 |
| Situações sensíveis | Fluxos S1 a S5; testes negativos de inferência ao professor | Fase 2 |

## 4. Regras de execução (herdadas da B2)

- Uma execução interrompida não equivale a aprovação.
- Falha ambiental: corrigir só o ambiente e repetir. Falha funcional: registrar e interromper a homologação correspondente.
- Testes históricos só mudam com autorização.
- Dados sempre fictícios até a autorização de dados reais.
- Testes reutilizados e testes reexecutados são declarados como tais.
