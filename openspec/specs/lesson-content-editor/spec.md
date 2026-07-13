## Purpose

Editor de conteúdo de aulas usado pelo professor, com preview de Markdown lado a lado em tempo real, barra de ferramentas de formatação (incluindo embed de vídeo do YouTube e equações matemáticas via KaTeX), e adaptação para uso em viewports estreitas.

## Requirements

### Requirement: Preview de Markdown em tempo real
O editor de `Lesson.content` SHALL exibir, lado a lado com o campo de edição de texto, um preview renderizado do Markdown que é atualizado a cada alteração do texto, sem exigir uma ação explícita de "visualizar". O preview SHALL usar o mesmo componente de renderização usado na tela de aula do aluno, de forma que o que o professor vê no preview seja exatamente o que o aluno verá ao salvar.

#### Scenario: Digitar atualiza o preview imediatamente
- **WHEN** o professor digita `**importante**` no campo de edição
- **THEN** o preview exibe "importante" em negrito sem necessidade de recarregar ou clicar em qualquer botão

#### Scenario: Preview idêntico ao render final da aula
- **WHEN** o professor salva uma aula cujo `content` foi validado no preview do editor
- **THEN** a tela de aula do aluno renderiza esse `content` de forma visualmente idêntica ao que era exibido no preview

### Requirement: Barra de ferramentas de formatação
O editor SHALL oferecer botões que inserem ou envolvem o texto selecionado com a sintaxe Markdown correspondente para: negrito (`**texto**`), itálico (`*texto*`), código inline (`` `texto` ``), bloco de código (` ```\ntexto\n``` `), tabela (snippet de tabela Markdown com cabeçalho), e embed de vídeo do YouTube (`[youtube_video](<url>)`).

#### Scenario: Botão de negrito envolve o texto selecionado
- **WHEN** o professor seleciona um trecho de texto e clica no botão de negrito
- **THEN** o trecho selecionado passa a estar envolvido por `**` no campo de edição

#### Scenario: Botão de YouTube insere a notação com um placeholder de URL
- **WHEN** o professor clica no botão de inserir vídeo do YouTube sem texto selecionado
- **THEN** o snippet `[youtube_video](<url>)` (ou equivalente com placeholder editável) é inserido na posição do cursor

#### Scenario: Botão de tabela insere um snippet editável
- **WHEN** o professor clica no botão de tabela
- **THEN** um snippet de tabela Markdown com pelo menos duas colunas e uma linha de dados é inserido na posição do cursor, pronto para ser editado

### Requirement: Suporte a equações matemáticas no editor
A barra de ferramentas SHALL incluir um botão que insere o delimitador de equação em bloco (`$$...$$`) na posição do cursor, e o preview SHALL renderizar tanto equações inline (`$...$`) quanto em bloco (`$$...$$`) via KaTeX.

#### Scenario: Equação em bloco é renderizada no preview
- **WHEN** o campo de edição contém `$$E = mc^2$$`
- **THEN** o preview exibe a equação renderizada visualmente, não o texto literal `$$E = mc^2$$`

#### Scenario: Equação inválida não quebra o preview
- **WHEN** o campo de edição contém uma expressão LaTeX malformada entre `$...$`
- **THEN** o preview exibe um indicador de erro pontual na equação, sem impedir a renderização do restante do conteúdo

### Requirement: Editor utilizável em mobile
Quando a viewport for estreita o suficiente para não caber editor e preview lado a lado, o sistema SHALL oferecer um alternador (abas ou botão) entre o modo "Editar" e o modo "Visualizar", em vez de esconder um dos dois painéis permanentemente.

#### Scenario: Alternar entre editar e visualizar em viewport estreita
- **WHEN** o professor está em uma viewport abaixo do breakpoint de split-pane e alterna para "Visualizar"
- **THEN** o preview renderizado ocupa a tela no lugar do campo de edição, e o professor consegue voltar para "Editar" a qualquer momento

### Requirement: Seletor de tipo de aula
O editor de aula SHALL oferecer um controle explícito para escolher o `type` da aula (Conteúdo / Mídia). Alternar para "Mídia" SHALL substituir a área de edição de Markdown/preview pela área de gerenciamento de arquivos anexados (descrita no requirement seguinte); alternar de volta para "Conteúdo" SHALL restaurar o editor de Markdown/preview.

#### Scenario: Alternar para o tipo Mídia esconde o editor de Markdown
- **WHEN** o professor seleciona o tipo "Mídia" para a aula
- **THEN** o editor de Markdown/preview lado a lado deixa de ser exibido, e a área de upload/gerenciamento de arquivos passa a ser exibida em seu lugar

#### Scenario: Alternar de volta para Conteúdo restaura o editor de Markdown
- **WHEN** o professor, com a aula no tipo "Mídia", seleciona novamente o tipo "Conteúdo"
- **THEN** o editor de Markdown/preview volta a ser exibido

### Requirement: Upload e gerenciamento de arquivos de apoio no editor
Quando o tipo da aula é "Mídia", o editor SHALL oferecer um controle de upload que aceita múltiplos arquivos PDF ou imagem por vez, SHALL listar os arquivos já anexados (nome, tamanho) e SHALL oferecer uma ação de remover cada arquivo individualmente. O editor SHALL exibir uma mensagem de erro específica quando um upload for rejeitado por tipo de arquivo não suportado ou por exceder o limite de tamanho.

#### Scenario: Anexar um arquivo válido adiciona à lista
- **WHEN** o professor seleciona um PDF ou imagem dentro do limite de tamanho no controle de upload
- **THEN** o arquivo é enviado e passa a aparecer na lista de arquivos anexados da aula, com nome e tamanho visíveis

#### Scenario: Remover um arquivo anexado
- **WHEN** o professor aciona a ação de remover em um arquivo já anexado
- **THEN** o arquivo deixa de aparecer na lista e não é mais servido para os alunos dessa aula

#### Scenario: Upload rejeitado exibe mensagem específica
- **WHEN** o professor tenta anexar um arquivo de tipo não suportado ou acima do limite de tamanho
- **THEN** o upload não é adicionado à lista e uma mensagem explica o motivo da rejeição (tipo ou tamanho)

#### Scenario: Salvar aula do tipo Mídia sem nenhum arquivo é bloqueado no editor
- **WHEN** o professor tenta salvar uma aula do tipo "Mídia" sem nenhum arquivo anexado
- **THEN** o editor impede o salvamento e indica que ao menos um arquivo é necessário
