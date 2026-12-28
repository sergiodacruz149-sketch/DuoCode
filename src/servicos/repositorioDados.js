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
