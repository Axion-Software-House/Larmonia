# Incorporação das telas P finais do Stitch — P-13, P-14 e P-15

Data: 27/09/2026. Situação: **P-13 e P-14 incorporadas e APROVADAS (congeladas). P-15 funcionalmente aprovada; refinamento de densidade de "Vínculos na Larmonia" aplicado (item 9), aguardando revisão.** É uma incorporação parcial: as diferenças que restaram estão no item 7. P-16, P-18 e P-19 não foram alteradas.

## 1. Estado oficial e base

- **Decisão oficial (Direção, 27/09/2026):** P-01 a P-12 estão incorporadas, revisadas e **APROVADAS**, e ficam **congeladas**.
  - Aprovadas: P-01, P-02, P-05, P-06, P-07 e P-11.
  - Refinadas e aprovadas: P-03, P-04, P-08, P-09, P-10 e P-12.
- **Base:** `Portal_Larmonia_P10_P12_Refino_2026-09-27.zip`, commit `993f114`.
  - HEAD inicial: `12a157f`. Sobre a base, só há dois commits de registro: `ad6cb4b`, a aprovação de P-10 a P-12 na documentação, e `12a157f`, a descrição do protótipo.
  - Árvore limpa.
- **Referências (Parte 03):**
  - `p13_linha_do_tempo_do_aluno` e `p13_linha_do_tempo_do_aluno_desktop`
  - `p14_informar_inconsist_ncia` e `p14_informar_inconsist_ncia_desktop`
  - `p15_perfil_e_suporte` e `p15_perfil_e_suporte_desktop`
- **P-13 oficial:** "Linha do Tempo do Aluno", **perfil Professor**. A versão antiga "Linha do Tempo da Coordenação" foi descartada e não foi propagada. A lista da Coordenação (C-05) continua com o componente `JourneyHistory`, sem alteração.

## 2. Arquivos

- **Novos:**
  - `features/professor/timeline-view.tsx` (P-13)
  - `features/professor/issue-view.tsx` (P-14)
  - `features/professor/profile-view.tsx` (P-15)
  - `styles/p13-p15.css`
  - este documento
- **Alterados:**
  - `templates/screen-page.tsx`: P-13 a P-15 usam as novas telas e têm título próprio.
  - `features/professor/records.tsx`: saíram as versões antigas de `IssueRecord` e `ProfileRecord`, com o mesmo registro e os mesmos campos.
  - `organisms/record-form.tsx`: nova prop opcional `preview`, só na variante Stitch e sem efeito nas outras telas.
  - `app/layout.tsx` e `prototipo/entry.tsx`: importam o CSS novo.

## 3. P-13 — Linha do Tempo do Aluno

- **Uma Jornada por vez:** a da rota (`j`).
  - Outras Jornadas da mesma pessoa só aparecem num seletor quando também pertencem ao professor.
  - A Helena · Canto é de outro docente e não aparece.
  - Nenhuma modalidade é misturada.
- **Fontes:** as mesmas da lista anterior, sem categorias novas.
  - Aulas (inclusive substituição), Momento Atual (versões), pedidos de apoio e orientações.
  - Mapa de nivelamento (versões), relatório semestral (versões), evolução individual (P-16) e experiências.
  - Os filtros são os mesmos sete tipos de antes, e só aparecem os que têm eventos.
- **Evento:** o resumo fica visível e os detalhes abrem sob demanda.
  - Visíveis: tipo, data, autoria com papel, título ou foco, resumo útil, estado pertinente, continuidade (aulas) e a ação para o fluxo de origem.
  - Os detalhes começam recolhidos.
- **Autoria:**
  - Professor titular: regra `teacherOf`.
  - Docente substituto: o registro de `approved.substitution` continua ligado ao titular na mesma Jornada.
  - Coordenação.
- **Versões:**
  - Momento Atual: "Ver versão anterior", com a versão real anterior.
  - Aulas: "Versões e correções", quando há correção.
  - Não há comparação fictícia.
- **Nivelamento:** mostra só as dimensões oficiais (Conteúdo Musical e Conteúdo Técnico), com a contagem por estado já usada na P-08. Sem nível geral, média ou percentual.
- **Relatório:** estado real (por exemplo, "Devolvido para ajuste"), pedido da Coordenação e decisões. A elaboração continua na P-09.
- **Orientação:** síntese e histórico do acompanhamento. A resposta fica na P-12 (`?s=`, mesmo caso) ou na P-06.
- **Volume grande:**
  - Mostra 12 eventos por vez, com "Carregar eventos anteriores".
  - Agrupa por mês e filtra por semestre (a partir das datas reais).
  - Guarda tipo, período e quantidade carregada no rascunho `timeline:<j>`.
  - Ao voltar do fluxo de origem, a posição da lista é restaurada.
