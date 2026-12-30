import { courseById } from '../dados/cursos.js'
import { obterLicoes } from '../dados/licoes.js'

const CACHE_PREFIX = 'duocode_ia_pack_v2_'
const API_FALLBACK = 'https://duocode-api.onrender.com'
const DEFAULT_TIMEOUT_MS = 45000

function getApiBaseUrl() {
  try {
    const raw = import.meta?.env?.VITE_API_URL
    const base = (raw && String(raw).trim()) || API_FALLBACK
    return base.replace(/\/+$/, '')
  } catch {
    return API_FALLBACK
  }
}

function contemPseudocodigoPortugol(texto = '') {
  return /\b(escreva|leia|cadeia|inteiro|real|logico|caracter|funcao\s+inicio|fimpara|fimenquanto|senao\s+se)\b/i.test(
    String(texto || '')
  )
}

function desafioNativoCurso(curso) {
  const id = String(curso?.id || '').toLowerCase()
  const nome = curso?.nome || 'Curso'
  if (id === 'portugol') return 'escreva("OlÃ¡, Mundo!")'
  if (id === 'csharp' || id === 'dotnet') return 'Console.WriteLine("OlÃ¡, Mundo!");'
  if (id === 'python') return 'print("OlÃ¡, Mundo!")'
  if (id === 'js' || id === 'javascript') return 'console.log("OlÃ¡, Mundo!");'
  if (id === 'ts' || id === 'typescript') return 'const mensagem: string = "OlÃ¡, Mundo!";'
  if (id === 'java') return 'System.out.println("OlÃ¡, Mundo!");'
  if (id === 'cpp' || id === 'c++') return 'std::cout << "OlÃ¡, Mundo!" << std::endl;'
  if (id === 'c') return 'printf("OlÃ¡, Mundo!\\n");'
  if (id === 'sql') return 'SELECT nome FROM alunos;'
  if (id === 'html') return '<h1>OlÃ¡, Mundo!</h1>'
  if (id === 'css') return '.titulo { color: #22c55e; }'
  return `// Exemplo nativo de ${nome}`
}

function sanitizarLicaoParaCurso(licao, curso, idx = 0) {
  const ehPortugol = String(curso?.id || '').toLowerCase() === 'portugol'
  const tituloRaw = String(licao?.titulo || '').trim()
  const desafioRaw = String(licao?.desafio || '').trim()
  const textoRaw = String(licao?.texto || '').trim()

  const contaminado =
    !ehPortugol &&
    (contemPseudocodigoPortugol(tituloRaw) ||
      contemPseudocodigoPortugol(desafioRaw) ||
      contemPseudocodigoPortugol(textoRaw))

  const desafioLimpo =
    !desafioRaw || contaminado ? desafioNativoCurso(curso) : desafioRaw

  const tituloLimpo =
    !tituloRaw || contaminado
      ? `PrÃ¡tica de ${curso.nome} #${idx + 1}`
      : tituloRaw

  const textoLimpo =
    !textoRaw || contaminado
      ? `Aprende a estrutura, tipos e saÃ­da padrÃ£o em ${curso.nome} com exemplos reais.`
      : textoRaw

  return {
    ...licao,
    id: licao?.id || `${curso.id}-ia-${Date.now()}-${idx}`,
    cursoId: curso.id,
    titulo: tituloLimpo,
    texto: textoLimpo,
    desafio: desafioLimpo,
    origem: 'ia'
  }
}

function readCache(cursoId) {
  try {
    const raw = localStorage.getItem(`${CACHE_PREFIX}${cursoId}`)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed || !Array.isArray(parsed.licoes)) return null
    return parsed
  } catch {
    return null
  }
}

function writeCache(cursoId, payload) {
  try {
    localStorage.setItem(
      `${CACHE_PREFIX}${cursoId}`,
      JSON.stringify({
        ...payload,
        cursoId,
        atualizadoEm: new Date().toISOString()
      })
    )
  } catch {
    // Ignora erros de quota/armazenamento no navegador
  }
}

async function fetchJsonWithTimeout(url, options = {}, timeoutMs = DEFAULT_TIMEOUT_MS) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(new Error(`Timeout apÃ³s ${timeoutMs}ms`)), timeoutMs)

  try {
    const res = await fetch(url, {
      ...options,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {})
      }
    })

    if (!res.ok) {
      let detalhe = ''
      try {
        const errJson = await res.json()
        const msg = errJson?.erro || errJson?.error || errJson?.message
        detalhe = msg ? `: ${msg}` : ''
      } catch {
        // Ignora corpo nÃ£o-JSON
      }
      const err = new Error(`HTTP ${res.status}${detalhe}`)
      err.status = res.status
      throw err
    }
    return await res.json()
  } finally {
    clearTimeout(timer)
  }
}

