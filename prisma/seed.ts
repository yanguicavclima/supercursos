import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import { PrismaClient } from "../src/generated/prisma/client";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

// Senha padrão para todos os usuários de seed — apenas para desenvolvimento local.
const SEED_PASSWORD_HASH = bcrypt.hashSync("supercursos123", 10);

const YOUTUBE_SAMPLE_URL = "https://www.youtube.com/watch?v=dQw4w9WgXcQ";
const COVER_A = "https://picsum.photos/id/1010/800/450";
const COVER_B = "https://picsum.photos/id/1050/800/450";
const COVER_C = "https://picsum.photos/id/1043/800/450";

type CourseSeed = {
  id: string;
  title: string;
  description: string;
  category: string;
  coverImageUrl: string | null;
  modules: ModuleSeed[];
};

type ModuleSeed = {
  id: string;
  title: string;
  order: number;
  lessons: LessonSeed[];
  quiz?: QuizSeed;
};

type LessonSeed = {
  id: string;
  title: string;
  content: string;
  order: number;
};

type QuizSeed = {
  id: string;
  questions: QuizQuestionSeed[];
};

type QuizQuestionSeed = {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  order: number;
};

const COURSE_A: CourseSeed = {
  id: "11111111-0000-0000-0000-000000000000",
  title: "Fundamentos da Língua Portuguesa",
  description:
    "Revise gramática, interpretação de texto e ortografia com foco na prática de sala de aula e na preparação de aulas mais claras.",
  category: "Língua Portuguesa",
  coverImageUrl: COVER_A,
  modules: [
    {
      id: "11111111-0000-0000-0001-000000000000",
      title: "Gramática Essencial",
      order: 1,
      lessons: [
        {
          id: "11111111-0000-0000-0001-000000000001",
          title: "Classes de palavras e suas funções",
          order: 1,
          content:
            "Reconhecer a classe gramatical de uma palavra é o primeiro passo para entender como ela se comporta na frase.\n\n" +
            `[youtube_video](${YOUTUBE_SAMPLE_URL})\n\n` +
            "## Principais classes\n\n- Substantivo e adjetivo\n- Verbo e advérbio\n- Preposição e conjunção\n\nNas próximas aulas, você vai aprender a aplicar cada uma dessas classes na concordância e na regência.",
        },
        {
          id: "11111111-0000-0000-0001-000000000002",
          title: "Concordância verbal e nominal",
          order: 2,
          content:
            "A concordância garante que verbo e substantivo/adjetivo estejam em harmonia de número, gênero e pessoa.\n\n## Casos essenciais\n\n1. Sujeito composto anteposto ao verbo\n2. Concordância com pronomes de tratamento\n3. Concordância com expressões partitivas\n4. Concordância ideológica (silepse)\n\nCada caso deve ser reconhecido no texto antes de ser corrigido.",
        },
        {
          id: "11111111-0000-0000-0001-000000000003",
          title: "Regência verbal e nominal",
          order: 3,
          content:
            "Regência é a relação de dependência entre um termo regente (verbo ou nome) e seu complemento, com ou sem preposição.\n\nDominar a regência evita erros comuns, como \"assistir o filme\" no lugar de \"assistir ao filme\" na norma-padrão.",
        },
      ],
    },
    {
      id: "11111111-0000-0000-0002-000000000000",
      title: "Interpretação e Produção Textual",
      order: 2,
      lessons: [
        {
          id: "11111111-0000-0000-0002-000000000001",
          title: "Estratégias de leitura e interpretação de texto",
          order: 1,
          content:
            "Interpretar um texto vai além de decodificar palavras: envolve inferência, contextualização e identificação da intenção do autor.\n\n```\nLeitura = decodificação + inferência + contexto\n```\n\nEssas estratégias são a base para qualquer atividade de compreensão leitora.",
        },
        {
          id: "11111111-0000-0000-0002-000000000002",
          title: "Coesão e coerência textual",
          order: 2,
          content:
            "Coesão e coerência garantem que um texto seja compreendido como uma unidade de sentido, e não como frases soltas.\n\n## Elementos de coesão\n\n- **Referencial**: pronomes e retomadas\n- **Sequencial**: conectivos e conjunções\n- **Lexical**: sinônimos e repetições intencionais",
        },
        {
          id: "11111111-0000-0000-0002-000000000003",
          title: "Tipologias e gêneros textuais",
          order: 3,
          content:
            "Narração, descrição, dissertação, injunção e exposição são as tipologias textuais clássicas — cada gênero (bula, notícia, conto, artigo) combina uma ou mais dessas tipologias.\n\nReconhecer a tipologia dominante ajuda o aluno a antecipar a estrutura do texto.",
        },
      ],
      quiz: {
        id: "11111111-0000-0000-0002-000000000999",
        questions: [
          {
            id: "11111111-0000-0000-0002-000000000991",
            question: "O que caracteriza a coesão textual?",
            options: [
              "A conexão gramatical entre as partes do texto, feita por pronomes e conectivos",
              "O uso exclusivo de frases curtas",
              "A ausência de pontuação",
              "O uso apenas de verbos no presente",
            ],
            correctIndex: 0,
            explanation:
              "Coesão é a conexão gramatical entre as partes do texto, geralmente feita por pronomes, conjunções e outros conectivos.",
            order: 1,
          },
          {
            id: "11111111-0000-0000-0002-000000000992",
            question: "Qual é a tipologia predominante em uma bula de remédio?",
            options: ["Injuntiva (instrucional)", "Narrativa", "Poética", "Dialógica"],
            correctIndex: 0,
            explanation:
              "A bula orienta o leitor com instruções de uso, o que caracteriza a tipologia injuntiva.",
            order: 2,
          },
          {
            id: "11111111-0000-0000-0002-000000000993",
            question: "Assinale o exemplo de concordância verbal correta:",
            options: [
              "Fazem dois anos que ela se formou.",
              "Faz dois anos que ela se formou.",
              "Fazem dois ano que ela se formou.",
              "Faziam dois anos que ela se formou, agora.",
            ],
            correctIndex: 1,
            explanation:
              "Na indicação de tempo decorrido, o verbo \"fazer\" é impessoal e permanece na 3ª pessoa do singular.",
            order: 3,
          },
        ],
      },
    },
    {
      id: "11111111-0000-0000-0003-000000000000",
      title: "Ortografia e Pontuação",
      order: 3,
      lessons: [
        {
          id: "11111111-0000-0000-0003-000000000001",
          title: "Regras de acentuação gráfica",
          order: 1,
          content:
            "Toda língua escrita segue convenções para marcar a sílaba tônica. Reconhecer oxítonas, paroxítonas e proparoxítonas é o primeiro passo para acentuar corretamente.",
        },
        {
          id: "11111111-0000-0000-0003-000000000002",
          title: "Uso da vírgula e demais sinais de pontuação",
          order: 2,
          content:
            "Com as regras dominadas, você já consegue pontuar corretamente orações intercaladas, apostos e enumerações em qualquer texto.",
        },
      ],
    },
  ],
};