- **Sem:** formulário, edição, Notas Pedagógicas, nota privada, feed ou painel.

## 4. P-14 — Informar Inconsistência

- **Regra central:** o Professor **informa** e não corrige a origem. O texto da tela diz que a correção é feita na origem administrativa, e não há nenhum campo de cadastro, matrícula ou agenda para editar.
- **Contexto:**
  - A partir da Jornada, o aluno já vem identificado, com o professor responsável.
  - O nome só é pedido para "Aluno não aparece" ou quando não há Jornada. Os outros tipos gravam o nome da Jornada.
- **Tipos:** os cinco da base (Horário, Modalidade, Professor vinculado, Situação da matrícula, Aluno não aparece).
- **Campos:** data relacionada (opcional) e descrição objetiva (obrigatória).
- **Revisão:**
  - Um resumo em tempo real mostra aluno, assunto e destino (Equipe administrativa).
  - A conferência antes do envio (diálogo) continua existindo.
- **Registro:** o mesmo da base: `id`, pessoa, autor, destino "Equipe administrativa" e estado "Aguardando conferência".
  - O número exibido é o início do identificador real.
- **Acompanhamento:** estados reais do fluxo C-10/A-01, devolutiva da Coordenação, destino e histórico (sob demanda). As sinalizações anteriores ficam recolhidas.
- **Sem:** prazo ou SLA. A tela se distingue do Pedido de Apoio (P-06) e do suporte técnico (P-15).

## 5. P-15 — Perfil e Suporte

- **Conta:** nome (definido pela instituição), perfil de acesso e foto opcional, com a mesma validação da base (JPG, PNG ou WebP, até 2 MB).
- **Vínculos:** derivados da carteira real.
  - Modalidades, núcleos e número de Jornadas.
  - Substituições autorizadas, quando há transição da Coordenação para o professor.
  - Somente leitura.
- **Avisos:** as **duas** preferências da base ("Novidades do mural" e "Lembretes de formações e encontros"), em interruptores, com o mesmo rascunho (`profile-preferences`) e o mesmo registro.
- **Suporte técnico:**
  - Aviso da distinção entre Pedido de Apoio, Informar inconsistência e suporte técnico.
  - O mesmo fluxo de chamados, recolhido em "Solicitar suporte técnico".
  - O painel abre sozinho quando há chamado aguardando o professor ou um chamado selecionado.
- **Encerrar sessão:**
  - Sem rascunhos em andamento, leva à tela de acesso (S-01).
  - Com rascunhos (mesmas chaves da P-11), lista os rascunhos e oferece "Continuar no Portal" (P-11, Rascunhos) ou "Sair mesmo assim".
  - Nenhum rascunho é apagado.
- **Sem:** senha, tema, idioma, canais de notificação, instalação PWA, dispositivos ou administração.

## 6. Navegação

- P-03 → P-13 → fluxo de origem → P-13, com filtro, período e posição preservados.
- P-13 → P-12 (mesmo caso) → P-13.
- P-03 → P-14 → P-03.
- P-15 → Encerrar sessão → S-01.
- P-15 → Continuar no Portal → P-11.

## 7. Diferenças remanescentes

**Sem fonte real na base (não implementado):**

1. P-13:
   - período nomeado "Segundo semestre / 2026" com o carregamento "Carregar eventos do 1º semestre" (aqui: filtro por semestre das datas reais e carregamento de 12 em 12);
   - "Compartilhado com";
   - "Recital: 24 Outubro";
   - "Entregue à família em …" (aparece só se o estado existir);
   - "Trocar" Jornada (aparece só quando há outra Jornada acessível).
2. P-14:
   - "Horário de referência" (não é campo da base);
   - protocolo "INC-2026-0142" (usa o identificador real);
   - "Alterar estudante" (a P-14 parte da Jornada);
   - "Ver arquivo completo".
3. P-15:
   - e-mail institucional e "Função cadastrada" (não existem na base);
   - "Atualizações relevantes da Jornada" e "Comunicações institucionais obrigatórias" (não são preferências da base);
   - "Dispositivo atual / sessão iniciada";
   - "Salvaguarda de registros – Demonstração" (substituída pelo aviso real de rascunhos ao encerrar a sessão).
4. P-15: o catálogo antigo cita foto de até 5 MB, mas o código vigente valida 2 MB. Mantida a regra do código.

