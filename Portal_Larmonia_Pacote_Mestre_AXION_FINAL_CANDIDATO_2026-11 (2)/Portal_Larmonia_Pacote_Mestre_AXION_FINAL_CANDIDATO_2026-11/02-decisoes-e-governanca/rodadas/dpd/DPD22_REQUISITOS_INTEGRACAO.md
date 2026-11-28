# D-PD-22 · Requisitos de integração (especificação inicial)

Data: 16/11/2026. Atualiza `PORTAL_EMUSYS_REQUISITOS_INTEGRACAO.md` (adendo 1) com o que foi confirmado. **Não cria endpoints nem presume recursos.**

## 1. Requisitos que decorrem do que foi confirmado

| Id | Requisito | Base confirmada |
| --- | --- | --- |
| IR-01 | O token da escola fica só no servidor, nunca no navegador, com acesso restrito, registro e rotação | Token da escola no cabeçalho `token` (F1) |
| IR-02 | Uso de usuário dedicado "Integrador API", separado dos usuários da escola | Permissão "Integrador API" (F1) |
| IR-03 | Nenhuma consulta ao Emusys a cada abertura de tela: o limite de 60 requisições por minuto por IP impede leitura sob demanda em escala | Limite (F1) |
| IR-04 | Tratamento de HTTP 429 com espera e repetição controlada | F1 |
| IR-05 | Tratamento de `status` diferente de sucesso, com registro de `msg` | F1 |
| IR-06 | Só HTTPS | F1 |
| IR-07 | Se houver webhooks com dados cadastrais, preferir eventos a consultas repetidas (a confirmar, LQ-10) | Existência de webhooks (F1) |
| IR-08 | Monitorar o histórico de chamadas (usuário integrador) como parte da operação | F1 |

## 2. Requisitos mantidos do adendo 1

- Emusys como referência cadastral; o Portal concentra os registros pedagógicos e institucionais (DO-03).
- Nenhum dado restrito do Portal vai ao Emusys.
- Nenhuma conciliação por nome; lote parcial não apaga; reprocessamento não duplica.
- Professor sem acesso aos dados dos responsáveis por essa funcionalidade; nome e telefone para C e D; e-mail só para envio autorizado.
- A existência do dado no Emusys não dispensa finalidade e controles no Portal.

## 3. Consequência do limite de requisições para a arquitetura

Com 60 requisições por minuto, consultar o Emusys a cada tela não é viável. A arquitetura precisará de uma destas formas, a escolher na D-PD-20, depois da resposta do fornecedor:

| Forma | Efeito sobre dados pessoais |
| --- | --- |
| Cópia mínima sincronizada dos dados cadastrais necessários | Há dado armazenado no Portal; exige retenção e atualização |
| Webhooks que mantêm a cópia atualizada | Mesmo efeito, com menos consultas |
| Consulta sob demanda só para ações raras (por exemplo, o telefone do responsável consultado pela C ou D) | Menor armazenamento; compatível com DO-05 |

A recomendação preliminar é combinar a cópia mínima para pessoa, Jornada e vínculo com a consulta sob demanda para os contatos dos responsáveis. Ela depende das respostas LQ-02 a LQ-11.

## 4. Se a API não fornecer os dados cadastrais

| Alternativa | Observação |
| --- | --- |
| Solicitar ao fornecedor os recursos necessários | Prazo e custo desconhecidos |
| Carga inicial por arquivo exportado do Emusys, com atualização controlada | Exige autorização para dados reais e processo de conferência |
| Cadastro mínimo no Portal, com o Emusys como referência conferida | Contraria a intenção de evitar duplicação; só como contingência |

**A escolha é institucional (D-PD-18) e técnica (D-PD-20).** Nenhuma foi feita.