const COURSE_B: CourseSeed = {
  id: "22222222-0000-0000-0000-000000000000",
  title: "Introdução à BNCC",
  description:
    "Domine os fundamentos da Base Nacional Comum Curricular (BNCC) e aprenda a aplicar suas competências e habilidades no planejamento de aulas.",
  category: "BNCC",
  coverImageUrl: COVER_B,
  modules: [
    {
      id: "22222222-0000-0000-0001-000000000000",
      title: "Fundamentos da BNCC",
      order: 1,
      lessons: [
        {
          id: "22222222-0000-0000-0001-000000000001",
          title: "O que é a BNCC e por que ela existe",
          order: 1,
          content:
            "A Base Nacional Comum Curricular (BNCC) é um documento normativo que define as aprendizagens essenciais que todo aluno da Educação Básica deve desenvolver.\n\n" +
            `[youtube_video](${YOUTUBE_SAMPLE_URL})\n\n` +
            "A BNCC está presente no planejamento de aulas, na escolha de materiais didáticos e em praticamente todo processo de avaliação escolar.",
        },
        {
          id: "22222222-0000-0000-0001-000000000002",
          title: "Competências gerais da Educação Básica",
          order: 2,
          content:
            "A BNCC define dez competências gerais, que articulam conhecimentos, habilidades, atitudes e valores para a formação integral do aluno.",
        },
        {
          id: "22222222-0000-0000-0001-000000000003",
          title: "Estrutura por etapas e áreas de conhecimento",
          order: 3,
          content:
            "O documento organiza a Educação Infantil, o Ensino Fundamental e o Ensino Médio em áreas de conhecimento, cada uma com competências e habilidades específicas.",
        },
      ],
      quiz: {
        id: "22222222-0000-0000-0001-000000000999",
        questions: [
          {
            id: "22222222-0000-0000-0001-000000000991",
            question: "O que significa BNCC?",
            options: [
              "Base Nacional Comum Curricular",
              "Boletim Nacional de Competências Curriculares",
              "Base Normativa de Currículos e Conteúdos",
              "Board Nacional de Coordenação Curricular",
            ],
            correctIndex: 0,
            explanation:
              "BNCC é a sigla para Base Nacional Comum Curricular, documento que orienta o currículo em todo o Brasil.",
            order: 1,
          },
          {
            id: "22222222-0000-0000-0001-000000000992",
            question: "Quantas competências gerais a BNCC estabelece?",
            options: ["Dez", "Cinco", "Vinte", "Três"],
            correctIndex: 0,
            explanation:
              "A BNCC define dez competências gerais para toda a Educação Básica.",
            order: 2,
          },
          {
            id: "22222222-0000-0000-0001-000000000993",
            question:
              "A BNCC substitui, na prática pedagógica moderna, principalmente:",
            options: [
              "Currículos regionais dispersos e sem parâmetro comum",
              "Os livros didáticos",
              "Os planos de aula individuais dos professores",
              "O calendário letivo",
            ],
            correctIndex: 0,
            explanation:
              "A BNCC surgiu para estabelecer um parâmetro comum, substituindo a dispersão de currículos regionais sem alinhamento nacional.",
            order: 3,
          },
        ],
      },
    },
    {
      id: "22222222-0000-0000-0002-000000000000",
      title: "Aplicando a BNCC em Sala de Aula",
      order: 2,
      lessons: [
        {
          id: "22222222-0000-0000-0002-000000000001",
          title: "Planejamento de aulas alinhado às habilidades da BNCC",
          order: 1,
          content:
            "Cada habilidade da BNCC é identificada por um código (ex.: EF67LP08) que orienta diretamente o planejamento de aulas e atividades.",
        },
        {
          id: "22222222-0000-0000-0002-000000000002",
          title: "Avaliação por competências",
          order: 2,
          content:
            "Avaliar por competências significa observar não só o conteúdo memorizado, mas a capacidade do aluno de mobilizar conhecimentos, habilidades e atitudes em situações reais.",
        },
        {
          id: "22222222-0000-0000-0002-000000000003",
          title: "Boas práticas de adequação curricular",
          order: 3,
          content:
            "Adapte o currículo local à BNCC de forma gradual, use rubricas claras e organize o planejamento em ciclos menores — isso facilita ajustes futuros por toda a equipe pedagógica.",
        },
      ],
    },
  ],
};

