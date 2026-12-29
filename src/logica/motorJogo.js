const PERFIS_CURSO = {
  ciberseguranca: {
    comentario: '#',
    saida: 'Princ?pio do menor privil?gio e MFA ativo',
    exemploVar: 'MFA + TLS 1.3 + backups offline',
    tokensBase: ['Confidencialidade', 'Integridade', 'Disponibilidade'],
    distractores: ['Senha padr?o admin123', 'Desativar firewall', 'Expor porta 22 p?blica'],
    opcoesErradas: ['Apagar todas as vari?veis do projeto', 'Fechar o servidor sem guardar o ficheiro']
  },
  docker: {
    comentario: '#',
    saida: 'FROM node:20-alpine && CMD ["node", "server.js"]',
    exemploVar: 'WORKDIR /app',
    tokensBase: ['FROM', 'WORKDIR', 'COPY', 'CMD'],
    distractores: ['chmod 777 /', 'RUN rm -rf /var', 'EXPOSE 23'],
    opcoesErradas: ['Apagar todas as vari?veis do projeto', 'Fechar o servidor sem guardar o ficheiro']
  },
  redes: {
    comentario: '#',
    saida: 'DNS -> TLS -> Gateway -> Destino',
    exemploVar: 'CIDR 192.168.1.0/24',
    tokensBase: ['IP', 'M?scara', 'Gateway', 'DNS'],
    distractores: ['Loop de broadcast sem STP', 'IP duplicado na VLAN'],
    opcoesErradas: ['Apagar todas as vari?veis do projeto', 'Fechar o servidor sem guardar o ficheiro']
  },
  csharp: {
    comentario: '//',
    saida: 'Console.WriteLine("Olá, Mundo!");',
    exemploVar: 'string nome = "DuoCode";',
    tokensBase: ['Console.WriteLine', '(', '"Olá, Mundo!"', ')', ';'],
    distractores: ['int idade = 18;', 'bool ativo = true;', 'return 0;', 'var x = 1;'],
    opcoesErradas: ['Apagar todas as variáveis do projeto', 'Fechar o servidor sem guardar o ficheiro']
  },
  python: {
    comentario: '#',
    saida: 'print("Olá, Mundo!")',
    exemploVar: 'nome = "DuoCode"',
    tokensBase: ['print', '(', '"Olá, Mundo!"', ')'],
    distractores: ['def main():', 'return True', 'len(itens)', 'type(x)'],
    opcoesErradas: ['Usar chaves {} obrigatórias em blocos', 'Declarar int antes de cada string']
  },
  js: {
    comentario: '//',
    saida: 'console.log("Olá, Mundo!");',
    exemploVar: 'const nome = "DuoCode";',
    tokensBase: ['const', 'nome', '=', '"Olá, Mundo!"', ';'],
    distractores: ['let total = 0;', 'return valor;', 'console.error(err);', 'typeof valor'],
    opcoesErradas: ['Importar o runtime .NET para ler variáveis', 'Compilar ficheiros .cs no browser']
  },
  ts: {
    comentario: '//',
    saida: 'console.log("Olá, Mundo!");',
    exemploVar: 'const nome: string = "DuoCode";',
    tokensBase: ['const', 'nome:', 'string', '=', '"Olá, Mundo!"', ';'],
    distractores: ['interface Item {}', 'export type Id = string;', 'return ok;'],
    opcoesErradas: ['Remover tipagem estática de interfaces', 'Executar SQL direto no JSX']
  },
  java: {
    comentario: '//',
    saida: 'System.out.println("Olá, Mundo!");',
    exemploVar: 'String nome = "DuoCode";',
    tokensBase: ['System.out.println', '(', '"Olá, Mundo!"', ')', ';'],
    distractores: ['int total = 0;', 'public static void main', 'return false;'],
    opcoesErradas: ['Omitir o tipo na declaração da variável', 'Usar def para criar métodos']
  },
  cpp: {
    comentario: '//',
    saida: 'std::cout << "Olá, Mundo!" << std::endl;',
    exemploVar: 'std::string nome = "DuoCode";',
    tokensBase: ['std::cout', '<<', '"Olá, Mundo!"', '<<', 'std::endl;'],
    distractores: ['int x = 0;', 'return 0;', '#include <iostream>'],
    opcoesErradas: ['Usar console.log como fluxo padrão', 'Dispensa de cabeçalhos em E/S']
  },
  c: {
    comentario: '//',
    saida: 'printf("Olá, Mundo!\\n");',
    exemploVar: 'char nome[] = "DuoCode";',
    tokensBase: ['printf', '(', '"Olá, Mundo!\\n"', ')', ';'],
    distractores: ['int x = 0;', 'return 0;', '#include <stdio.h>'],
    opcoesErradas: ['Usar Console.WriteLine da CLR', 'Declaração dinâmica sem tipo']
  },
  sql: {
    comentario: '--',
    saida: 'SELECT nome FROM alunos WHERE ativo = 1;',
    exemploVar: 'SELECT COUNT(*) FROM cursos;',
    tokensBase: ['SELECT', 'nome', 'FROM', 'alunos', ';'],
    distractores: ['WHERE ativo = 1', 'ORDER BY id DESC', 'INSERT INTO logs'],
    opcoesErradas: ['Criar loops for em SQL puro', 'Compilar ficheiro .exe na tabela']
  },
  html: {
    comentario: '<!--',
    saida: '<h1>Olá, Mundo!</h1>',
    exemploVar: '<p class="destaque">DuoCode</p>',
    tokensBase: ['<h1>', 'Olá, Mundo!', '</h1>'],
    distractores: ['<main>', '<section>', 'type="text"'],
    opcoesErradas: ['Definir tipos int/float em tags HTML', 'Executar SELECT dentro do body']
  },
  css: {
    comentario: '/*',
    saida: '.titulo { color: #22c55e; }',
    exemploVar: '.container { display: flex; }',
    tokensBase: ['.titulo', '{', 'color:', '#22c55e;', '}'],
    distractores: ['gap: 12px;', 'font-weight: 700;', 'align-items: center;'],
    opcoesErradas: ['Declarar funções async dentro de seletores', 'Compilar CSS com Gradle']
  },
  portugol: {
    comentario: '//',
    saida: 'escreva("Olá, Mundo!")',
    exemploVar: 'cadeia nome = "DuoCode"',
    tokensBase: ['escreva', '(', '"Olá, Mundo!"', ')'],
    distractores: ['inteiro total = 0', 'leia(nome)', 'fimpara'],
    opcoesErradas: ['Usar System.out.println obrigatório', 'Importar pacotes npm']
  }
}

