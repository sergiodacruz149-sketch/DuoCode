function tokenizarDesafio(texto = '') {
  const limpo = String(texto || '').trim();
  if (!limpo) return ['console.log("Olá!");'];
  const palavras = limpo
    .replace(/[(),;{}]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
  if (palavras.length >= 3) {
    return palavras.slice(0, 5);
  }
  return [limpo, 'console.log(resultado);', '// fim'];
}

function baralhar(lista) {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

/**
 * Gera uma sessão curta de 4 passos (estilo Duolingo) a partir de uma lição
 * local ou gerada por IA.
 */
export function construirSessaoLicao(licao, cursoNome = 'JavaScript', errosAnteriores = []) {
  const titulo = licao?.titulo || 'Lição';
  const explicacao = licao?.texto || 'Pratica o conceito passo a passo.';
  const desafio = licao?.desafio || 'Escreve uma instrução válida no editor.';
  const dica = licao?.dica || 'Lê o enunciado com calma.';
  const baseId = licao?.id || 'licao';

  const blocosCorretos = tokenizarDesafio(desafio);
  const distractores = ['var x = ???', 'print()', 'end;', 'return null', 'alert("erro")'];
  const bancoBlocos = baralhar([
    ...blocosCorretos,
    ...distractores.slice(0, Math.max(2, 6 - blocosCorretos.length))
  ]);

  const passos = [
    {
      id: `${baseId}-p1`,
      tipo: 'escolha',
      prompt: `Em ${cursoNome} (${titulo}): qual é o objetivo principal deste passo?`,
      contexto: explicacao,
      opcoes: [
        desafio,
        'Apagar todas as variáveis do projeto',
        'Fechar o servidor sem guardar o ficheiro'
      ],
      respostaCorreta: desafio,
      dica,
      xp: 10
    },
    {
      id: `${baseId}-p2`,
      tipo: 'lacuna',
      prompt: `Completa a lacuna para cumprir: "${desafio}"`,
      prefixo: '// ',
      sufixo: '',
      opcoes: baralhar([
        blocosCorretos[0] || 'const valor = 1',
        'STOP_EXECUTION',
        'undefined_syntax'
      ]),
      respostaCorreta: blocosCorretos[0] || 'const valor = 1',
      dica,
      xp: 10
    },
    {
      id: `${baseId}-p3`,
      tipo: 'ordenar',
      prompt: 'Monta a sequência correta de instruções (toca nos blocos):',
      blocosDisponiveis: bancoBlocos,
      respostaCorreta: blocosCorretos,
      dica,
      xp: 15
    },
    {
      id: `${baseId}-p4`,
      tipo: 'codigo',
      prompt: `Desafio final de ${titulo}: ${desafio}`,
      codigoInicial: `// ${titulo}\n`,
      dica,
      xp: 20
    }
  ];

  // Inclui até 1 questão de revisão de erro anterior no início
  if (errosAnteriores.length > 0) {
    const revisao = {
      ...errosAnteriores[0],
      id: `rev-${errosAnteriores[0].id}`,
      ehRevisao: true
    };
    return [revisao, ...passos];
  }

  return passos;
}

export function validarPassoLocal(passo, resposta) {
  if (passo.tipo === 'escolha' || passo.tipo === 'lacuna') {
    const acertou = String(resposta || '').trim() === String(passo.respostaCorreta).trim();
    return {
      acertou,
      feedback: acertou
        ? 'Boa! Resposta certa e sem hesitar.'
        : `Quase. Observa a dica: ${passo.dica}`
    };
  }

  if (passo.tipo === 'ordenar') {
    const arrResp = Array.isArray(resposta) ? resposta : [];
    const arrEsperado = Array.isArray(passo.respostaCorreta) ? passo.respostaCorreta : [];
    const acertou =
      arrResp.length === arrEsperado.length &&
      arrResp.every((v, idx) => v === arrEsperado[idx]);
    return {
      acertou,
      feedback: acertou
        ? 'Sequência perfeita!'
        : `A ordem não bateu certo. Dica: ${passo.dica}`
    };
  }

  return null; // 'codigo' delega para avaliação IA ou fallback
}
