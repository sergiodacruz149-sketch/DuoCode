export const licoesBase = [
  {
    id: 'intro',
    titulo: 'O que é programação?',
    tipo: 'Conceito',
    xp: 10,
    texto: 'Programar é dar instruções ao computador para realizar uma tarefa. Aprende passo a passo, com exemplos simples.',
    desafio: 'Escreve uma mensagem de boas-vindas no editor.',
    dica: 'Usa um comentário ou um comando de saída simples.'
  },
  {
    id: 'first-code',
    titulo: 'O teu primeiro código',
    tipo: 'Prática',
    xp: 15,
    texto: 'Escreve uma pequena instrução, observa o que faz e modifica-a para experimentar.',
    desafio: 'Altera o texto exibido para o teu próprio nome.',
    dica: 'Mantém as aspas abertas e fechadas.'
  },
  {
    id: 'variables',
    titulo: 'Variáveis e valores',
    tipo: 'Conceito',
    xp: 15,
    texto: 'Uma variável guarda um valor que podes reutilizar e alterar durante o programa.',
    desafio: 'Cria uma variável com o teu curso favorito.',
    dica: 'Evita espaços e acentos no nome da variável.'
  },
  {
    id: 'conditions',
    titulo: 'Tomar decisões',
    tipo: 'Prática',
    xp: 20,
    texto: 'As condições permitem executar caminhos diferentes conforme uma expressão seja verdadeira ou falsa.',
    desafio: 'Valida se o XP é maior ou igual a 50.',
    dica: 'Testa os dois cenários: verdadeiro e falso.'
  },
  {
    id: 'loops',
    titulo: 'Repetições',
    tipo: 'Prática',
    xp: 20,
    texto: 'Os ciclos repetem instruções. Escolhe sempre uma condição de paragem para evitar ciclos infinitos.',
    desafio: 'Repete uma ação 3 vezes.',
    dica: 'Confirma que o contador avança em cada iteração.'
  },
  {
    id: 'functions',
    titulo: 'Funções',
    tipo: 'Conceito',
    xp: 25,
    texto: 'Funções agrupam instruções reutilizáveis e ajudam a organizar programas maiores.',
    desafio: 'Cria uma função que devolva uma saudação.',
    dica: 'Separa a definição da chamada da função.'
  }
];

