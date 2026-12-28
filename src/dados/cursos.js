const CORES = ['emerald', 'sky', 'amber']

const CATALOGO_BASE = [
  ['portugol', 'Pseudocódigo (Portugol Studio)', 'Algoritmos, variáveis, SE/SENAO, PARA e vetores em português.', 'Iniciante', 15, 320, '📐'],
  ['ciberseguranca', 'Cibersegurança', 'Phishing, senhas fortes, redes, HTTPS, OWASP e defesa digital.', 'Iniciante', 15, 340, '🛡️'],
  ['js', 'JavaScript', 'Variáveis, condições, ciclos, funções, arrays e lógica web.', 'Iniciante', 12, 280, 'JS'],
  ['python', 'Python', 'Sintaxe limpa, listas, dicionários, funções e automação.', 'Iniciante', 12, 280, '🐍'],
  ['html', 'HTML5', 'Estrutura semântica, formulários, tabelas e acessibilidade.', 'Iniciante', 10, 220, '🌐'],
  ['css', 'CSS3', 'Flexbox, Grid, variáveis, animações e design responsivo.', 'Iniciante', 10, 230, '🎨'],
  ['react', 'React', 'Componentes, props, useState, useEffect e interfaces interativas.', 'Intermédio', 12, 320, '⚛️'],
  ['sql', 'SQL & Bases de Dados', 'SELECT, JOIN, índices, chaves estrangeiras e modelagem.', 'Iniciante', 10, 260, '🗄️'],
  ['git', 'Git & GitHub', 'Commits, branches, merge, pull requests e resolução de conflitos.', 'Iniciante', 10, 230, '🌿'],
  ['linux', 'Linux & Terminal', 'Navegação, permissões chmod, pipes, grep e scripts bash.', 'Intermédio', 10, 270, '🐧'],
  ['redes', 'Redes de Computadores', 'IP, DNS, TCP/UDP, sub-redes, portas e diagnóstico.', 'Intermédio', 10, 270, '📡'],
  ['logica', 'Lógica & Estruturas de Dados', 'Complexidade, pilhas, filas, árvores, pesquisa e ordenação.', 'Intermédio', 12, 310, '🧠'],
  ['ts', 'TypeScript', 'Tipagem estática, interfaces, generics e contratos seguros.', 'Intermédio', 10, 270, '🔷'],
  ['node', 'Node.js', 'APIs REST, eventos, streams, middlewares e autenticação.', 'Intermédio', 10, 280, '🟩'],
  ['php', 'PHP', 'Rotas, sessões, formulários, PDO e arquitetura web.', 'Iniciante', 10, 240, '🐘'],
  ['csharp', 'C# & .NET', 'POO, LINQ, async/await, APIs e aplicações desktop.', 'Intermédio', 10, 270, '#️⃣'],
  ['cpp', 'C++', 'Memória, ponteiros, STL, algoritmos e desempenho.', 'Intermédio', 10, 280, '⚙️'],
  ['c', 'Linguagem C', 'Ponteiros, structs, alocação dinâmica e sistemas.', 'Intermédio', 10, 270, '🔧'],
  ['java', 'Java', 'Classes, coleções, streams, exceções e Spring.', 'Intermédio', 10, 270, '☕'],
  ['kotlin', 'Kotlin', 'Sintaxe moderna, null-safety, coroutines e Android.', 'Intermédio', 10, 260, '📱'],
  ['swift', 'Swift', 'Optionals, structs, protocolos e interfaces iOS.', 'Intermédio', 10, 260, '🍎'],
  ['dart', 'Dart & Flutter', 'Widgets, estado reativo e apps multiplataforma.', 'Intermédio', 10, 250, '🎯'],
  ['go', 'Go (Golang)', 'Goroutines, channels, interfaces e microsserviços.', 'Intermédio', 10, 270, '🐹'],
  ['rust', 'Rust', 'Ownership, borrowing, lifetimes e segurança de memória.', 'Avançado', 12, 340, '🦀'],
  ['nextjs', 'Next.js', 'SSR, rotas, server actions, SEO e cache.', 'Intermédio', 10, 290, '▲'],
  ['tailwind', 'Tailwind CSS', 'Utility-first, responsividade, temas e componentes.', 'Iniciante', 8, 200, '💨'],
  ['postgres', 'PostgreSQL', 'JSONB, transações, CTEs, views e otimização.', 'Intermédio', 10, 280, '🐘'],
  ['mongodb', 'MongoDB', 'Documentos, agregações, índices e modelagem NoSQL.', 'Intermédio', 8, 230, '🍃'],
  ['redis', 'Redis & Cache', 'TTL, filas, pub/sub, locks e baixa latência.', 'Intermédio', 8, 240, '🟥'],
  ['graphql', 'GraphQL', 'Schemas, queries, mutations, resolvers e paginação.', 'Intermédio', 8, 230, '◈'],
  ['docker', 'Docker', 'Containers, Dockerfile, volumes, redes e compose.', 'Intermédio', 10, 280, '🐳'],
  ['kubernetes', 'Kubernetes', 'Pods, deployments, services, ingress e escalabilidade.', 'Avançado', 10, 330, '☸️'],
  ['aws', 'Cloud & AWS', 'IAM, VPC, S3, compute, serverless e custos.', 'Intermédio', 10, 300, '☁️'],
  ['cicd', 'CI/CD & DevOps', 'Pipelines, testes automatizados, releases e rollback.', 'Intermédio', 8, 250, '🔁'],
  ['terraform', 'Terraform (IaC)', 'Infraestrutura como código, estados e módulos.', 'Avançado', 8, 280, '🧱'],
  ['pentest', 'Ethical Hacking & Pentest', 'Reconhecimento, enumeração, exploração controlada e relatórios.', 'Avançado', 12, 360, '🕵️'],
  ['criptografia', 'Criptografia & PKI', 'Hashing, AES, RSA, assinaturas digitais e chaves.', 'Intermédio', 10, 300, '🔐'],
  ['soc', 'SOC & Resposta a Incidentes', 'Triagem de alertas, forense básica, contenção e playbooks.', 'Avançado', 10, 320, '🚨'],
  ['ia', 'Fundamentos de IA', 'Tokens, embeddings, prompts, RAG e avaliação.', 'Iniciante', 10, 260, '🤖'],
  ['ml', 'Machine Learning', 'Regressão, classificação, treino/teste e métricas.', 'Intermédio', 10, 300, '📈'],
  ['dados', 'Análise de Dados', 'Limpeza, agregações, KPIs, SQL e visualização.', 'Iniciante', 10, 250, '📊'],
  ['gamedev', 'Desenvolvimento de Jogos', 'Game loop, colisões, física, sprites e UI.', 'Iniciante', 12, 290, '🎮'],
  ['unity', 'Unity & C# Games', 'Scenes, prefabs, physics, animação e build.', 'Intermédio', 10, 290, '🕹️'],
  ['godot', 'Godot Engine', 'Nós, sinais, GDScript, 2D/3D e exportação.', 'Iniciante', 10, 270, '🤖'],
  ['qa', 'QA & Testes Automatizados', 'Unitários, integração, E2E, mocks e cobertura.', 'Iniciante', 8, 230, '🧪'],
  ['arquitetura', 'Arquitetura de Software', 'SOLID, camadas, eventos, filas e resiliência.', 'Avançado', 10, 330, '🏛️'],
  ['api', 'Design de APIs REST', 'Status codes, paginação, idempotência, rate limit e docs.', 'Iniciante', 8, 230, '🔌'],
  ['regex', 'Expressões Regulares', 'Padrões, grupos, validação, busca e substituição.', 'Iniciante', 8, 210, '.*']
]

export const cursos = CATALOGO_BASE.map(([id, nome, sub, nivel, aulas, xp, icon], index) => ({
  id,
  nome,
  sub,
  nivel,
  aulas,
  xp,
  cor: CORES[index % CORES.length],
  icon,
  template:
    id === 'portugol'
      ? 'programa {\n  funcao inicio() {\n    cadeia nome = "DuoCode"\n    escreva("Olá, ", nome)\n  }\n}'
      : `// ${nome}\nconst curso = "${id}";\nconsole.log("Praticando", curso);`
}))

export function courseById(id) {
  return cursos.find((c) => c.id === id) || cursos[0]
}