async function postComFallbackRotas(baseUrl, rotas, payload) {
  let ultimoErro = null
  for (const rota of rotas) {
    try {
      return await fetchJsonWithTimeout(`${baseUrl}${rota}`, {
        method: 'POST',
        body: JSON.stringify(payload)
      })
    } catch (err) {
      ultimoErro = err
      if (err?.status && err.status !== 404 && err.status !== 502 && err.status !== 503) {
        throw err
      }
    }
  }
  throw ultimoErro || new Error('Rota de IA indisponÃ­vel')
}

function gerarLicoesFallback(cursoId, quantidade = 4) {
  const curso = courseById(cursoId)
  const base = Date.now()
  const desafio = desafioNativoCurso(curso)
  return Array.from({ length: quantidade }, (_, i) =>
    sanitizarLicaoParaCurso(
      {
        id: `${curso.id}-ia-local-${base}-${i + 1}`,
        titulo: `Desafio ${curso.nome} #${i + 1}`,
        tipo: 'PrÃ¡tica guiada',
        xp: 25 + i * 5,
        desafio,
        dicaTutor: `Usa apenas a sintaxe nativa de ${curso.nome}.`
      },
      curso,
      i
    )
  )
}

function respostaContextualLocal({ curso, codigo, enunciado, perguntaTutor }) {
  const pergunta = String(perguntaTutor || '').trim()
  const tema = enunciado || 'fase atual'
  const isBug = /bug|erro|falha|errad|caÃ§ar/i.test(pergunta)
  const isExplicar = /3 pontos|explica|explain|resum/i.test(pergunta)

  if (isExplicar) {
    return {
      ok: true,
      offline: true,
      aprovado: true,
      pontuacao: null,
      mascoteState: 'enthusiastic',
      feedback:
        `Resumo de "${tema}" (${curso.nome}):\n` +
        `1. Identifica os dados de entrada e o tipo nativo de ${curso.nome}.\n` +
        `2. Aplica a regra principal (condiÃ§Ã£o, ciclo ou funÃ§Ã£o).\n` +
        `3. Valida a saÃ­da antes de avanÃ§ar.`,
      proximaDica: 'Testa um caso simples no editor livre para confirmar a lÃ³gica.'
    }
  }

  if (isBug) {
    return {
      ok: false, offline: true, erroIa: true, aprovado: false, pontuacao: null,
      mascoteState: 'determined',
      feedback:
        `Pontos de atenÃ§Ã£o em ${curso.nome}:\n` +
        `â€¢ VariÃ¡veis nÃ£o inicializadas ou tipos incompatÃ­veis.\n` +
        `â€¢ Blocos/chaves mal fechados ou condiÃ§Ãµes de paragem em falta.\n` +
        (String(codigo || '').trim()
          ? 'â€¢ RevÃª a primeira linha que altera o estado ou o retorno.'
          : 'â€¢ Ainda nÃ£o hÃ¡ cÃ³digo preenchido para esta fase.'),
      proximaDica: 'Corrige uma alteraÃ§Ã£o de cada vez e volta a testar.'
    }
  }

  return {
    ok: false,
    erroIa: true,
    offline: true,
    aprovado: false,
    pontuacao: null,
    mascoteState: 'curious',
    feedback:
      `Sobre "${pergunta || tema}" em ${curso.nome}:\n` +
      `MantÃ©m o foco no objetivo da fase (${tema}). Se colares o teu cÃ³digo ou erro exato, indico a correÃ§Ã£o direta.`,
    proximaDica: 'Usa "Explicar fase" ou "CaÃ§ar bug" para um passo a passo.'
  }
}

export function obterPacoteLocal(cursoId) {
  const curso = courseById(cursoId)
  const cache = readCache(curso.id)
  const extrasIa = Array.isArray(cache?.licoes)
    ? cache.licoes.map((l, idx) => sanitizarLicaoParaCurso(l, curso, idx))
    : []
  const licoesCombinadas = obterLicoes(curso.id, extrasIa)
  const exerciciosIa = Array.isArray(cache?.exercicios) ? cache.exercicios : []

  return {
    cursoId: curso.id,
    cursoNome: curso.nome,
    origem: extrasIa.length > 0 ? 'cache-ia' : 'local',
    atualizadoEm: cache?.atualizadoEm || null,
    licoes: extrasIa,
    licoesCompletas: licoesCombinadas,
    exerciciosIa
  }
}

