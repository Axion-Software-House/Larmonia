# D-PD-20 · Etapa 4 · Integração Emusys: estimativas condicionadas (E5)

Data: 17/11/2026. **Respostas do fornecedor pendentes; nenhuma chamada à API.** Só capacidades documentadas publicamente foram consideradas. Valor-hora: R$ 110 a 170.

## 1. Blocos

| Bloco | Conteúdo | Resposta favorável | Resposta desfavorável | Faixa |
| --- | --- | --- | --- | --- |
| **A · Estrutura básica** | Cliente técnico, token no cofre, agendador, paginação por cursor, limitador, falhas e retomada, simulador da documentação pública | 40 h | 64 h | 40 a 64 h (R$ 4.400 a 10.880) |
| **B · Correspondência de identificadores** | Pessoas, matrículas, profissionais, instrumentos e Jornadas | 24 h: identificadores únicos e estáveis; instrumento claro (perguntas 1 a 3) | 64 h: identificadores diferentes por recurso; regra de vínculo assistida e conferência manual | 24 a 64 h (R$ 2.640 a 10.880) |
| **C · Sincronização e conciliação** | Detecção de mudanças, histórico, divergências, atualização das referências | 40 h: consulta incremental ou webhooks; histórico disponível (perguntas 5 a 8) | 96 h: só releitura completa; sem histórico; comparação própria e titularidade inicial manual | 40 a 96 h (R$ 4.400 a 16.320) |
| **D · Homologação futura** | Testes em ambiente autorizado, dados adequados, validação operacional | 24 h: ambiente de testes do fornecedor (pergunta 13) | 56 h: sem ambiente de testes; plano de validação específico, autorizado e controlado | 24 a 56 h (R$ 2.640 a 9.520) |
| **Total** | | **128 h (R$ 14.080)** | **280 h (R$ 47.600)** | |

## 2. Custos recorrentes condicionados

| Condição | Efeito |
| --- | --- |
| Limite de 60/min por IP (pergunta 12) | IN-1: IP fixo ≈ R$ 580/mês ou VPS pequena para o conector (≈ R$ 60/mês); IN-2: nenhum |
| Volume de aulas alto | Mais tempo de sincronização; sem custo de serviço relevante |
| Token com escrita (pergunta 11) | Sem custo direto; risco residual (controles no código e auditoria) |
| Mudanças na API | Manutenção: 2 a 8 h por mudança relevante [Estimativa] |

## 3. Sem integração

Se as respostas demorarem muito, a V1.0 **não fica impedida tecnicamente**: o cadastro de referência pode ser mantido no Portal por procedimento controlado. Isso **contraria a diretriz de que o Emusys é a referência administrativa**, então exigiria decisão expressa da Direção. Não é recomendado como caminho padrão.
