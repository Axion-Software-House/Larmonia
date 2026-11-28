# Revisão de UI/UX — 14/09/2026

Objetivo: melhorar organização, navegação e consistência desktop/mobile, preservando os fluxos e regras aprovados.

## Ajustes aplicados

- Navegação móvel para todas as áreas existentes, incluindo os perfis sem barra inferior.
- Caminho contextual para retornar à lista, à jornada e à agenda nas telas do professor.
- Marca da barra lateral retorna ao início do perfil atual.
- Estado visual da área atual identificado também para tecnologia assistiva.
- Blocos abertos preservados em atualizações da mesma tela; não se aplica estado de outro aluno.
- Diálogos com Escape, ciclo de foco por teclado e retorno do foco ao elemento anterior.
- Sistema visual compartilhado: azul institucional, superfícies brancas, cores leves por assunto, bordas e espaçamentos consistentes.
- Hierarquia entre títulos, conteúdo, metadados e ações. Status e campos de uso frequente legíveis.
- Botões e entradas com área de toque adequada, colunas reorganizadas e navegação inferior sem encobrir o conteúdo no celular.
- Preferência de redução de movimento respeitada.

## Regras preservadas

Agenda de segunda a sábado; alertas contextualizados; MISA como orientação; evolução IM por referência individual; Base e Formação com matriz do instrumento; participação individual em aulas coletivas; autoria e histórico; substituição com registro próprio; retorno à Coordenação sem encerramento automático; confirmação de experiências pela Coordenação.

## Validação e limites

Todos os scripts do portal, inclusive a camada de UI/UX, foram carregados pela verificação de rotas e fluxos `tools/verify_approved.cjs`. Os testes anteriores de integração e telas P também passaram. O arquivo de UI/UX não altera registros ou regras de domínio.

Não houve teste visual em navegador: o projeto estático não oferece servidor compatível com a prévia supervisionada disponível. A responsividade foi revisada no código; não se declara validação visual em dispositivos reais ou auditoria formal de acessibilidade.

O portal continua sendo uma demonstração com dados fictícios e armazenamento de sessão. A revisão de UI/UX não adiciona autenticação, envio externo ou integração com Emusys.
