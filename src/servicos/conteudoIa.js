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
        detalhe = errJson?.erro || errJson?.error ? `: ${errJson.erro || errJson.error}` : ''
      } catch {
        // Ignora corpo não-JSON
      }
      throw new Error(`HTTP ${res.status}${detalhe}`)
    }
    return await res.json()
  } finally {
    clearTimeout(timer)
  }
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
    const data = await fetchJsonWithTimeout(`${baseUrl}/api/ai/pack`, {
      method: 'POST',
      body: JSON.stringify({
        cursoId: curso.id,
        cursoNome: curso.nome,
        nivel: curso.nivel || nivel,
        quantidade: Number(quantidade) || 4,
        provider
      })
    })

    const licoesIa = Array.isArray(data?.licoes)
      ? data.licoes.map((l, idx) => ({
          ...l,
          id: l.id || `${curso.id}-ia-${Date.now()}-${idx}`,
          origem: 'ia'
        }))
      : []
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
      aviso: ''
    }
  } catch (err) {
    const motivo = err?.cause?.message || err?.message || 'Erro desconhecido'
    const anteriores = Array.isArray(cache?.licoes) ? cache.licoes : []
    const extrasLocal = gerarLicoesFallback(curso.id, quantidade)

    writeCache(curso.id, {
      provider: cache?.provider || provider,
      licoes: [...anteriores, ...extrasLocal],
      exercicios: cache?.exercicios || []
    })

    return {
      ...obterPacoteLocal(curso.id),
      aviso: `Sem resposta da IA (${motivo}). Fallback local activo.`
    }
  }
}

export async function avaliarExercicioIa({
  cursoId,
  codigo,
  enunciado,
  perguntaTutor = '',
  provider = 'gemini'
}) {
  const curso = courseById(cursoId)
  const baseUrl = getApiBaseUrl()

  try {
    const data = await fetchJsonWithTimeout(`${baseUrl}/api/ai/grade`, {
      method: 'POST',
      body: JSON.stringify({
        cursoId: curso.id,
        cursoNome: curso.nome,
        codigo: String(codigo || ''),
        enunciado: String(enunciado || ''),
        perguntaTutor: String(perguntaTutor || ''),
        provider
      })
    })

    return {
      ok: true,
      offline: false,
      aprovado: Boolean(data?.aprovado),
      pontuacao: Number(data?.pontuacao ?? 85),
      mascoteState: data?.mascoteState || (data?.aprovado ? 'excited' : 'angryThinking'),
      feedback: data?.feedback || 'Avaliação concluída.',
      proximaDica: data?.proximaDica || ''
    }
  } catch (err) {
    const motivo = err?.cause?.message || err?.message || 'Erro desconhecido'
    const limpo = String(codigo || '').trim()
    const temSaida = /escreva|console\.log|print|retorno|return/i.test(limpo)

    return {
      ok: false,
      offline: true,
      aprovado: temSaida,
      pontuacao: temSaida ? 78 : 55,
      mascoteState: 'thinking',
      feedback: perguntaTutor
        ? `Tutor offline (${motivo}): para "${perguntaTutor}", valida entradas e garanta saída clara em ${curso.nome}.`
        : `Não foi possível avaliar online (${motivo}). Verifica o teu código localmente.`,
      proximaDica: 'Testa casos limite (zero, vazio ou inválido) antes de avançar.'
    }
  }
}

export function limparCacheCursoIa(cursoId) {
  try {
    localStorage.removeItem(`${CACHE_PREFIX}${cursoId}`)
  } catch {
    // Ignora
  }
}
