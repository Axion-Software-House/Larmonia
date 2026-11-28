# D-PD-12 · Contratos funcionais propostos (S1 a S5)

Data: 16/11/2026. Formato de 15 campos de `PORTAL_CONTRATOS_FUNCIONAIS_PLANO.md`. **Propostas para deliberação; nada implementado.** Os pontos marcados "PS" dependem de decisão (D-PD-13).

## CF-S01 · Sinalizar situação

| Campo | Conteúdo |
| --- | --- |
| 1. Funcionalidade | Sinalização de situação que pode exigir tratamento institucional |
| 2. Perfil | Professor |
| 3. Tela | P-06 ou ato próprio (PS-08) |
| 4. Finalidade | Levar à Coordenação uma situação percebida, sem classificá-la |
| 5. Regra normativa | DI-05 ("o Professor sinaliza") |
| 6. Estado inicial | Nenhum; resulta em "Sinalizada" |
| 7. Ações permitidas | Registrar a sinalização com descrição mínima; vincular a pedido e Jornada (PS-08) |
| 8. Transições | Sinalizada → Em avaliação (pela Coordenação) |
| 9. Condições de bloqueio | Professor não escolhe critério S1 a S5; não vê o desdobramento institucional |
| 10. Dados envolvidos | EN-35 (proposta), EN-16, EN-02 |
| 11. Persistência | Registro com autor, data do servidor e Jornada |
| 12. Relações | Coordenação recebe; Direção pode consultar (participação plena) |
| 13. Segurança | Autorização por Jornada (titular ou substituto); trilha |
| 14. Testes de aceitação | AC-S01; TN-S01 |
| 15. Evidências | Execução no servidor com dados fictícios |

## CF-S02 · Avaliar e encaminhar

| Campo | Conteúdo |
| --- | --- |
| 1. Funcionalidade | Avaliação da sinalização e encaminhamento com critério |
| 2. Perfil | Coordenação (a Direção pode atuar pelas funções C, DI-01) |
| 3. Tela | C-03 |
| 4. Finalidade | Decidir se a situação segue no acompanhamento habitual ou vai à Direção |
| 5. Regra normativa | DI-05; DI-02 |
| 6. Estado inicial | Sinalizada |
| 7. Ações permitidas | Registrar a avaliação; encaminhar com critério S1 a S5; manter no acompanhamento habitual |
| 8. Transições | Em avaliação → Encaminhada à Direção; desfecho "acompanhamento habitual" a definir (PS-01) |
| 9. Condições de bloqueio | Quem está em conflito não avalia a própria situação (PS-06) |
| 10. Dados envolvidos | EN-35, EN-17 |
| 11. Persistência | Ato com critério, autor, competência e data |
| 12. Relações | Professor passa a ver "Em acompanhamento institucional" ou comunicação neutra |
| 13. Segurança | Critério e fundamentação restritos (PS-05) |
| 14. Testes de aceitação | AC-S02, AC-S03; TN-S02, TN-S05 |
| 15. Evidências | Idem |

## CF-S03 · Abrir diretamente

| Campo | Conteúdo |
| --- | --- |
| 1. Funcionalidade | Abertura de situação sensível pela Direção |
| 2. Perfil | Direção |
| 3. Tela | D-02 |
| 4. Finalidade | Tratar situação identificada pela Direção sem depender de sinalização |
| 5. Regra normativa | DI-05 ("a Direção pode identificar e abrir diretamente") |
| 6. Estado inicial | Nenhum; resulta em "Aberta pela Direção" |
| 7. Ações permitidas | Abrir com critério; vincular a Jornada ou pedido quando houver |
| 8. Transições | Aberta pela Direção → Em acompanhamento institucional |
| 9. Condições de bloqueio | Nenhuma além da competência |
| 10. Dados envolvidos | EN-35 |
| 11. Persistência | Ato com autor, competência e data |
| 12. Relações | Coordenação conforme PS-04; professor conforme PS-03 |
| 13. Segurança | C2 |
| 14. Testes de aceitação | AC-S01, AC-S06; TN-S03 |
| 15. Evidências | Idem |

## CF-S04 · Decidir

| Campo | Conteúdo |
| --- | --- |
| 1. Funcionalidade | Decisão institucional da situação |
| 2. Perfil | Direção |
| 3. Tela | D-02 |
| 4. Finalidade | Responder institucionalmente à situação |
| 5. Regra normativa | DI-05; DI-02 (decisão versionada, fundamentação restrita, decisão compartilhável, encaminhamento à Coordenação quando houver providência) |
| 6. Estado inicial | Encaminhada à Direção, Aberta pela Direção ou Em acompanhamento institucional |
| 7. Ações permitidas | Registrar decisão (nova versão); gerar encaminhamento com providência (DI-02); orientar o professor ("Orientação da Direção", DI-03) |
| 8. Transições | → Decidida |
| 9. Condições de bloqueio | S5: concessão segue DI-07 (PS-07) |
| 10. Dados envolvidos | EN-35, EN-20, EN-18 |
| 11. Persistência | Versões com `previous`; data do servidor |
| 12. Relações | Coordenação recebe encaminhamento; professor recebe só a parte compartilhável |
| 13. Segurança | Fundamentação C2 exclusiva da Direção |
| 14. Testes de aceitação | AC-S02, AC-S04; TN-S02, TN-S04 |
| 15. Evidências | Idem |

## CF-S05 · Encerrar institucionalmente

| Campo | Conteúdo |
| --- | --- |
| 1. Funcionalidade | Encerramento institucional |
| 2. Perfil | Direção |
| 3. Tela | D-02 |
| 4. Finalidade | Concluir o tratamento institucional preservando o histórico |
| 5. Regra normativa | DI-05 ("a Direção responde pela decisão e pelo encerramento institucional") |
| 6. Estado inicial | Decidida |
| 7. Ações permitidas | Encerrar com registro |
| 8. Transições | Decidida → Encerrada institucionalmente; reabertura: PS-01 |
| 9. Condições de bloqueio | Nada se apaga |
| 10. Dados envolvidos | EN-35 |
| 11. Persistência | Ato com autor e data |
| 12. Relações | Marca ao professor é retirada conforme PS-02 e PS-03 |
| 13. Segurança | Trilha |
| 14. Testes de aceitação | AC-S04; TN-S04 |
| 15. Evidências | Idem |

## CF-S06 · Visibilidade ao professor

| Campo | Conteúdo |
| --- | --- |
| 1. Funcionalidade | "Em acompanhamento institucional" e comunicação neutra |
| 2. Perfil | Professor |
| 3. Tela | P-06, P-12 (e P-01, P-11 onde o pedido aparece) |
| 4. Finalidade | Informar sem expor |
| 5. Regra normativa | DI-05 |
| 6. Estado inicial | Encaminhada ou aberta |
| 7. Ações permitidas | Consultar a marca; continuar o acompanhamento pedagógico; responder orientações |
| 8. Transições | Nenhuma pelo professor |
| 9. Condições de bloqueio | Nunca mostrar critério, fundamentação, justificativa nem discussões |
| 10. Dados envolvidos | Marca derivada de EN-35 |
| 11. Persistência | Nenhuma própria |
| 12. Relações | Orientações preservam origem e autoria (DI-03) |
| 13. Segurança | Testes de inferência por estados, contagens e ausência de resposta |
| 14. Testes de aceitação | AC-S05; TN-S01, TN-S06 |
| 15. Evidências | Idem |