const COURSE_C: CourseSeed = {
  id: "33333333-0000-0000-0000-000000000000",
  title: "Redação para Exames e Concursos",
  description:
    "Aprenda a estruturar, argumentar e revisar redações dissertativo-argumentativas com foco em exames como o ENEM e concursos públicos.",
  category: "Redação",
  coverImageUrl: COVER_C,
  modules: [
    {
      id: "33333333-0000-0000-0001-000000000000",
      title: "Estrutura da Redação Dissertativo-Argumentativa",
      order: 1,
      lessons: [
        {
          id: "33333333-0000-0000-0001-000000000001",
          title: "Introdução, desenvolvimento e conclusão",
          order: 1,
          content:
            "A estrutura clássica em três partes organiza o raciocínio do leitor e é exigida pela maioria das bancas e exames.\n\n" +
            `[youtube_video](${YOUTUBE_SAMPLE_URL})`,
        },
        {
          id: "33333333-0000-0000-0001-000000000002",
          title: "Como construir uma tese clara e defensável",
          order: 2,
          content:
            "A tese correta apresenta um ponto de vista sobre o tema e é sustentada por argumentos consistentes ao longo do desenvolvimento do texto.",
        },
      ],
      quiz: {
        id: "33333333-0000-0000-0001-000000000999",
        questions: [
          {
            id: "33333333-0000-0000-0001-000000000991",
            question: "O que é a tese de uma redação dissertativo-argumentativa?",
            options: [
              "O ponto de vista do autor sobre o tema, defendido ao longo do texto",
              "A quantidade de parágrafos do texto",
              "O título da redação",
              "A citação usada na introdução",
            ],
            correctIndex: 0,
            explanation:
              "A tese é o ponto de vista do autor sobre o tema, que deve ser sustentado por argumentos ao longo do texto.",
            order: 1,
          },
          {
            id: "33333333-0000-0000-0001-000000000992",
            question:
              "Qual é a função da proposta de intervenção no modelo do ENEM?",
            options: [
              "Apresentar uma solução viável e detalhada para o problema discutido",
              "Resumir os argumentos usados",
              "Repetir a tese da introdução",
              "Listar apenas as fontes consultadas",
            ],
            correctIndex: 0,
            explanation:
              "A proposta de intervenção deve apresentar uma solução viável e detalhada, com agente, ação, meio e finalidade.",
            order: 2,
          },
          {
            id: "33333333-0000-0000-0001-000000000993",
            question:
              "Uma boa introdução dissertativo-argumentativa deve conter principalmente:",
            options: [
              "Contextualização do tema e apresentação clara da tese",
              "Apenas uma citação famosa",
              "Apenas o resumo da conclusão",
              "Apenas dados estatísticos sem contexto",
            ],
            correctIndex: 0,
            explanation:
              "A introdução deve contextualizar o tema e apresentar claramente a tese que será defendida no desenvolvimento.",
            order: 3,
          },
          {
            id: "33333333-0000-0000-0001-000000000994",
            question:
              "O que é a repetição desnecessária de ideias em uma redação?",
            options: [
              "Um problema que compromete a progressão textual e reduz a nota",
              "Uma técnica recomendada de reforço argumentativo",
              "Não tem nenhum efeito na avaliação",
              "Aumenta a clareza do texto",
            ],
            correctIndex: 0,
            explanation:
              "A repetição desnecessária compromete a progressão textual e é penalizada na maioria dos critérios de correção.",
            order: 4,
          },
        ],
      },
    },
    {
      id: "33333333-0000-0000-0002-000000000000",
      title: "Revisão e Aperfeiçoamento do Texto",
      order: 2,
      lessons: [
        {
          id: "33333333-0000-0000-0002-000000000001",
          title: "Erros comuns que reduzem a nota",
          order: 1,
          content:
            "Fuga do tema, tangenciamento e ausência de proposta de intervenção podem reduzir drasticamente a nota final, mesmo em textos bem escritos.",
        },
        {
          id: "33333333-0000-0000-0002-000000000002",
          title: "Técnicas de revisão e coesão argumentativa",
          order: 2,
          content:
            "Reler o texto em voz alta, verificar a progressão dos parágrafos e eliminar redundâncias são práticas essenciais na revisão final.",
        },
        {
          id: "33333333-0000-0000-0002-000000000003",
          title: "Analisando redações nota mil",
          order: 3,
          content:
            "Plataformas de correção e bancos de redações modelo permitem comparar sua estrutura argumentativa com textos avaliados com a nota máxima.",
        },
      ],
    },
  ],
};

