export function ehTemplateStub(codigo) {
  const s = String(codigo || '').trim()
  if (!s) return true
  return /^\/\/[^\n]*\r?\n\s*const curso\s*=\s*['"][^'"]+['"];?\s*\r?\n\s*console\.log\([^\n]*\);?\s*$/i.test(s)
}

export function normalizarCodigoCurso(cursoId, codigo) {
  const id = String(cursoId || '').toLowerCase()
  if (!ehTemplateStub(codigo)) return String(codigo || '')

  if (id === 'python' || id.includes('py')) {
    return `curso = "${id}"\nprint("Praticando", curso)`
  }
  if (id === 'html' || id.includes('css')) {
    return `<!doctype html><html><body style="font-family:sans-serif;padding:16px"><h3>Curso ${id}</h3><p>Praticando HTML/CSS no DuoCode.</p></body></html>`
  }
  if (id.includes('sql')) {
    return `SELECT '${id}' AS curso, 1 AS ok;`
  }
  if (/linux|bash|shell|terminal|devops|docker|git/.test(id)) {
    return `pwd\necho "Praticando ${id}"`
  }
  return String(codigo || '')
}

function escaparHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

function simularTerminal(codigo) {
  const linhas = String(codigo || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('#') && !l.startsWith('//'))

  const saidas = []
  for (const linha of linhas) {
    if (linha === 'pwd') {
      saidas.push('/workspace/duocode')
    } else if (/^ls\b/.test(linha)) {
      saidas.push('README.md  src  package.json')
    } else if (/^git status\b/.test(linha)) {
      saidas.push('On branch main\nnothing to commit, working tree clean')
    } else {
      const m = linha.match(/^echo\s+(.+)$/i)
      if (m) saidas.push(m[1].replace(/^["']|["']$/g, ''))
    }
  }
  return saidas
}

export function resumirAnalise(cursoId, codigo) {
  const linhas = String(codigo || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)

  const saidas = []
  for (const l of linhas) {
    const m = l.match(
      /(?:console\.log|print|echo|Console\.Write(?:Line)?|fmt\.Print(?:ln)?|System\.out\.print(?:ln)?|escreva(?:ln)?)\((.*)\)/i
    )
    if (m) {
      saidas.push(m[1].replace(/^["']|["']$/g, ''))
    }
  }

  const cab = `[${String(cursoId || 'curso').toUpperCase()}] ${linhas.length} linha(s) analisada(s).`
  if (saidas.length) {
    return `${cab}\nSaída prevista:\n${saidas.join('\n')}`
  }
  return `${cab}\nEstrutura válida para laboratório (execução nativa completa requer runtime externo).`
}

export async function executarCodigoLivre({ cursoId, codigo }) {
  const id = String(cursoId || 'js').toLowerCase()
  const bruto = String(codigo || '')
  const limpo = normalizarCodigoCurso(id, bruto)

  if (id === 'html' || id.includes('css')) {
    const temTags = /<html|<body|<h[1-6]|<div|<p|<section|<main|<span/i.test(limpo)
    const html = temTags ? limpo : `<pre>${escaparHtml(limpo)}</pre>`
    return {
      ok: true,
      tipo: 'html',
      html,
      saida: 'Pré-visualização HTML/CSS pronta.'
    }
  }

  if (id === 'python' || id.includes('py')) {
    const semJs = limpo
      .split(/\r?\n/)
      .filter((l) => !/^\s*\/\//.test(l) && !/^\s*const\s+/.test(l))
      .join('\n')

    if (typeof window !== 'undefined' && typeof window.executarPythonLivre === 'function') {
      try {
        const out = await window.executarPythonLivre(semJs)
        return { ok: true, tipo: 'python', saida: String(out ?? 'OK') }
      } catch (e) {
        return {
          ok: false,
          tipo: 'python',
          saida: `Erro Python: ${e && e.message ? e.message : String(e)}`
        }
      }
    }
    return { ok: true, tipo: 'python', saida: resumirAnalise(id, semJs) }
  }

  if (id.includes('sql') && typeof window !== 'undefined' && typeof window.executarSqlLivre === 'function') {
    try {
      const out = await window.executarSqlLivre(limpo)
      return { ok: true, tipo: 'sql', saida: String(out ?? 'OK') }
    } catch (e) {
      return {
        ok: false,
        tipo: 'sql',
        saida: `Erro SQL: ${e && e.message ? e.message : String(e)}`
      }
    }
  }

  if (/linux|bash|shell|terminal|devops|docker|git/.test(id)) {
    const cmdOut = simularTerminal(limpo)
    const base = resumirAnalise(id, limpo)
    return {
      ok: true,
      tipo: 'terminal',
      saida: cmdOut.length ? `${base}\nTerminal:\n${cmdOut.join('\n')}` : base
    }
  }

  return {
    ok: true,
    tipo: 'curso',
    saida: resumirAnalise(id, limpo)
  }
}
