# 03 — ORDEM E CRITÉRIOS DE ENTREGA PARA O CLAUDE

## Sequência obrigatória
1. Receber o ZIP completo e inventariar seus oito HTMLs, oito PNGs e as referências do Design System.
2. Confirmar a base funcional atual: commit `6eb53b8` e marcos anteriores no Git, sem publicação.
3. Fazer compatibilidade D-01 Stitch × domínio, e incorporar **somente D-01** + shell comum da Direção + navegação institucional necessária. Não iniciar D-02 automaticamente.
4. Entregar desktop/mobile, mapa de campos, diferenças de domínio, QA e regressão P/C, commit e ZIP independente.
5. Aguardar validação humana. Repetir processo individualmente para D-02, D-03, D-04.

## Aceite por tela
- Desktop 1280 e mobile 390 renderizados do HTML + da implementação atual.
- Conteúdo funcional vem do estado real do protótipo, não da semente do Stitch.
- Nenhum painel exibe métricas inventadas, rankings, diagnóstico clínico ou produtividade individual.
- Mesmo estado e objeto em desktop e mobile; estados vazios adequados.
- Shell visual único: mesma navegação, ícones, cabeçalho, barras e ação Acessar Coordenação em D-01 a D-04.
- O usuário da Direção conserva identidade/autoria ao navegar pelas telas C; não duplicar módulos.
- P/C e D-05 mantêm funcionamento anterior e versões/históricos intactos.
- QA automatizado e de navegação; checagem de regressão visual 1280/390; nenhuma rolagem horizontal; foco/contraste.
- Falha conhecida `qa_p04_06.py` 23/24 documentada sem mascaramento.
- Proteção real de dados não existe: não publicar com dados reais.
- Emitir commit, tag e ZIP reconstruível APENAS depois da implementação aprovada dessa etapa; backups anteriores preservados.

## Bloqueios de produção (não de visualização prototípica)
Autenticação, autorização real por perfil e Jornada, backend, trilha imutável, segredos e dados restritos protegidos, identificadores Emusys, autoria do servidor, testes negativos por URL/API, normas de privacidade.