const COURSE_D: CourseSeed = {
  id: "44444444-0000-0000-0000-000000000000",
  title: "Legislação Educacional Brasileira",
  description:
    "Entenda a LDB e o ECA para garantir os direitos dos estudantes, desde a matrícula até os procedimentos em situações de violação de direitos.",
  category: "Legislação Educacional",
  coverImageUrl: null,
  modules: [
    {
      id: "44444444-0000-0000-0001-000000000000",
      title: "Introdução à Legislação Educacional",
      order: 1,
      lessons: [
        {
          id: "44444444-0000-0000-0001-000000000001",
          title: "LDB: objetivo e campo de aplicação",
          order: 1,
          content:
            "A Lei de Diretrizes e Bases da Educação (LDB) estabelece os requisitos mínimos para garantir o direito à educação em todas as suas etapas.",
        },
        {
          id: "44444444-0000-0000-0001-000000000002",
          title: "Direitos e deveres previstos no ECA",
          order: 2,
          content:
            "O Estatuto da Criança e do Adolescente prioriza medidas de proteção integral antes de recorrer a medidas disciplinares — sempre priorizando o melhor interesse do estudante, quando possível.",
        },
      ],
    },
    {
      id: "44444444-0000-0000-0002-000000000000",
      title: "Aplicação Prática das Normas",
      order: 2,
      lessons: [
        {
          id: "44444444-0000-0000-0002-000000000001",
          title: "Procedimentos de matrícula e permanência escolar",
          order: 1,
          content:
            "O primeiro passo em qualquer caso de recusa de matrícula é garantir que a vaga seja assegurada antes de encaminhar o caso ao conselho tutelar.",
        },
        {
          id: "44444444-0000-0000-0002-000000000002",
          title: "Como agir diante de situações de violação de direitos",
          order: 2,
          content:
            "Toda escola deve ter um plano de encaminhamento a órgãos de proteção documentado, conhecido e testado periodicamente com a equipe pedagógica.",
        },
      ],
      quiz: {
        id: "44444444-0000-0000-0002-000000000999",
        questions: [
          {
            id: "44444444-0000-0000-0002-000000000991",
            question:
              "Segundo a LDB, o que deve ser garantido antes de negar a matrícula de um aluno?",
            options: [
              "Verificação da documentação e encaminhamento formal em caso de pendência",
              "A recusa imediata da matrícula",
              "O aumento da mensalidade",
              "Ignorar o direito à vaga",
            ],
            correctIndex: 0,
            explanation:
              "A LDB exige verificação formal da documentação e encaminhamento adequado antes de qualquer recusa de matrícula.",
            order: 1,
          },
          {
            id: "44444444-0000-0000-0002-000000000992",
            question: "O que é o ECA no contexto da legislação educacional?",
            options: [
              "Estatuto da Criança e do Adolescente",
              "Estatuto do Corpo Administrativo",
              "Estação de Controle Acadêmico",
              "Estrutura Curricular Anual",
            ],
            correctIndex: 0,
            explanation:
              "ECA significa Estatuto da Criança e do Adolescente, essencial para proteger os direitos do estudante.",
            order: 2,
          },
          {
            id: "44444444-0000-0000-0002-000000000993",
            question:
              "Em caso de suspeita de violação de direitos de um aluno, a primeira ação segura é:",
            options: [
              "Acionar o conselho tutelar antes de tomar qualquer medida isolada",
              "Resolver o caso sozinho, sem registro",
              "Ignorar a situação",
              "Aguardar o fim do ano letivo para agir",
            ],
            correctIndex: 0,
            explanation:
              "Agir sozinho sem acionar o conselho tutelar expõe o estudante e a escola a riscos legais e de proteção.",
            order: 3,
          },
        ],
      },
    },
  ],
};

