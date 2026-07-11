## MODIFIED Requirements

### Requirement: Catálogo é filtrável por categoria/nível e pesquisável por texto
O catálogo SHALL permitir filtrar cursos por categoria e por nível, e pesquisar por texto que corresponda ao título ou às tags do curso. Os filtros de categoria exibidos SHALL ser derivados dos valores distintos de `category` presentes nos cursos existentes, não de uma lista fixa no código. Dado o número de categorias possíveis, o filtro de categoria SHALL ser apresentado como um dropdown (seleção única a partir de uma lista), não como uma linha de botões/chips.

#### Scenario: Filtrar por categoria
- **WHEN** o usuário seleciona uma categoria no dropdown de filtro
- **THEN** somente cursos com `category` igual à selecionada são exibidos

#### Scenario: Buscar por termo
- **WHEN** o usuário digita um termo que corresponde ao título ou a uma tag de ao menos um curso
- **THEN** somente os cursos correspondentes são exibidos

#### Scenario: Nenhum resultado encontrado
- **WHEN** a combinação de filtro/busca não corresponde a nenhum curso
- **THEN** a tela exibe um estado vazio explicando que nenhum curso foi encontrado, sem erro
