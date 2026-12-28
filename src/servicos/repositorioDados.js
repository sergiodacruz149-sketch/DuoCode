const TOKEN_KEY = 'duocode_auth_token_v1'
const ESTADO_PREFIX = 'duocode_estado_jogo_v1_'
const FILA_ERROS_PREFIX = 'duocode_fila_erros_v1_'

const ESTADO_PADRAO = {
  coracoes: 5,
  xpTotal: 0,
  concluidasIds: [],
  perfeitasIds: [],
  modoTreinoSemVidas: false,
  somAtivo: true
}

function getApiBaseUrl() {
  const fallback = 'https://duocode-api.onrender.com'
  try {
    const raw = import.meta?.env?.VITE_API_URL
    const base = (raw && String(raw).trim()) || fallback
    return base.replace(/\/+$/, '')
  } catch {
    return fallback
  }
}

/* ==================== AUTENTICAÇÃO ==================== */

export function guardarTokenAuth(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token)
    else localStorage.removeItem(TOKEN_KEY)
  } catch {}
}

export function obterTokenAuth() {
  try {
    return localStorage.getItem(TOKEN_KEY) || ''
  } catch {
    return ''
  }
}

export function limparSessaoAuth() {
  guardarTokenAuth('')
  try {
    localStorage.removeItem('duocode_user_logado')
  } catch {}
}

export async function apiFetchAuth(path, options = {}) {
  const baseUrl = getApiBaseUrl()
  const token = obterTokenAuth()
  const headers = new Headers(options.headers || {})

  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`)
  }

  const res = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers
  })

  if (res.status === 401) {
    guardarTokenAuth('')
  }

  return res
}

/* ==================== ESTADO DO JOGO ==================== */

export function carregarEstadoJogo(cursoId = 'js') {
  try {
    const raw = localStorage.getItem(`${ESTADO_PREFIX}${cursoId}`)
    if (!raw) return { ...ESTADO_PADRAO }
    const parsed = JSON.parse(raw)
    return { ...ESTADO_PADRAO, ...(parsed && typeof parsed === 'object' ? parsed : {}) }
  } catch {
    return { ...ESTADO_PADRAO }
  }
}

export function guardarEstadoJogo(cursoId = 'js', estado = {}) {
  try {
    const finalEstado = { ...ESTADO_PADRAO, ...(estado && typeof estado === 'object' ? estado : {}) }
    localStorage.setItem(`${ESTADO_PREFIX}${cursoId}`, JSON.stringify(finalEstado))
  } catch {}
}

/* ==================== PROGRESSO ONLINE ==================== */

export async function carregarProgressoOnline(cursoId = 'js') {
  const token = obterTokenAuth()
  if (!token) return null
  try {
    const res = await apiFetchAuth(`/api/progress/${encodeURIComponent(cursoId)}`)
    if (!res.ok) return null
    const data = await res.json().catch(() => null)
    const remoto = data?.progress || data?.estado || null
    if (!remoto || typeof remoto !== 'object') return null

    const local = carregarEstadoJogo(cursoId)
    const mesclado = {
      ...local,
      ...remoto,
      concluidasIds: [
        ...new Set([
          ...(Array.isArray(local.concluidasIds) ? local.concluidasIds : []),
          ...(Array.isArray(remoto.concluidasIds) ? remoto.concluidasIds : [])
        ])
      ],
      perfeitasIds: [
        ...new Set([
          ...(Array.isArray(local.perfeitasIds) ? local.perfeitasIds : []),
          ...(Array.isArray(remoto.perfeitasIds) ? remoto.perfeitasIds : [])
        ])
      ]
    }
    guardarEstadoJogo(cursoId, mesclado)
    return mesclado
  } catch {
    return null
  }
}

/* ==================== FILA DE ERROS ==================== */

export function carregarFilaErros(cursoId = 'js') {
  try {
    const raw = localStorage.getItem(`${FILA_ERROS_PREFIX}${cursoId}`)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function registarErroQuestao(cursoId = 'js', questao) {
  if (!questao) return carregarFilaErros(cursoId)
  try {
    const atual = carregarFilaErros(cursoId)
    const id = questao.id || questao.questaoId || JSON.stringify(questao)
    const filtrado = atual.filter((item) => (item?.id || item?.questaoId) !== id)
    const proximo = [...filtrado, { ...questao, id, registadoEm: Date.now() }]
    localStorage.setItem(`${FILA_ERROS_PREFIX}${cursoId}`, JSON.stringify(proximo))
    return proximo
  } catch {
    return carregarFilaErros(cursoId)
  }
}

export function removerErroQuestao(cursoId = 'js', questaoId) {
  try {
    const atual = carregarFilaErros(cursoId)
    const proximo = atual.filter((item) => (item?.id || item?.questaoId) !== questaoId)
    localStorage.setItem(`${FILA_ERROS_PREFIX}${cursoId}`, JSON.stringify(proximo))
    return proximo
  } catch {
    return carregarFilaErros(cursoId)
  }
}