export const licoesPorCurso = {
  portugol: [
    'Estrutura programa { }',
    'Funcao inicio()',
    'Tipos: inteiro, real, cadeia, logico',
    'Comando escreva e leia',
    'Operadores aritméticos',
    'Desvio condicional se / senao',
    'Escolha / caso',
    'Ciclo enquanto',
    'Ciclo faca / enquanto',
    'Ciclo para',
    'Vetores unidimensionais',
    'Matrizes bidimensionais',
    'Funções com retorno',
    'Passagem de parâmetros',
    'Validação de entrada e projeto final'
  ],
  ciberseguranca: [
    'Tríade CIA: Confidencialidade, Integridade, Disponibilidade',
    'Engenharia social e phishing',
    'Senhas fortes, cofres e MFA',
    'HTTPS, TLS e certificados',
    'Redes, firewalls e portas',
    'DNS, VPN e Zero Trust',
    'Malware, ransomware e contenção',
    'SQL Injection e validação de inputs',
    'XSS e CSRF na web',
    'OWASP Top 10 essencial',
    'Gestão de vulnerabilidades e patches',
    'Logs, SIEM e deteção de intrusão',
    'Backup 3-2-1 e recuperação',
    'Criptografia simétrica e assimétrica',
    'Resposta a incidentes e laboratório final'
  ],
  html: [
    'Estrutura HTML',
    'Títulos e parágrafos',
    'Links e imagens',
    'Listas e tabelas',
    'Formulários',
    'Semântica da página',
    'Inputs avançados e validação',
    'Acessibilidade (ARIA e labels)',
    'Media: áudio, vídeo e SVG',
    'Meta tags e SEO básico'
  ],
  css: [
    'Como funciona CSS',
    'Selectores',
    'Cores e tipografia',
    'Espaçamento e box model',
    'Flexbox',
    'CSS Grid',
    'Layout responsivo e media queries',
    'Variáveis CSS',
    'Transições e animações',
    'Arquitetura de componentes'
  ],
  js: [
    'Variáveis',
    'Tipos de dados',
    'Condições',
    'Ciclos',
    'Funções',
    'Arrays e objectos',
    'Métodos map, filter e reduce',
    'Escopo e closures',
    'DOM e eventos',
    'Promises e async/await',
    'Módulos ES e tratamento de erros',
    'Mini-projeto interativo'
  ],
  python: [
    'print e comentários',
    'Variáveis',
    'Tipos de dados',
    'if e else',
    'Ciclos for e while',
    'Funções',
    'Listas e tuplas',
    'Dicionários e conjuntos',
    'Compreensões de listas',
    'Leitura de ficheiros e exceções'
  ],
  logica: [
    'Algoritmos',
    'Entrada e saída',
    'Variáveis',
    'Decisões',
    'Pseudocódigo',
    'Fluxogramas',
    'Tabelas de verdade',
    'Recursividade básica',
    'Busca linear e binária',
    'Ordenação e complexidade'
  ],
  php: [
    'Sintaxe PHP',
    'Variáveis',
    'Echo e strings',
    'Condições',
    'Ciclos',
    'Funções',
    'Arrays associativos',
    'Formulários POST/GET',
    'Sessões e cookies',
    'PDO e boas práticas'
  ],
  csharp: [
    'Estrutura C#',
    'Tipos e variáveis',
    'Condições',
    'Ciclos',
    'Métodos',
    'Classes e objetos',
    'Propriedades e construtores',
    'Herança e interfaces',
    'Coleções e LINQ',
    'Tratamento de exceções'
  ],
  cpp: [
    'Primeiro programa',
    'Tipos e variáveis',
    'Condições',
    'Ciclos',
    'Funções',
    'Vectores',
    'Ponteiros e referências',
    'Structs e classes',
    'Gestão de memória',
    'STL básica'
  ],
  react: [
    'Componentes',
    'JSX',
    'Props',
    'Estado (useState)',
    'Eventos',
    'Renderização de listas',
    'Efeitos (useEffect)',
    'Formulários controlados',
    'Hooks personalizados',
    'Performance e organização'
  ],
  sql: [
    'SELECT e filtros WHERE',
    'ORDER BY e LIMIT',
    'Funções de agregação e GROUP BY',
    'Chaves primárias e estrangeiras',
    'INNER JOIN e LEFT JOIN',
    'INSERT, UPDATE e DELETE',
    'Índices e planos de consulta',
    'Transações e ACID'
  ],
  git: [
    'init, status e add',
    'commit e mensagens claras',
    'log e diff',
    'Branches e checkout/switch',
    'Merge e fast-forward',
    'Resolver conflitos',
    'Remote, push, pull e fetch',
    'Pull requests e revisão'
  ],
  linux: [
    'ls, cd, pwd e navegação',
    'Ficheiros, cat, head e tail',
    'Permissões rwx e chmod',
    'chown e utilizadores',
    'Pipes | e redirecionamento',
    'grep, find e awk básico',
    'Processos, ps e kill',
    'Scripts Bash e variáveis'
  ],
  redes: [
    'Modelos OSI e TCP/IP',
    'Endereços IPv4 e máscaras',
    'CIDR e sub-redes',
    'DNS e resolução de nomes',
    'DHCP, NAT e gateways',
    'TCP vs UDP e portas',
    'HTTP/HTTPS e códigos de estado',
    'ping, traceroute e diagnóstico'
  ]
};

const UNIDADES = [
  'Unidade 1 · Fundamentos',
  'Unidade 2 · Lógica e Fluxo',
  'Unidade 3 · Estruturas',
  'Unidade 4 · Prática Aplicada',
  'Unidade 5 · Mestria e Desafios'
];

export function obterLicoes(cursoId, extrasIa = []) {
  const titulos = licoesPorCurso[cursoId] || licoesBase.map((x) => x.titulo);
  const totalAlvo = Math.max(24, titulos.length * 2);

  const base = Array.from({ length: totalAlvo }, (_, i) => {
    const baseItem = licoesBase[i % licoesBase.length];
    const tema = titulos[i % titulos.length];
    const volta = Math.floor(i / titulos.length);
    const unidade = UNIDADES[Math.min(UNIDADES.length - 1, Math.floor((i / totalAlvo) * UNIDADES.length))];

    const sufixo =
      volta === 0
        ? ''
        : volta === 1
          ? ' — Prática Guiada'
          : ` — Desafio ${volta}`;

    return {
      ...baseItem,
      id: `${cursoId}-${i}`,
      cursoId,
      unidade,
      titulo: `${tema}${sufixo}`,
      tipo: volta === 0 ? baseItem.tipo : 'Desafio',
      xp: 10 + (i % 6) * 5 + volta * 5,
      origem: 'local'
    };
  });

  if (!Array.isArray(extrasIa) || extrasIa.length === 0) return base;

  const normalizadas = extrasIa.map((item, idx) => ({
    ...licoesBase[idx % licoesBase.length],
    ...item,
    id: item.id || `${cursoId}-ia-${idx}`,
    cursoId,
    unidade: item.unidade || 'Unidade IA · Extras',
    origem: 'ia'
  }));

  return [...base, ...normalizadas];
}