function normalizarIdCurso(cursoId = '', cursoNome = '') {
  const id = String(cursoId || '').trim().toLowerCase()
  if (PERFIS_CURSO[id]) return id
  const chave = `${id} ${String(cursoNome || '').toLowerCase()}`
  if (chave.includes('c#') || chave.includes('csharp') || chave.includes('.net')) return 'csharp'
  if (chave.includes('python') || id === 'py') return 'python'
  if (chave.includes('typescript') || id === 'ts') return 'ts'
  if (chave.includes('javascript') || id === 'js') return 'js'
  if (chave.includes('java') && !chave.includes('javascript')) return 'java'
  if (chave.includes('c++') || chave.includes('cpp')) return 'cpp'
  if (id === 'c') return 'c'
  if (chave.includes('sql')) return 'sql'
  if (chave.includes('html')) return 'html'
  if (chave.includes('css')) return 'css'
  if (id === 'portugol' || chave.includes('portugol') || chave.includes('pseudoc')) return 'portugol'
  return ''
}

function resolverPerfilCurso(cursoId = '', cursoNome = '') {
  const chave = normalizarIdCurso(cursoId, cursoNome)
  if (chave && PERFIS_CURSO[chave]) return PERFIS_CURSO[chave]

  return {
    comentario: '//',
    saida: `${cursoNome || 'Curso'}: saída`,
    exemploVar: `// exemplo em ${cursoNome || 'curso'}`,
    tokensBase: [cursoNome || 'Linguagem', 'sintaxe', 'válida'],
    distractores: ['// bloco incorreto', '/* fora do escopo */'],
    opcoesErradas: ['Apagar todas as variáveis do projeto', 'Fechar o servidor sem guardar o ficheiro']
  }
}

function contemPseudocodigoPortugol(texto = '') {
  return /\b(escreva|leia|cadeia|inteiro|real|logico|caracter|funcao\s+inicio|fimpara|fimenquanto)\b/i.test(
    String(texto || '')
  )
}

