## ADDED Requirements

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