const COURSES: CourseSeed[] = [COURSE_A, COURSE_B, COURSE_C, COURSE_D];

type PracticeQuestionSeed = {
  id: string;
  category: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
};

// Questões avulsas (banco do simulado) — cobrem categorias sem curso associado
// (Psicologia Educacional, Gestão escolar) além de reforçar categorias existentes.
const PRACTICE_QUESTIONS: PracticeQuestionSeed[] = [
  {
    id: "99999999-0000-0000-0000-000000000001",
    category: "Psicologia Educacional",
    question: "Segundo Vygotsky, o que caracteriza a Zona de Desenvolvimento Proximal (ZDP)?",
    options: [
      "A distância entre o que o aluno faz sozinho e o que consegue fazer com ajuda de outra pessoa",
      "O nível máximo de desenvolvimento cognitivo que um aluno pode atingir",
      "A idade cronológica em que uma habilidade deve ser ensinada",
      "O tempo de permanência do aluno em uma mesma série",
    ],
    correctIndex: 0,
    explanation:
      "A ZDP é a distância entre o desenvolvimento real (o que o aluno já faz sozinho) e o desenvolvimento potencial (o que consegue fazer com mediação de um adulto ou colega mais experiente).",
  },
  {
    id: "99999999-0000-0000-0000-000000000002",
    category: "Psicologia Educacional",
    question: "O que Piaget chama de \"assimilação\" no processo de aprendizagem?",
    options: [
      "Incorporar uma nova informação a um esquema mental já existente",
      "Memorizar um conteúdo sem relacioná-lo a nada",
      "Reprovar um aluno por não atingir a média",
      "Repetir um conteúdo várias vezes até decorá-lo",
    ],
    correctIndex: 0,
    explanation:
      "Assimilação é o processo de incorporar uma nova experiência a uma estrutura cognitiva (esquema) que o indivíduo já possui.",
  },
  {
    id: "99999999-0000-0000-0000-000000000003",
    category: "Gestão escolar",
    question: "Qual é a principal função do Projeto Político-Pedagógico (PPP) de uma escola?",
    options: [
      "Definir a identidade, os valores e as diretrizes pedagógicas da instituição, construídos coletivamente",
      "Registrar apenas a grade de horários das turmas",
      "Substituir o regimento interno da escola",
      "Listar exclusivamente as normas disciplinares dos alunos",
    ],
    correctIndex: 0,
    explanation:
      "O PPP é o documento que define a identidade e as diretrizes pedagógicas da escola, elaborado de forma coletiva e participativa.",
  },
  {
    id: "99999999-0000-0000-0000-000000000004",
    category: "Gestão escolar",
    question: "Na gestão democrática da escola pública, o Conselho Escolar tem principalmente a função de:",
    options: [
      "Participar das decisões pedagógicas, administrativas e financeiras junto à comunidade escolar",
      "Substituir a diretoria na representação legal da escola",
      "Definir sozinho o currículo, sem consulta a professores",
      "Aplicar exclusivamente sanções disciplinares aos alunos",
    ],
    correctIndex: 0,
    explanation:
      "O Conselho Escolar é uma instância de gestão democrática, formado por representantes da comunidade escolar, que participa das decisões pedagógicas, administrativas e financeiras da escola.",
  },
  {
    id: "99999999-0000-0000-0000-000000000005",
    category: "Língua Portuguesa",
    question: "Assinale a alternativa em que há um caso de regência nominal correta:",
    options: [
      "Ele tem aptidão para a música.",
      "Ele tem aptidão a música.",
      "Ele tem aptidão com a música.",
      "Ele tem aptidão sobre a música.",
    ],
    correctIndex: 0,
    explanation:
      "\"Aptidão\" rege a preposição \"para\", formando \"aptidão para\" algo — regência nominal consagrada na norma-padrão.",
  },
  {
    id: "99999999-0000-0000-0000-000000000006",
    category: "BNCC",
    question: "Na BNCC, as \"habilidades\" de cada componente curricular são identificadas por:",
    options: [
      "Um código alfanumérico que indica etapa, componente e número da habilidade",
      "Apenas um número sequencial sem relação com a etapa",
      "O nome do professor responsável pela disciplina",
      "A cor da capa do livro didático adotado",
    ],
    correctIndex: 0,
    explanation:
      "Cada habilidade da BNCC recebe um código alfanumérico (ex.: EF67LP08) que identifica etapa, componente curricular e número sequencial da habilidade.",
  },
];

