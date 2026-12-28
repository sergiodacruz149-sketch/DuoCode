import { useEffect, useState } from 'react'
import { apiFetchAuth, limparSessaoAuth, obterTokenAuth } from '../servicos/repositorioDados.js'

export default function Comunidades({ user, onSessaoExpirada }) {
  const [grupos, setGrupos] = useState([])
  const [grupoAtivo, setGrupoAtivo] = useState(null)
  const [mensagens, setMensagens] = useState([])
  const [texto, setTexto] = useState('')
  const [erro, setErro] = useState('')
  const [sessaoExpirada, setSessaoExpirada] = useState(false)

  const [mostrarNovoGrupo, setMostrarNovoGrupo] = useState(false)
  const [novoNome, setNovoNome] = useState('')
  const [novaDesc, setNovaDesc] = useState('')

  const [modoProjeto, setModoProjeto] = useState(false)
  const [projTitulo, setProjTitulo] = useState('')
  const [projLang, setProjLang] = useState('JavaScript')
  const [projCodigo, setProjCodigo] = useState('')
  const [projLink, setProjLink] = useState('')

  async function apiFetch(path, options = {}) {
    const token = obterTokenAuth()
    if (!token) {
      setSessaoExpirada(true)
      throw new Error('Sessão inválida ou expirada. Termina e volta a iniciar sessão.')
    }

    const res = await apiFetchAuth(path, options)
    const data = await res.json().catch(() => ({}))

    if (res.status === 401) {
      limparSessaoAuth()
      setSessaoExpirada(true)
      if (typeof onSessaoExpirada === 'function') onSessaoExpirada()
      throw new Error(data?.error || 'Sessão inválida ou expirada.')
    }

    if (!res.ok) {
      throw new Error(data?.error || 'Erro ao comunicar com o servidor.')
    }

    setSessaoExpirada(false)
    return data
  }

  async function carregarGrupos() {
    try {
      setErro('')
      const data = await apiFetch('/api/groups')
      const lista = Array.isArray(data.groups) ? data.groups : []
      setGrupos(lista)
      setGrupoAtivo((atual) => atual || lista[0] || null)
    } catch (e) {
      setErro(e.message)
    }
  }

  async function carregarMensagens(groupId) {
    if (!groupId) return
    try {
      const data = await apiFetch(`/api/groups/${encodeURIComponent(groupId)}/messages`)
      setMensagens(Array.isArray(data.messages) ? data.messages : [])
    } catch (e) {
      setErro(e.message)
    }
  }

  useEffect(() => {
    carregarGrupos()
  }, [])

  useEffect(() => {
    if (!grupoAtivo?.id || sessaoExpirada) return
    let ativo = true

    const buscar = async () => {
      try {
        const data = await apiFetch(`/api/groups/${encodeURIComponent(grupoAtivo.id)}/messages`)
        if (ativo) setMensagens(Array.isArray(data.messages) ? data.messages : [])
      } catch (e) {
        if (ativo) setErro(e.message)
      }
    }

    buscar()
    const timer = setInterval(buscar, 4000)

    return () => {
      ativo = false
      clearInterval(timer)
    }
  }, [grupoAtivo?.id, sessaoExpirada])

  async function criarGrupo(e) {
    e.preventDefault()
    setErro('')
    if (!novoNome.trim()) return
    try {
      const data = await apiFetch('/api/groups', {
        method: 'POST',
        body: JSON.stringify({ nome: novoNome.trim(), descricao: novaDesc.trim() })
      })
      setNovoNome('')
      setNovaDesc('')
      setMostrarNovoGrupo(false)
      await carregarGrupos()
      if (data?.group) setGrupoAtivo(data.group)
    } catch (e) {
      setErro(e.message)
    }
  }

  async function enviarMensagem(e) {
    e.preventDefault()
    setErro('')
    if (!grupoAtivo?.id) return
    try {
      if (modoProjeto) {
        if (!projTitulo.trim() && !projCodigo.trim()) return
        await apiFetch(`/api/groups/${encodeURIComponent(grupoAtivo.id)}/messages`, {
          method: 'POST',
          body: JSON.stringify({
            tipo: 'projeto',
            conteudo: texto.trim() || `Partilhou o projeto: ${projTitulo.trim()}`,
            projectMeta: {
              titulo: projTitulo.trim() || 'Projeto sem título',
              linguagem: projLang,
              codigo: projCodigo,
              link: projLink.trim()
            }
          })
        })
        setProjTitulo('')
        setProjCodigo('')
        setProjLink('')
        setTexto('')
        setModoProjeto(false)
      } else {
        if (!texto.trim()) return
        await apiFetch(`/api/groups/${encodeURIComponent(grupoAtivo.id)}/messages`, {
          method: 'POST',
          body: JSON.stringify({ tipo: 'texto', conteudo: texto.trim() })
        })
        setTexto('')
      }
      await carregarMensagens(grupoAtivo.id)
    } catch (e) {
      setErro(e.message)
    }
  }

  return (
    <div className="page-content">
      <div className="page-title" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <div className="card-kicker">REDE DUOCODE</div>
          <h1>Comunidades &amp; Grupos 💬</h1>
          <p className="muted">Conversa, cria grupos de estudo e partilha os teus projetos.</p>
        </div>
        <button
          className="primary-btn"
          style={{ width: 'auto', padding: '10px 18px' }}
          onClick={() => setMostrarNovoGrupo((v) => !v)}
          disabled={sessaoExpirada}
        >
          {mostrarNovoGrupo ? 'Fechar' : '+ Novo grupo'}
        </button>
      </div>

      {erro && (
        <div className="error-msg" style={{ marginBottom: 12 }}>
          {erro}
        </div>
      )}

      {mostrarNovoGrupo && (
        <form onSubmit={criarGrupo} className="editor-panel" style={{ marginBottom: 16, padding: 16, display: 'grid', gap: 10 }}>
          <input
            placeholder="Nome do grupo (ex: Turma de Python Angola)"
            value={novoNome}
            onChange={(e) => setNovoNome(e.target.value)}
            style={{ padding: 10, borderRadius: 10, border: '1px solid #cbd5e1' }}
          />
          <input
            placeholder="Descrição curta (opcional)"
            value={novaDesc}
            onChange={(e) => setNovaDesc(e.target.value)}
            style={{ padding: 10, borderRadius: 10, border: '1px solid #cbd5e1' }}
          />
          <button type="submit" className="primary-btn" style={{ width: 'fit-content', padding: '10px 20px' }}>
            Criar grupo
          </button>
        </form>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(220px, 280px) 1fr', gap: 16 }}>
        <aside className="editor-panel" style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 520, overflowY: 'auto' }}>
          <strong>Grupos ({grupos.length})</strong>
          {grupos.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => setGrupoAtivo(g)}
              style={{
                textAlign: 'left',
                padding: '10px 12px',
                borderRadius: 10,
                border: grupoAtivo?.id === g.id ? '2px solid #10b981' : '1px solid #e2e8f0',
                background: grupoAtivo?.id === g.id ? '#ecfdf5' : '#fff',
                cursor: 'pointer'
              }}
            >
              <div style={{ fontWeight: 700, color: '#0f172a' }}>{g.nome}</div>
              <small style={{ color: '#64748b' }}>{g.membros_count || 0} membros</small>
            </button>
          ))}
        </aside>

        <section className="editor-panel" style={{ padding: 16, display: 'flex', flexDirection: 'column', minHeight: 520 }}>
          {grupoAtivo ? (
            <>
              <div style={{ borderBottom: '1px solid #e2e8f0', paddingBottom: 10, marginBottom: 12 }}>
                <h3 style={{ margin: 0 }}>{grupoAtivo.nome}</h3>
                {grupoAtivo.descricao && <small className="muted">{grupoAtivo.descricao}</small>}
              </div>

              <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 12, maxHeight: 340 }}>
                {mensagens.length === 0 && <p className="muted">Ainda sem mensagens. Sê o primeiro a escrever!</p>}
                {mensagens.map((m) => {
                  const ehMinha = m.autor_nome === user?.nome
                  return (
                    <div
                      key={m.id}
                      style={{
                        display: 'flex',
                        gap: 10,
                        alignItems: 'flex-start',
                        alignSelf: ehMinha ? 'flex-end' : 'flex-start',
                        maxWidth: '82%'
                      }}
                    >
                      {!ehMinha && (
                        m.autor_avatar ? (
                          <img src={m.autor_avatar} alt={m.autor_nome} style={{ width: 34, height: 34, borderRadius: '50%', objectFit: 'cover' }} />
                        ) : (
                          <div className="user-avatar" style={{ width: 34, height: 34, fontSize: 13 }}>
                            {(m.autor_nome || '?').slice(0, 1).toUpperCase()}
                          </div>
                        )
                      )}
                      <div
                        style={{
                          padding: '10px 14px',
                          borderRadius: 14,
                          background: ehMinha ? '#0f172a' : '#f1f5f9',
                          color: ehMinha ? '#fff' : '#0f172a'
                        }}
                      >
                        <div style={{ fontSize: 11, opacity: 0.75, marginBottom: 4 }}>{m.autor_nome}</div>
                        <div>{m.conteudo}</div>
                        {m.tipo === 'projeto' && m.project_meta && (
                          <div style={{ marginTop: 8, padding: 10, borderRadius: 10, background: ehMinha ? '#1e293b' : '#fff', border: '1px solid #cbd5e1', color: ehMinha ? '#e2e8f0' : '#0f172a' }}>
                            <strong>📦 {m.project_meta.titulo}</strong> <small>({m.project_meta.linguagem})</small>
                            {m.project_meta.codigo && (
                              <pre style={{ margin: '8px 0 0', fontSize: 12, overflowX: 'auto', whiteSpace: 'pre-wrap' }}>
                                {m.project_meta.codigo}
                              </pre>
                            )}
                            {m.project_meta.link && (
                              <div style={{ marginTop: 6 }}>
                                <a href={m.project_meta.link} target="_blank" rel="noreferrer" style={{ color: '#10b981' }}>
                                  Abrir link do projeto ↗
                                </a>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>

              <form onSubmit={enviarMensagem} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {modoProjeto && (
                  <div style={{ display: 'grid', gap: 8, padding: 10, background: '#f8fafc', borderRadius: 10, border: '1px solid #e2e8f0' }}>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <input
                        placeholder="Título do projeto"
                        value={projTitulo}
                        onChange={(e) => setProjTitulo(e.target.value)}
                        style={{ flex: 1, padding: 8, borderRadius: 8, border: '1px solid #cbd5e1' }}
                      />
                      <input
                        placeholder="Linguagem"
                        value={projLang}
                        onChange={(e) => setProjLang(e.target.value)}
                        style={{ width: 130, padding: 8, borderRadius: 8, border: '1px solid #cbd5e1' }}
                      />
                    </div>
                    <textarea
                      placeholder="Cola o teu código aqui..."
                      rows={3}
                      value={projCodigo}
                      onChange={(e) => setProjCodigo(e.target.value)}
                      style={{ padding: 8, borderRadius: 8, border: '1px solid #cbd5e1', fontFamily: 'monospace' }}
                    />
                    <input
                      placeholder="Link do projeto/GitHub (opcional)"
                      value={projLink}
                      onChange={(e) => setProjLink(e.target.value)}
                      style={{ padding: 8, borderRadius: 8, border: '1px solid #cbd5e1' }}
                    />
                  </div>
                )}

                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    type="button"
                    className="secondary-btn"
                    style={{ width: 'auto', padding: '10px 14px' }}
                    onClick={() => setModoProjeto((v) => !v)}
                    title="Anexar projeto ou código"
                    disabled={sessaoExpirada}
                  >
                    {modoProjeto ? 'Cancelar projeto' : '📦 Projeto'}
                  </button>
                  <input
                    value={texto}
                    onChange={(e) => setTexto(e.target.value)}
                    placeholder={modoProjeto ? 'Nota sobre o projeto...' : 'Escreve uma mensagem...'}
                    style={{ flex: 1, padding: '10px 12px', borderRadius: 10, border: '1px solid #cbd5e1' }}
                    disabled={sessaoExpirada}
                  />
                  <button type="submit" className="primary-btn" style={{ width: 'auto', padding: '10px 18px' }} disabled={sessaoExpirada}>
                    Enviar
                  </button>
                </div>
              </form>
            </>
          ) : (
            <p className="muted">Seleciona ou cria um grupo para começar a conversar.</p>
          )}
        </section>
      </div>
    </div>
  )
}
