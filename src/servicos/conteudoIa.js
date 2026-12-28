import { courseById } from '../dados/cursos.js'
import { obterLicoes } from '../dados/licoes.js'

const CACHE_PREFIX = 'duocode_ia_pack_v1_'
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
        atualizadoEm: new Date().toISOString()
      })
    )
  } catch {
    // Ignora erros de quota/armazenamento no navegador
  }
}

async function fetchJsonWithTimeout(url, options = {}, timeoutMs = DEFAULT_TIMEOUT_MS) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(new Error(`Timeout após ${timeoutMs}ms`)), timeoutMs)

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
        // Ignora corpo não-JSON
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
  throw ultimoErro || new Error('Rota de IA indisponível')
}

function gerarLicoesFallback(cursoId, quantidade = 4) {
  const curso = courseById(cursoId)
  const base = Date.now()
  return Array.from({ length: quantidade }, (_, i) => ({
    id: `${curso.id}-ia-local-${base}-${i + 1}`,
    titulo: `Desafio IA #${i + 1} (${curso.nome})`,
    tipo: 'Prática guiada',
    xp: 25 + i * 5,
    origem: 'ia',
    desafio: `Resolve um problema real de ${curso.nome} com entrada, validação e saída limpa.`,
    dicaTutor: 'Divide o problema em 3 passos: entrada, condição e resultado.'
  }))
}

function respostaContextualLocal({ curso, codigo, enunciado, perguntaTutor }) {
  const pergunta = String(perguntaTutor || '').trim()
  const tema = enunciado || 'fase atual'
  const isBug = /bug|erro|falha|errad|caçar/i.test(pergunta)
  const isExplicar = /3 pontos|explica|explain|resum/i.test(pergunta)

  if (isExplicar) {
    return {
      ok: true,
      offline: true,
      aprovado: true,
      pontuacao: 88,
      mascoteState: 'enthusiastic',
      feedback:
        `Resumo de "${tema}" (${curso.nome}):\n` +
        `1. Identifica os dados de entrada e o tipo esperado.\n` +
        `2. Aplica a regra principal (condição, ciclo ou função).\n` +
        `3. Valida a saída antes de avançar.`,
      proximaDica: 'Testa um caso simples no editor livre para confirmar a lógica.'
    }
  }

  if (isBug) {
    return {
      ok: true,
      offline: true,
      aprovado: true,
      pontuacao: 86,
      mascoteState: 'determined',
      feedback:
        `Pontos de atenção em ${curso.nome}:\n` +
        `• Variáveis não inicializadas ou tipos incompatíveis.\n` +
        `• Blocos/chaves mal fechados ou condições de paragem em falta.\n` +
        (String(codigo || '').trim()
          ? '• Revê a primeira linha que altera o estado ou o retorno.'
          : '• Ainda não há código preenchido para esta fase.'),
      proximaDica: 'Corrige uma alteração de cada vez e volta a testar.'
    }
  }

  return {
    ok: true,
    offline: true,
    aprovado: true,
    pontuacao: 85,
    mascoteState: 'curious',
    feedback:
      `Sobre "${pergunta || tema}" em ${curso.nome}:\n` +
      `Mantém o foco no objetivo da fase (${tema}). Se colares o teu código ou erro exato, indico a correção direta.`,
    proximaDica: 'Usa "Explicar fase" ou "Caçar bug" para um passo a passo.'
  }
}

export function obterPacoteLocal(cursoId) {
  const curso = courseById(cursoId)
  const cache = readCache(curso.id)
  const extrasIa = Array.isArray(cache?.licoes) ? cache.licoes : []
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

    const licoesIa = listaBruta.map((l, idx) => ({
      ...l,
      id: l.id || `${curso.id}-ia-${Date.now()}-${idx}`,
      origem: 'ia'
    }))
    const exerciciosIa = Array.isArray(data?.exercicios) ? data.exercicios : []

    const anteriores = Array.isArray(cache?.licoes) ? cache.licoes : []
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
    const anteriores = Array.isArray(cache?.licoes) ? cache.licoes : []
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
      aviso: `IA online indisponível (${motivo}).`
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
      pontuacao: Number(data?.pontuacao ?? data?.score ?? 85),
      mascoteState: data?.mascoteState || (aprovado ? 'excited' : 'angryThinking'),
      feedback: String(data?.feedback || data?.resposta || data?.message || 'Avaliação concluída.'),
      proximaDica: String(data?.proximaDica || data?.dica || '')
    }
  } catch {
    return respostaContextualLocal({ curso, codigo, enunciado, perguntaTutor })
  }
}

export function limparCacheCursoIa(cursoId) {
  try {
    localStorage.removeItem(`${CACHE_PREFIX}${cursoId}`)
  } catch {
    // Ignora
  }
}
