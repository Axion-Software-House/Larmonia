# Revisão da área Técnica — 18/09/2026

## Escopo aprovado e aplicado à demonstração
Suporte de funcionamento separado do apoio pedagógico e da conferência administrativa. P-15 mantém o acesso do professor; S-11 reúne abertura e acompanhamento para os demais perfis pelo menu. T-04 recebe os mesmos chamados e permite retorno técnico. Direção acompanha todos; o solicitante complementa, confirma solução ou reabre. Data, autoria, situação e histórico preservados; conflito de versão impede sobrescrever retorno recente. Relatos antigos de P-15 continuam disponíveis e são atribuídos ao contexto demonstrativo do professor quando não possuem autoria.

T-02 possui busca, filtro e paginação; mostra apenas identificação e vínculo administrativo de referência, sem atalhos para registros pedagógicos individuais. T-03 lista a cobertura das nove matrizes; a conferência e aprovação de conteúdo cabem à equipe pedagógica. T-01 declara a integração não conectada. T-04 preserva o plano de recuperação, sem executar backup ou restauração.

## Cobertura de todo o portal e contrato para o desenvolvedor
| Área/fluxo | Acesso ao suporte na demonstração | Diagnóstico real exigido no servidor |
| --- | --- | --- |
| P: aula, rascunho, histórico, mapa e evolução | P-15 e S-11 | Erros de gravação, conflitos, autoria, isolamento por aluno e recuperação de rascunhos |
| P↔C: pedidos, respostas e orientações | S-11 / T-04 | ID correlacionado do pedido, transições, entrega de aviso, tentativas e falhas |
| C: ciclos, Singular, experiências e substituições | S-11 / T-04 | Validação de estado e permissão, capacidade concorrente, histórico e integridade |
| Relatórios e exportações | Categoria específica | Geração de arquivo, aprovação, envio e confirmação de entrega distintos |
| D: auditoria, concessões e configuração | S-11; consulta aos chamados | Sessão autenticada, trilha imutável, permissões e vigência reais |
| A: conferência administrativa | S-11 | Separar erro cadastral de falha de integração; vincular ocorrência administrativa sem copiar dados pedagógicos |
| T-01: Emusys | Indicação explícita de não conectado | Última execução, escopo do lote, contagens, falhas, item afetado, reprocessamento idempotente autorizado |
| T-02: matrículas e vínculos | Diretório de referências locais | IDs externos, vigência, reconciliação sem associação por nome e sem apagar por lote parcial |
| T-03: matrizes | Cobertura e registro de conferência | Artefato por versão, aprovação pedagógica, publicação autorizada, impacto e preservação de registros antigos |
| F: formação e ministrante interno | Categoria Formação MIL | Inscrição, atividade, presença, material, retorno, integração Classroom se aprovada; não incluir convidados externos como usuários |
| S: acesso, conexão e erros | S-11 e pedidos legados | Login/recuperação, expiração, bloqueio, erros de rede e canal externo quando o portal estiver inacessível |
| T-04: continuidade | Chamados e plano de recuperação | Monitoramento, logs restritos, alertas, backup, teste de restauração, retenção e autorização |

## Limites explícitos
- Chamados ficam na mesma sessão do navegador; não há envio real, serviço de notificações, fila multiusuário, monitoramento ou integração ativa.
- requester/acting são contexto demonstrativo. Servidor deve derivar identidade da sessão, filtrar registros por usuário (não apenas perfil) e aplicar autorização em cada operação. O seletor de demonstração não representa controle de acesso.
- Retornos exibidos ao solicitante devem conter somente orientação compartilhável. Logs, rastros de erro, credenciais e conteúdo pedagógico não devem ser copiados para o chamado público.
- Em produção, registrar responsável técnico, severidade/impacto, prazo, correlação e evidência de resolução; auditoria deve guardar cada mudança com autoria confiável.
- Portal indisponível exige canal externo definido pela Direção; não inventar contato. Reprocessamentos e restaurações não devem ser simulados como sucesso real.
- T-01/T-03/T-04 operacionais dependem do desenvolvedor. Portanto a área NÃO está finalizada para produção; esta revisão fecha o percurso demonstrativo e explicita as dependências.
- Validação: renderização React, callbacks reais de formulário e teste de conflito de versão. Homologação em navegador permanece com o desenvolvedor, conforme combinado.
