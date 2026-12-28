const ESTADO_PREFIX = 'duocode_estado_jogo_v1_'
const ERROS_PREFIX = 'duocode_fila_erros_v1_'
const TOKEN_KEY = 'duocode_auth_token_v1'

function getApiBaseUrl() {
  try {
    return (import.meta?.env?.VITE_API_URL || '').replace(/\/+$/, '')
  } catch {
    return ''
  }
}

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

export function estadoJogoPadrao() {
  return {
    xpTotal: 0,
    coracoes: 5,
    ofensivaDias: 1,
    ultimoDiaAtivo: new Date().toISOString().slice(0, 10),
    modoTreinoSemVidas: false,
    somAtivo: true,
    concluidasIds: [],
    perfeitasIds: []
  }
}

export function carregarEstadoJogo(cursoId) {
  try {
    const raw = localStorage.getItem(`${ESTADO_PREFIX}${cursoId}`)
    if (!raw) return estadoJogoPadrao()
    return { ...estadoJogoPadrao(), ...JSON.parse(raw) }
  } catch {
    return estadoJogoPadrao()
  }
}

export function guardarEstadoJogo(cursoId, estado) {
  const proximo = { ...estadoJogoPadrao(), ...estado }
  try {
    localStorage.setItem(`${ESTADO_PREFIX}${cursoId}`, JSON.stringify(proximo))
  } catch {}
  sincronizarProgressoOnline(cursoId, proximo, carregarFilaErros(cursoId))
  return proximo
}

export function carregarFilaErros(cursoId) {
  try {
    const raw = localStorage.getItem(`${ERROS_PREFIX}${cursoId}`)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function guardarFilaErros(cursoId, fila) {
  const limpa = Array.isArray(fila) ? fila.slice(0, 30) : []
  try {
    localStorage.setItem(`${ERROS_PREFIX}${cursoId}`, JSON.stringify(limpa))
  } catch {}
  return limpa
}

export function registarErroQuestao(cursoId, questao) {
  if (!questao?.id) return carregarFilaErros(cursoId)
  const atual = carregarFilaErros(cursoId)
  const semDuplicado = atual.filter((item) => item.id !== questao.id)
  return guardarFilaErros(cursoId, [{ ...questao, registadoEm: Date.now() }, ...semDuplicado])
}

export function removerErroQuestao(cursoId, questaoId) {
  const atual = carregarFilaErros(cursoId)
  return guardarFilaErros(
    cursoId,
    atual.filter((item) => item.id !== questaoId)
  )
}

export async function sincronizarProgressoOnline(cursoId, estado, filaErros = []) {
  const baseUrl = getApiBaseUrl()
  const token = obterTokenAuth()
  if (!baseUrl || !token || (typeof navigator !== 'undefined' && !navigator.onLine)) return false

  try {
    const res = await fetch(`${baseUrl}/api/progress/sync`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ cursoId, estado, filaErros })
    })
    return res.ok
  } catch {
    return false
  }
}

export async function carregarProgressoOnline(cursoId) {
  const baseUrl = getApiBaseUrl()
  const token = obterTokenAuth()
  if (!baseUrl || !token || (typeof navigator !== 'undefined' && !navigator.onLine)) return null

  try {
    const res = await fetch(`${baseUrl}/api/progress/${encodeURIComponent(cursoId)}`, {
      headers: { Authorization: `Bearer ${token}` }
    })
    if (!res.ok) return null
    const data = await res.json()
    const row = data?.progress
    if (!row) return null

    const local = carregarEstadoJogo(cursoId)
    const concluidas = [...new Set([...(local.concluidasIds || []), ...(row.concluidas_ids || [])])]
    const perfeitas = [...new Set([...(local.perfeitasIds || []), ...(row.perfeitas_ids || [])])]

    const merged = {
      ...local,
      xpTotal: Math.max(Number(local.xpTotal || 0), Number(row.xp_total || 0)),
      coracoes: Number(row.coracoes ?? local.coracoes ?? 5),
      ofensivaDias: Math.max(Number(local.ofensivaDias || 1), Number(row.ofensiva_dias || 1)),
      modoTreinoSemVidas: Boolean(row.modo_treino_sem_vidas),
      somAtivo: row.som_ativo !== false,
      concluidasIds: concluidas,
      perfeitasIds: perfeitas
    }

    try {
      localStorage.setItem(`${ESTADO_PREFIX}${cursoId}`, JSON.stringify(merged))
    } catch {}
    if (Array.isArray(row.fila_erros)) guardarFilaErros(cursoId, row.fila_erros)
    return merged
  } catch {
    return null
  }
}
