# MMA-01B · Mapa documental · Visão geral

Data: 23/11/2026. Base: `Portal_Larmonia_Pacote_Mestre_AXION_FINAL_CANDIDATO_2026-11` (ramo `fase1-fundacoes`, commit `29ae7e3`). Instrumento de leitura: não altera o Portal, não cria regra e não declara a V1.0 operacional. Em divergência, vale o documento citado.

## 1. Estado real

A V1.0 existe só como protótipo no navegador. Nenhuma funcionalidade da V1.0 está implementada operacionalmente. A F1.2 está entregue e tecnicamente pendente de validação da AXION; a F1.3 não está autorizada; a homologação não foi declarada (Documento Mestre v5, seção 3).

## 2. Áreas

| Área | Telas da V1.0 | Verdes | Amarelas | Arquivo |
| --- | --- | --- | --- | --- |
| Professor | P-01 a P-16, P-18, P-19 (18 telas; P-17 sem tela própria, fora da V1.0) | 9 | 9 | 02-TELAS-PROFESSOR.md |
| Coordenação | C-01 a C-14 | 6 | 8 | 03-TELAS-COORDENACAO.md |
| Direção | D-01 a D-04 (D-05 fora da V1.0) | 2 | 2 | 04-TELAS-DIRECAO.md |
| Compartilhadas | S-01 a S-10 |  | 10 | 05-TELAS-COMPARTILHADAS.md |
| Fora da V1.0 | 19 telas fora e a S-11 não inventariada | Não se aplica | Não se aplica | 06-TELAS-FORA-DA-V1.md |

Totais documentais (E9 v1.6, conferidos): 17 verdes, 29 amarelas, 0 vermelhas, 19 fora da V1.0. Cor = completude documental, não implementação.

## 3. Acesso

S-01 (Acesso ao Portal) e S-04 (Recuperar acesso). As referências visuais A01 a A03 **não foram localizadas** no pacote nem nas fontes (VIS v1.6, VT-09). A AXION verifica, recupera se existirem ou reconstrói identificando expressamente a reconstrução.

## 4. Serviços compartilhados (sem tela própria)

| Serviço | Base | Cor documental | Implementação |
| --- | --- | --- | --- |
| Política central de acesso (perfil, competência, núcleo, Jornada, período, categoria, concessão, designação, impedimento) | DI-08 (proposta), D14-1 a D14-4, GOV-03, RQ-29, RQ-30 | AMARELO (reclassificado) | Não implementada (F1.4) |
| Identidade AU-1, MFA, LF-01B | F1.1, D2, D5, CF-08 | VERDE | Não implementada (F1.3) |
| Identificação opcional nas respostas da Direção | GOV-06 | VERDE | Não implementada |
| Auditoria referencial, registro de leitura restrita | EN-32, EN-33, DV-02 | VERDE | Estrutura na F1.2 (validação pendente) |
| Versionamento, idempotência, tempo do servidor | Contratos E2 da Etapa 3 | VERDE | Operação de referência na F1.2 |
| Núcleos de formação e atribuições | GOV-03, D-PD-25, CF-04, D3, D7 (PROC-01) | AMARELO (reclassificado) | Estrutura na F1.2; fila compartilhada e procedimento não implementados |
| Configurações institucionais no servidor | PDV-06 A | VERDE | Não implementada |
| Exportações restritas | D-PD-15 A | VERDE | Protótipo exporta CSV do Recital sem verificação no servidor |
| Contatos dos responsáveis | PDV-03 A | AMARELO (Emusys) | Não implementada |
| Conector Emusys somente leitura e conciliação | D-PD-18 A, D-PD-22 | AMARELO (respostas do fornecedor) | Não implementado |
| Histórico de Ocorrências Institucionais (D-02) | HOI; 3.3; CF-01/02 (B) | AMARELO (reclassificado) | Não implementado |
| Impedimento simultâneo das diretoras | 3.5; PS-06 | AMARELO (reclassificado) | Não implementado |
| Disponibilidade e confirmação nos Encontros | D2 | AMARELO (reclassificado) | Não implementado (protótipo usa calendário fixo) |
| [Substituído] Vínculo do professor especializado | D4 | AMARELO (reclassificado) | Não implementado |
| Edições do Recital | D5 | AMARELO (reclassificado) | Não implementado (edição fixa no protótipo) |
| Cópias, restauração, monitoramento | RPO 1 h, RTO 4 h (metas) | AMARELO (infraestrutura a escolher) | Não implementados |

Fonte: E3 v1.2 (serviços), reclassificações do E3 v1.3 e v1.4. O vínculo do professor especializado foi substituído (Nível 3 com troca pela C-14; CT-08).

## 5. Serviços e regras

23 contratos funcionais (CT v1.6: CT-01 a CT-21, PROC-01, INT-01; CT-08 substituído); 62 operações de escrita do protótipo (ESC-01 a ESC-62); 19 operações propostas nos contratos (ESC-63 a ESC-84, sem ESC-67, ESC-68 e ESC-69, retiradas). Contratos das 42 operações originais: `rodadas/r11` e `rodadas/fase0/F6`.

## 6. Banco de dados

Modelo lógico EN-01 a EN-38 (r11); propostas EN-39 Núcleo de formação, EN-40 Disponibilidade e confirmação em Encontro, EN-41 Edição do Recital (a confirmar pela AXION); EN-42 retirada. Persistência atual: 8 modelos e 2 migrações da F1.2, não validados pelo Prisma no ambiente isolado. Detalhe em `05-ARQUITETURA`.

## 7. Emusys

Integração somente leitura (INT-01) **não implementada**. Detalhe e limitações em `05-ARQUITETURA/ARQUITETURA_A+C_E_EMUSYS.md`.

## 8. Menus laterais do protótipo

- **Professor:** P-01 Início, P-02 Meus alunos, P-18 Agenda, P-11 Pendências, P-12 Orientações, F-01 Formação MIL, P-15 Perfil e suporte
- **Coordenação:** C-01 Visão Geral, C-02 Central, C-04 Professores, C-05 Alunos, C-06 Ciclos, C-07 Relatórios, C-08 Nivelamentos, C-09 Experiências, C-10 Inconsistências, C-11 Núcleo Singular, C-12 Recital, C-13 Encontros e Sessões, C-14 Trocas e Substituições
- **Direção:** D-01 a D-05 (D-05 no menu, sem incorporação visual).

Fonte: `codigo/src/components/templates/portal-shell.tsx`.