**Diferenças visuais escolhidas:**

5. Duas colunas a partir de 1200 px na P-14 e na P-15, como nas telas anteriores.
6. No celular, os links de origem da P-13 usam rótulos curtos ("Abrir P-12", "Ver registro").

## 8. Testes

- `npm run typecheck`, `npm run build`, `npm test`, `npm run test:legacy`: ok.
  - Os contratos de P-14 (`issue:`, devolutiva e "Encerrada") e P-15 (`technical-new:professor`, `tech-reply`) continuam valendo.
  - O projeto não tem ESLint. `prettier --check` nos arquivos alterados: ok.
- Navegador (Playwright), `qa_p13_15.py`, 51 de 51 verificações:
  - **P-13 (23):**
    - Jornada única, eventos e autoria (titular e substituto);
    - detalhes sob demanda, versões, mapa sem nível geral e relatório sem edição;
    - filtro por tipo e rascunho;
    - P-12 (mesmo caso) e volta com a posição preservada;
    - carregamento progressivo (12/24/39), meses e filtro de semestre;
    - sem Notas.
  - **P-14 (14):**
    - contexto da Jornada, tipos reais e nome só quando necessário;
    - descrição obrigatória e revisão do encaminhamento;
    - conferência antes do envio e registro com estado e destino;
    - devolutiva exibida;
    - sem edição da origem, distinta da P-06.
  - **P-15 (13):**
    - conta, vínculos e duas preferências salvas e persistidas;
    - nenhuma configuração inventada;
    - suporte técnico com chamado criado;
    - saída para S-01, aviso de rascunho e P-11.
  - Mais uma verificação de ausência de erros na página.
- Regressão dos blocos anteriores:
  - P-10 a P-12: 31 de 31.
  - P-07 a P-09: 33 de 33.
  - P-04 a P-06: 23 de 24. A falha é a mesma diferença de maiúsculas no próprio teste, já conhecida.
- Larguras 360, 390, 768, 900, 1024, 1200, 1280 e 1440: sem rolagem horizontal. A fileira de filtros rola dentro de si mesma.
- Regressão pixel a pixel contra `12a157f`, em 390 e 1280: idênticas.
  - P-01 a P-12, com as variantes da P-03, P-04, P-06 e P-10
  - P-16, P-18, P-19, S-01
  - C-01, C-03, C-05, C-07, C-08, C-10, C-14

## 9. Refinamento da P-15: densidade dos vínculos

27/09/2026. A Direção aprovou P-13 e P-14 e aprovou a P-15 funcionalmente, com ajuste pedido só na densidade de "Vínculos na Larmonia". Sem redesign e sem alteração de domínio, dados, permissões ou navegação. P-01 a P-14 não foram tocadas.

- **Estado inicial:** síntese compacta em grade 2×2, com Modalidades · n, Núcleos · n, Jornadas na carteira · n e Substituições autorizadas · n (a última só quando existe transição real).
- **Sob demanda:** "Ver detalhes dos vínculos" mostra as listas reais completas de modalidades, núcleos, quantidade de Jornadas e substituições autorizadas (tipo e Jornada). Nenhum dado removido, sem edição de vínculos.
- "Consultar Meus alunos" fica na mesma linha do botão de detalhes.
- **Sem alteração:** Minha conta, foto, preferências, suporte técnico, sessão, logout e aviso de rascunhos.
- **Alturas da P-15:**

  | Largura | Antes | Depois |
  |---|---|---|
  | 390 | 2093 px | 1925 px |
  | 1280 | 1625 px | 1337 px |

- **Validação:**
  - typecheck, build, `npm test`, `npm run test:legacy` e `prettier --check`: ok.
  - `qa_p13_15.py`: 53 de 53, com três verificações novas: síntese de 4 itens, detalhes recolhidos no início e listas reais completas ao expandir.
  - P-10 a P-12: 31 de 31. P-07 a P-09: 33 de 33.
  - Larguras 360 a 1440: sem rolagem horizontal.
- **Regressão pixel a pixel contra `516f1ba`, em 390 e 1280:** idênticas, também com dados de teste na P-13 e na P-14.
  - P-01 a P-14, com as variantes
  - P-16, S-01
  - Só a P-15 mudou, como esperado.

## 10. Aprovação final

27/09/2026: a Direção aprovou P-13 e P-14 (incorporadas) e P-15 (incorporada e refinada). As três ficam **congeladas**, sobre o commit `c787cbb`. Com isso, P-01 a P-15 estão incorporadas, aprovadas e congeladas. O próximo bloco (P-16 em diante) começa a partir desta base.