export async function gerarPacoteCursoIa({
  cursoId,
  nivel = 'Iniciante',
  quantidade = 4,
  idioma = 'pt-PT',
  provider = 'gemini',
  forcarAtualizacao = false
}) {
  const curso = courseById(cursoId)
  const cache = readCache(curso.id)

  if (!forcarAtualizacao && cache && Array.isArray(cache.licoes) && cache.licoes.length > 0) {
    return obterPacoteLocal(curso.id)
  }

  const baseUrl = getApiBaseUrl()

  try {
    const data = await postComFallbackRotas(
      baseUrl,
      ['/api/ai/pack', '/api/ai/course-pack', '/ai/pack'],
      {
        cursoId: curso.id,
        cursoNome: curso.nome,
        nivel: curso.nivel || nivel,
        quantidade: Number(quantidade) || 4,
        idioma,
        provider
      }
    )

    const listaBruta = Array.isArray(data?.licoes)
      ? data.licoes
      : Array.isArray(data?.lessons)
        ? data.lessons
        : []

    const licoesIa = listaBruta.map((l, idx) => sanitizarLicaoParaCurso(l, curso, idx))
    const exerciciosIa = Array.isArray(data?.exercicios) ? data.exercicios : []

    const anteriores = Array.isArray(cache?.licoes)
      ? cache.licoes.map((l, idx) => sanitizarLicaoParaCurso(l, curso, idx))
      : []
    const mapa = new Map()
    for (const item of [...anteriores, ...licoesIa]) {
      mapa.set(item.id, item)
    }

    writeCache(curso.id, {
      provider: data?.provider || provider,
      licoes: [...mapa.values()],
      exercicios: exerciciosIa
    })

    return {
      ...obterPacoteLocal(curso.id),
      online: true,
      aviso: ''
    }
  } catch (err) {
    const motivo = err?.cause?.message || err?.message || 'Erro desconhecido'
    const anteriores = Array.isArray(cache?.licoes)
      ? cache.licoes.map((l, idx) => sanitizarLicaoParaCurso(l, curso, idx))
      : []
    const extrasLocal = anteriores.length > 0 ? [] : gerarLicoesFallback(curso.id, quantidade)

    if (extrasLocal.length > 0) {
      writeCache(curso.id, {
        provider: cache?.provider || provider,
        licoes: extrasLocal,
        exercicios: cache?.exercicios || []
      })
    }

    return {
      ...obterPacoteLocal(curso.id),
      online: false,
      aviso: `IA online indisponÃ­vel (${motivo}).`
    }
  }
}

export async function avaliarExercicioIa({
  cursoId,
  codigo,
  enunciado,
  perguntaTutor = '',
  idioma = 'pt-PT',
  provider = 'gemini'
}) {
  const curso = courseById(cursoId)
  const baseUrl = getApiBaseUrl()

  try {
    const data = await postComFallbackRotas(
      baseUrl,
      ['/api/ai/grade', '/api/ai/evaluate', '/api/ai/tutor', '/ai/grade'],
      {
        cursoId: curso.id,
        cursoNome: curso.nome,
        codigo: String(codigo || ''),
        enunciado: String(enunciado || ''),
        perguntaTutor: String(perguntaTutor || ''),
        idioma,
        provider
      }
    )

    const aprovado = Boolean(data?.aprovado ?? data?.approved ?? true)
    return {
      ok: true,
      offline: false,
      aprovado,
      pontuacao: data?.pontuacao != null || data?.score != null ? Number(data?.pontuacao ?? data?.score) : null,
      mascoteState: data?.mascoteState || (aprovado ? 'excited' : 'angryThinking'),
      feedback: String(data?.feedback || data?.resposta || data?.message || 'AvaliaÃ§Ã£o concluÃ­da.'),
      proximaDica: String(data?.proximaDica || data?.dica || '')
    }
  } catch {
    return respostaContextualLocal({ curso, codigo, enunciado, perguntaTutor })
  }
}

export function limparCacheCursoIa(cursoId) {
  try {
    localStorage.removeItem(`${CACHE_PREFIX}${cursoId}`)
    localStorage.removeItem(`duocode_ia_pack_v1_${cursoId}`)
  } catch {
    // Ignora
  }
}

