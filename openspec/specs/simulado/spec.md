## Purpose

Revisão ampla, cross-curso, para o aluno praticar questões de múltipla escolha fora do fluxo de quiz-por-módulo. O usuário (role `student` ou superior) escolhe a quantidade de questões e, opcionalmente, filtra por categorias; o sistema sorteia aleatoriamente do pool combinado de [[practice-question-bank]] (questões avulsas) e `QuizQuestion` de qualquer módulo/curso existente, ignorando matrícula. Ao final, o aluno recebe nota geral e detalhamento de acerto por categoria, com histórico preservado em `SimuladoAttempt`.

## Requirements

### Requirement: Opção de simulado visível na home para role mínimo student
A página inicial do usuário autenticado (`/courses`) SHALL exibir uma opção "Simulado" para qualquer usuário com role `student`, `teacher` ou `admin`. Usuários com role `spectator` SHALL NOT ver ou acessar essa opção.

#### Scenario: Aluno vê a opção de simulado
- **WHEN** um usuário com role `student` acessa a página inicial
- **THEN** a opção "Simulado" é exibida e leva à tela de configuração do simulado

#### Scenario: Spectator não vê a opção de simulado
- **WHEN** um usuário com role `spectator` acessa a página inicial
- **THEN** a opção "Simulado" não é exibida, e uma tentativa de acessar a rota diretamente é negada

### Requirement: Aluno escolhe a quantidade de questões do simulado
Antes de iniciar, o usuário SHALL poder escolher quantas questões deseja responder no simulado.

#### Scenario: Quantidade escolhida é respeitada
- **WHEN** o usuário escolhe responder N questões e inicia o simulado
- **THEN** o simulado é montado com N questões, assumindo que o pool de questões disponíveis tenha ao menos N

#### Scenario: Quantidade pedida excede o pool disponível
- **WHEN** o usuário pede um número de questões maior do que o total de questões disponíveis para os critérios escolhidos (todo o banco, ou apenas as categorias filtradas — ver requisito de filtro por categoria)
- **THEN** o simulado é montado com todas as questões disponíveis para esses critérios, e o sistema informa ao usuário que a quantidade foi ajustada

#### Scenario: Pool vazio
- **WHEN** não existe nenhuma questão no banco (nem avulsa, nem de módulo)
- **THEN** a opção de iniciar simulado fica indisponível, com uma mensagem indicando que ainda não há questões cadastradas

### Requirement: Aluno pode filtrar o simulado por categorias/temas
Antes de iniciar, o usuário SHALL poder selecionar, em uma lista de seleção múltipla, quais categorias (temas) deseja incluir no simulado, a partir do mesmo conjunto de categorias usado pelos cursos (`COURSE_CATEGORIES`). Quando nenhuma categoria é selecionada, o simulado SHALL considerar questões de todas as categorias disponíveis, preservando o comportamento padrão.

#### Scenario: Filtrar por uma ou mais categorias
- **WHEN** o usuário seleciona uma ou mais categorias antes de iniciar o simulado
- **THEN** somente questões (avulsas ou de módulo) cuja categoria esteja entre as selecionadas são elegíveis para o sorteio

#### Scenario: Nenhuma categoria selecionada inclui todas
- **WHEN** o usuário inicia o simulado sem selecionar nenhuma categoria
- **THEN** o sorteio considera questões de todas as categorias disponíveis, como no comportamento padrão sem filtro

#### Scenario: Categorias selecionadas sem questões disponíveis
- **WHEN** as categorias selecionadas pelo usuário não têm nenhuma questão associada no momento
- **THEN** o sistema informa que não há questões disponíveis para essa seleção, sem iniciar o simulado

### Requirement: Sorteio de questões é aleatório e independente de curso, módulo ou matrícula
Ao montar um simulado, o sistema SHALL sortear as questões aleatoriamente a partir de todo o banco de questões — combinando `PracticeQuestion` e `QuizQuestion` de qualquer `Module`/`Course` — sem considerar se o usuário está matriculado no curso ao qual uma `QuizQuestion` pertence, nem restringir a um módulo ou curso específico.

#### Scenario: Questões de cursos não matriculados podem ser sorteadas
- **WHEN** o pool de questões inclui uma `QuizQuestion` de um curso no qual o aluno não está matriculado
- **THEN** essa questão é elegível para ser sorteada no simulado do aluno normalmente

#### Scenario: Duas execuções podem gerar simulados diferentes
- **WHEN** o mesmo usuário inicia dois simulados distintos pedindo a mesma quantidade de questões
- **THEN** o conjunto de questões sorteado em cada simulado pode ser diferente, refletindo a natureza aleatória do sorteio

### Requirement: Submissão do simulado é corrigida no servidor
Ao responder e submeter um simulado, o sistema SHALL calcular a nota comparando cada resposta selecionada com o índice correto de cada questão no servidor (nunca confiando em nota calculada no cliente), e SHALL exigir que todas as questões do simulado tenham uma resposta selecionada antes de aceitar a submissão.

#### Scenario: Submissão completa é aceita e corrigida
- **WHEN** o usuário responde todas as questões do simulado e envia
- **THEN** um `SimuladoAttempt` é criado com a nota calculada no servidor

#### Scenario: Submissão incompleta é rejeitada
- **WHEN** o usuário tenta enviar o simulado sem responder todas as questões
- **THEN** a submissão é rejeitada e nenhum `SimuladoAttempt` é criado

### Requirement: Resultado do simulado mostra feedback de estudo por categoria
Ao final do simulado, o sistema SHALL apresentar, além da nota geral, o percentual de acerto agrupado por categoria (considerando apenas as categorias das questões que efetivamente compuseram aquele simulado), destacando como recomendação de estudo apenas as categorias com o menor percentual de acerto **dentre as que não atingiram 100%**. Uma categoria com 100% de acerto nunca SHALL ser destacada como "estudar mais", mesmo que seja a única categoria do simulado ou que todas as categorias estejam empatadas nela.

#### Scenario: Feedback agrupado por categoria
- **WHEN** o simulado sorteado inclui questões de mais de uma categoria e o aluno o submete
- **THEN** a tela de resultado exibe, para cada categoria presente no simulado, o número de acertos sobre o total de questões daquela categoria e o percentual correspondente

#### Scenario: Categoria com menor desempenho é destacada
- **WHEN** o resultado do simulado é exibido e ao menos uma categoria tem percentual de acerto abaixo de 100%
- **THEN** a(s) categoria(s) com o menor percentual de acerto (dentre as abaixo de 100%) são destacadas visualmente como recomendação de estudo

#### Scenario: Nenhuma categoria é destacada quando todas atingem 100%
- **WHEN** o resultado do simulado é exibido e todas as categorias presentes (incluindo o caso de uma única categoria) têm 100% de acerto
- **THEN** nenhuma categoria é destacada como "estudar mais"

### Requirement: Histórico de simulados é preservado
O sistema SHALL manter todas as tentativas de simulado (`SimuladoAttempt`) de um usuário, incluindo nota geral, detalhamento por categoria e as respostas dadas, mesmo que as questões de origem sejam posteriormente editadas ou removidas.

#### Scenario: Revisão de tentativa passada permanece consistente
- **WHEN** uma questão que fez parte de um `SimuladoAttempt` passado é editada ou removida depois
- **THEN** a revisão daquele `SimuladoAttempt` continua exibindo o texto da questão, as opções e a resposta como estavam no momento da tentativa
