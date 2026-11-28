# Referências normativas e fontes consultadas

Data: 16/11/2026. Os pacotes anteriores ficam preservados como histórico e **não estão duplicados** aqui.

## 1. Pacotes de base (hashes e manifestos conferidos)

| Pacote | SHA-256 |
| --- | --- |
| `Portal_Larmonia_DPD16_Continuidade_Plano_Diretor_V1_2026-11.zip` | `1da48a1206c5e51d5eb5599201bbb673f1e252fbab5d3e3a8304029c3f0452d5` |
| `Portal_Larmonia_DPD16_Protecao_Dados_Planejamento_2026-11.zip` | `567e9b70a1c86b86a55f624704e0951f435c90b037f81813f87fcf9a1b2e377e` |
| `Portal_Larmonia_DPD17_Criterios_Homologacao_Consolidados_2026-11.zip` | `00b1197aafd5561c0b19eef9993857f8cfe9ada1b10fef3ed9538779d661fdf6` |
| `Portal_Larmonia_Fase_0_Decisoes_Fundamentais_2026-11.zip` | `81e83d5853aa6e68ee32ebaa83f57fb38b8561fd2cff8e732d98f22172724b40` |
| `Portal_Larmonia_Plano_Diretor_Proxima_Fase_2026-11.zip` | `d131dbb1cba10fbf59997662bfc1c44fd441e98a1979c5f9f72c36330ee155e0` |
| `Portal_Larmonia_B2_8_Encerramento_Administrativo_2026-11.zip` (Governança v1.1) | `c9cf1cb931e8d6c783e218cb50a3638a1d0132f9925515629eebd7d9ee7fd9c3` |

## 2. Normas

Governança Oficial v1.1 (DI-01 a DI-10, seções 14, 15, 17 e 18); Matriz de visibilidade v1.1; Requisitos de backend v1.1; MIL e decisões MIL-01 a MIL-12 (MIL-11, RB-MIL-5); DEC-01 a DEC-04; DH-01 a DH-08; CN-01 e CN-02; DO-01 a DO-08.

## 3. Fonte funcional (só leitura)

Branch `etapa-b2`, commit `71796a1`, tags `etapa-b2-b27-2026-11-15` e `etapa-b2-b28-2026-11-15`; árvore limpa. Arquivos citados: `src/data/screen-catalog.json`, `src/domain/models.ts`, `src/domain/records.ts`, `src/domain/mural.ts`, `src/domain/institutional-overview.ts`, `src/domain/responsibility.ts`, `src/features/institutional/direction-sensitive.tsx`, `src/features/coordenacao/teachers-view.tsx`, `src/components/templates/portal-shell.tsx`, `tools/verify_titularity.cjs`; roteiro `qa_titularidade.py` (pacote B2.8, `qa-navegador/`).

## 4. Fontes externas (documentação pública do Emusys, consultada em 16/11/2026)

| Id | Fonte | Endereço |
| --- | --- | --- |
| F1 | Introdução à API Emusys (GitBook oficial) | https://emusys.gitbook.io/emusys/api-emusys |
| F2 | Termos de uso da plataforma Emusys | https://emusys.com.br/politica_de_privacidade/termos_de_uso.html |
| F3 | Manual do sistema: Turmas | https://emusys.gitbook.io/emusys/menus/escola/turmas.md |
| F4 | Manual do sistema: Como adicionar um responsável para o aluno | https://emusys.gitbook.io/emusys/menus/tutoriais/matriculas-alunos/cadastro/como-adicionar-um-responsavel-para-o-aluno.md |
| F5 | Manual do sistema: Como trocar o aluno de turma | https://emusys.gitbook.io/emusys/menus/tutoriais/matriculas-alunos/matricula/como-trocar-o-aluno-de-turma.md |
| F6 | Índice da documentação (llms.txt) | https://emusys.gitbook.io/emusys/llms.txt |