function tokenizarDesafio(texto = '', perfil) {
  const limpo = String(texto || '').trim()
  const codigoMatch = limpo.match(/`([^`]+)`/)
  const base = codigoMatch ? codigoMatch[1].trim() : limpo
  const tokens = base
    .replace(/[(),;{}[\]]/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
  if (tokens.length >= 3) return tokens.slice(0, 5)
  return perfil.tokensBase
}

function baralhar(lista) {
  const copia = [...lista]
  for (let i = copia.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copia[i], copia[j]] = [copia[j], copia[i]]
  }
  return copia
}

export function construirSessaoLicao(licao, cursoNome = 'JavaScript', errosAnteriores = [], cursoId = '') {
  const chaveCurso = normalizarIdCurso(cursoId, cursoNome)
  const perfil = resolverPerfilCurso(cursoId, cursoNome)
  const titulo = licao?.titulo || 'Lição'
  const explicacaoBruta = licao?.texto || `Pratica ${cursoNome} com sintaxe real.`
  const desafioBruto = licao?.desafio || perfil.saida

  const contaminado = chaveCurso !== 'portugol' && (
    contemPseudocodigoPortugol(desafioBruto) || contemPseudocodigoPortugol(explicacaoBruta)
  )

  const explicacao = contaminado
    ? `Pratica ${cursoNome} com sintaxe nativa e exemplos reais.`
    : explicacaoBruta
  const ehCursoNaoCodigo = chaveCurso !== 'portugol';
const SANITIZAR_QUALQUER_CURSO = new RegExp('escreve uma mensagem de boas-vindas|programar [e\u00e9] dar instru[c\u00e7][o\u00f5]es|\/\/ bloco incorreto|apagar todas as vari[a\u00e1]veis|fechar o servidor sem guardar', 'i');
  const desafio = (contaminado || SANITIZAR_QUALQUER_CURSO.test(desafioBruto)) ? perfil.saida : desafioBruto
  const dica = licao?.dica || `Usa a sintaxe nativa de ${cursoNome}.`
  const baseId = licao?.id || 'licao'

  const blocosCorretos = tokenizarDesafio(desafio, perfil)
  const bancoBlocos = baralhar([
    ...blocosCorretos,
    ...perfil.distractores.slice(0, Math.max(2, 6 - blocosCorretos.length))
  ])

  const prefixoComentario = perfil.comentario === '<!--' ? '<!-- ' : `${perfil.comentario} `
  const sufixoComentario = perfil.comentario === '/*' ? ' */' : perfil.comentario === '<!--' ? ' -->' : ''

  const passos = [
    {
      id: `${baseId}-p1`,
      tipo: 'escolha',
      prompt: `Em ${cursoNome} (${titulo}): qual é o objetivo principal deste passo?`,
      contexto: explicacao,
      opcoes: baralhar([desafio, ...perfil.opcoesErradas]),
      respostaCorreta: desafio,
      dica,
      xp: 10
    },
    {
      id: `${baseId}-p2`,
      tipo: 'lacuna',
      prompt: `Completa a lacuna em ${cursoNome} para: "${desafio}"`,
      prefixo: '',
      sufixo: '',
      opcoes: baralhar([
        blocosCorretos[0] || perfil.exemploVar,
        perfil.distractores[0] || 'erro_sintaxe'
      ]),
      respostaCorreta: blocosCorretos[0] || perfil.exemploVar,
      dica,
      xp: 10
    },
    {
      id: `${baseId}-p3`,
      tipo: 'ordenar',
      prompt: `Monta a sequência correta em ${cursoNome} (toca nos blocos):`,
      blocosDisponiveis: bancoBlocos,
      respostaCorreta: blocosCorretos,
      dica,
      xp: 15
    },
    {
      id: `${baseId}-p4`,
      tipo: 'codigo',
      prompt: `Desafio final de ${cursoNome} — ${titulo}: ${desafio}`,
      codigoInicial: `${prefixoComentario}${titulo}${sufixoComentario}\n`,
      dica,
      xp: 20
    }
  ]

  const errosDoCurso = (errosAnteriores || []).filter(
    (err) =>
      (!err?.cursoId || !chaveCurso || normalizarIdCurso(err.cursoId, '') === chaveCurso) &&
      (chaveCurso === 'portugol' || !contemPseudocodigoPortugol(err?.prompt || err?.respostaCorreta || ''))
  )

  if (errosDoCurso.length > 0) {
    const revisao = {
      ...errosDoCurso[0],
      cursoId: cursoId || errosDoCurso[0].cursoId,
      id: `rev-${errosDoCurso[0].id}`,
      ehRevisao: true
    }
    return [revisao, ...passos]
  }

  return passos
}

export function validarPassoLocal(passo, resposta) {
  if (passo.tipo === 'escolha' || passo.tipo === 'lacuna') {
    const acertou = String(resposta || '').trim() === String(passo.respostaCorreta).trim()
    return {
      acertou,
      feedback: acertou
        ? 'Boa! Resposta certa e sem hesitar.'
        : `Quase. Observa a dica: ${passo.dica}`
    }
  }

  if (passo.tipo === 'ordenar') {
    const arrResp = Array.isArray(resposta) ? resposta : []
    const arrEsperado = Array.isArray(passo.respostaCorreta) ? passo.respostaCorreta : []
    const acertou =
      arrResp.length === arrEsperado.length &&
      arrResp.every((v, idx) => v === arrEsperado[idx])
    return {
      acertou,
      feedback: acertou
        ? 'Sequência perfeita!'
        : `A ordem não bateu certo. Dica: ${passo.dica}`
    }
  }

  return null;
}