async function seedPracticeQuestion(teacherId: string, item: PracticeQuestionSeed) {
  const data = {
    teacherId,
    category: item.category,
    question: item.question,
    options: item.options,
    correctIndex: item.correctIndex,
    explanation: item.explanation,
  };
  await prisma.practiceQuestion.upsert({
    where: { id: item.id },
    update: data,
    create: { id: item.id, ...data },
  });
}

async function seedCourse(teacherId: string, course: CourseSeed) {
  const courseData = {
    teacherId,
    title: course.title,
    description: course.description,
    category: course.category,
    coverImageUrl: course.coverImageUrl,
  };
  await prisma.course.upsert({
    where: { id: course.id },
    update: courseData,
    create: { id: course.id, ...courseData },
  });

  for (const courseModule of course.modules) {
    const moduleData = {
      courseId: course.id,
      title: courseModule.title,
      order: courseModule.order,
    };
    await prisma.module.upsert({
      where: { id: courseModule.id },
      update: moduleData,
      create: { id: courseModule.id, ...moduleData },
    });

    for (const lesson of courseModule.lessons) {
      const lessonData = {
        moduleId: courseModule.id,
        title: lesson.title,
        content: lesson.content,
        order: lesson.order,
      };
      await prisma.lesson.upsert({
        where: { id: lesson.id },
        update: lessonData,
        create: { id: lesson.id, ...lessonData },
      });
    }

    if (courseModule.quiz) {
      await prisma.quiz.upsert({
        where: { id: courseModule.quiz.id },
        update: { moduleId: courseModule.id },
        create: { id: courseModule.quiz.id, moduleId: courseModule.id },
      });

      for (const question of courseModule.quiz.questions) {
        const questionData = {
          quizId: courseModule.quiz.id,
          question: question.question,
          options: question.options,
          correctIndex: question.correctIndex,
          explanation: question.explanation,
          order: question.order,
        };
        await prisma.quizQuestion.upsert({
          where: { id: question.id },
          update: questionData,
          create: { id: question.id, ...questionData },
        });
      }
    }
  }
}

async function enroll(userId: string, courseId: string) {
  await prisma.enrollment.upsert({
    where: { userId_courseId: { userId, courseId } },
    update: {},
    create: { userId, courseId },
  });
}

async function completeLesson(userId: string, lessonId: string) {
  await prisma.lessonProgress.upsert({
    where: { userId_lessonId: { userId, lessonId } },
    update: {},
    create: { userId, lessonId },
  });
}

async function recordQuizAttempt(
  id: string,
  userId: string,
  quizId: string,
  answers: { questionId: string; selectedIndex: number }[],
  totalQuestions: number,
) {
  const correctByQuestion = new Map(
    (
      await prisma.quizQuestion.findMany({
        where: { quizId },
        select: { id: true, correctIndex: true },
      })
    ).map((q) => [q.id, q.correctIndex]),
  );

  const score = answers.filter(
    (answer) => correctByQuestion.get(answer.questionId) === answer.selectedIndex,
  ).length;
  const passed = score / totalQuestions >= 0.7;

  await prisma.quizAttempt.upsert({
    where: { id },
    update: { score, totalQuestions, passed, answers },
    create: { id, quizId, userId, score, totalQuestions, passed, answers },
  });
}

async function main() {
  const teacherData = {
    passwordHash: SEED_PASSWORD_HASH,
    name: "Professor de Teste",
    email: "professor.teste@supercursos.dev",
    role: "teacher" as const,
  };
  const teacher = await prisma.user.upsert({
    where: { email: teacherData.email },
    update: teacherData,
    create: teacherData,
  });

  const teacher2Data = {
    passwordHash: SEED_PASSWORD_HASH,
    name: "Outro Professor",
    email: "outro.professor@supercursos.dev",
    role: "teacher" as const,
  };
  await prisma.user.upsert({
    where: { email: teacher2Data.email },
    update: teacher2Data,
    create: teacher2Data,
  });

  const adminData = {
    passwordHash: SEED_PASSWORD_HASH,
    name: "Admin de Teste",
    email: "admin.teste@supercursos.dev",
    role: "admin" as const,
  };
  await prisma.user.upsert({
    where: { email: adminData.email },
    update: adminData,
    create: adminData,
  });

  const studentData = {
    passwordHash: SEED_PASSWORD_HASH,
    name: "Aluno de Teste",
    email: "aluno.teste@supercursos.dev",
    role: "student" as const,
  };
  const student = await prisma.user.upsert({
    where: { email: studentData.email },
    update: studentData,
    create: studentData,
  });

  const student2Data = {
    passwordHash: SEED_PASSWORD_HASH,
    name: "Aluno Sem Matrícula",
    email: "aluno.sem.matricula@supercursos.dev",
    role: "student" as const,
  };
  await prisma.user.upsert({
    where: { email: student2Data.email },
    update: student2Data,
    create: student2Data,
  });

  for (const course of COURSES) {
    await seedCourse(teacher.id, course);
  }

  for (const practiceQuestion of PRACTICE_QUESTIONS) {
    await seedPracticeQuestion(teacher.id, practiceQuestion);
  }

  // O aluno de teste está matriculado em todos os cursos seed — o "aluno sem
  // matrícula" fica de fora de propósito, para exercitar a prévia de currículo
  // pré-matrícula (ver course-enrollment).
  for (const course of COURSES) {
    await enroll(student.id, course.id);
  }

  // Curso A - módulo 1: todas as aulas concluídas (100%, sem quiz) -> desbloqueia módulo 2
  for (const lesson of COURSE_A.modules[0].lessons) {
    await completeLesson(student.id, lesson.id);
  }

  // Curso A - módulo 2: 2 de 3 aulas concluídas (em andamento), quiz ainda não feito -> módulo 3 permanece bloqueado
  await completeLesson(student.id, COURSE_A.modules[1].lessons[0].id);
  await completeLesson(student.id, COURSE_A.modules[1].lessons[1].id);

  // Curso B - módulo 1: todas as aulas concluídas + quiz (1ª tentativa reprovada, 2ª aprovada) -> desbloqueia módulo 2
  for (const lesson of COURSE_B.modules[0].lessons) {
    await completeLesson(student.id, lesson.id);
  }
  const courseBQuiz = COURSE_B.modules[0].quiz!;
  await recordQuizAttempt(
    "22222222-0000-0000-0001-000000000a01",
    student.id,
    courseBQuiz.id,
    [
      { questionId: courseBQuiz.questions[0].id, selectedIndex: 1 },
      { questionId: courseBQuiz.questions[1].id, selectedIndex: 1 },
      { questionId: courseBQuiz.questions[2].id, selectedIndex: 0 },
    ],
    courseBQuiz.questions.length,
  );
  await recordQuizAttempt(
    "22222222-0000-0000-0001-000000000a02",
    student.id,
    courseBQuiz.id,
    courseBQuiz.questions.map((q) => ({
      questionId: q.id,
      selectedIndex: q.correctIndex,
    })),
    courseBQuiz.questions.length,
  );

  // Curso B - módulo 2: 1 de 3 aulas concluídas (em andamento, desbloqueado)
  await completeLesson(student.id, COURSE_B.modules[1].lessons[0].id);

  // Curso C - módulo 1: todas as aulas concluídas, mas quiz reprovado -> módulo 2 permanece bloqueado
  for (const lesson of COURSE_C.modules[0].lessons) {
    await completeLesson(student.id, lesson.id);
  }
  const courseCQuiz = COURSE_C.modules[0].quiz!;
  await recordQuizAttempt(
    "33333333-0000-0000-0001-000000000a01",
    student.id,
    courseCQuiz.id,
    [
      { questionId: courseCQuiz.questions[0].id, selectedIndex: 0 },
      { questionId: courseCQuiz.questions[1].id, selectedIndex: 1 },
      { questionId: courseCQuiz.questions[2].id, selectedIndex: 1 },
      { questionId: courseCQuiz.questions[3].id, selectedIndex: 0 },
    ],
    courseCQuiz.questions.length,
  );

  // Curso D: nenhum progresso -> módulo 1 acessível (regra do primeiro módulo), módulo 2 bloqueado

  console.log(
    `Seed concluído: ${COURSES.length} cursos, professor e aluno de teste com progresso variado.`,
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
