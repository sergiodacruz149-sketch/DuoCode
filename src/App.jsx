import { DuoCodeDownloadBubble } from "./components/DuoCodeDownloadBubble";
import { executarCodigoLivre } from "./servicos/runnerLivre.js";
import { useEffect, useRef, useState } from 'react'
import { getLogado, setLogado, logout, buscarUsuario, salvarUsuario } from './database/db.js'
import './estilos/global.css'
import './estilos/animacoes.css'
import './estilos/duocode-jogo.css'
import './estilos/duocode-mascote.css'
import './estilos/tutor-ia.css'
import { cursos } from './dados/cursos.js'
import { obterLicoes } from './dados/licoes.js'
import { localDatabase } from './database/localDatabase.js'
import { testarJavaScript, guardarCodigo as guardarCodigoLocal } from './logica/editor.js'
import { obterPacoteLocal, gerarPacoteCursoIa, avaliarExercicioIa } from './servicos/conteudoIa.js'
import {
  carregarEstadoJogo,
  guardarEstadoJogo,
  carregarProgressoOnline,
  guardarTokenAuth,
  limparSessaoAuth,
  carregarFilaErros,
  registarErroQuestao,
  removerErroQuestao
} from './servicos/repositorioDados.js'
import {
  IDIOMAS_10,
  t,
  tr,
  obterDirecaoIdioma,
  pararFalaMascote,
  tocarSomJogo
} from './servicos/idiomaAudio.js'
import MascoteComponente from './componentes/Mascote.jsx'
import { OwlMascot } from './componentes/OwlMascot.jsx'
import TrilhoCurso from './componentes/TrilhoCurso.jsx'
import SessaoJogo from './componentes/SessaoJogo.jsx'
import Comunidades from './componentes/Comunidades.jsx'
import TutorMascoteIa from './componentes/TutorMascoteIa.jsx'

const CURSOS_COM_EXECUCAO_NATIVA = new Set(['js', 'javascript', 'html', 'css'])

function cursoTemExecucaoReal(cursoId) {
  const id = String(cursoId || '').toLowerCase()
  if (!id) return false
  if (CURSOS_COM_EXECUCAO_NATIVA.has(id) || id.includes('html') || id.includes('css')) {
    return true
  }
  if (id === 'python' || id.includes('py')) {
    return typeof window !== 'undefined' && typeof window.executarPythonLivre === 'function'
  }
  if (id.includes('sql')) {
    return typeof window !== 'undefined' && typeof window.executarSqlLivre === 'function'
  }
  return false
}

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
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

function Mascote({ small = false, state = 'idle', useGifMap = true }) {
  if (useGifMap) {
    return (
      <div className={small ? 'mascote-wrap is-small' : 'mascote-wrap'}>
        <OwlMascot state={state} alt="Mascote DuoCode" />
      </div>
    )
  }
  return <MascoteComponente small={small} />
}

function App() {
  const [user, setUser] = useState(null)
  const [modoAuth, setModoAuth] = useState('login')
  const [nome, setNome] = useState('')
  const [senha, setSenha] = useState('')
  const [mostrarSenha, setMostrarSenha] = useState(false)
  const [avatarUrl, setAvatarUrl] = useState('')
  const [erro, setErro] = useState('')
  const [aAutenticar, setAAutenticar] = useState(false)
  const [pagina, setPagina] = useState('inicio')
  const [curso, setCurso] = useState(cursos[0])
  const [aulaIndex, setAulaIndex] = useState(0)
  const [concluidas, setConcluidas] = useState(() => readJson('duocode_aulas', []))
  const [xp, setXp] = useState(() => Number(localStorage.getItem('duocode_xp') || 0))
  const [streak, setStreak] = useState(() => Number(localStorage.getItem('duocode_streak') || 1))
  const [menu, setMenu] = useState(false)
  const [codigo, setCodigo] = useState(() => readJson('duocode_codigo', {}))
  const [saida, setSaida] = useState('')
  const [previewHtml, setPreviewHtml] = useState('')
  const [executado, setExecutado] = useState(false)

  const [idiomaApp, setIdiomaApp] = useState(() => localStorage.getItem('duocode_lang') || 'pt-PT')
  const [vozAtiva, setVozAtiva] = useState(() => localStorage.getItem('duocode_voice') !== '0')

  const [pacote, setPacote] = useState(() => obterPacoteLocal(cursos[0].id))
  const [carregandoIa, setCarregandoIa] = useState(false)
  const [avaliandoIa, setAvaliandoIa] = useState(false)
  const [avaliacaoIa, setAvaliacaoIa] = useState(null)

  const [estadoJogo, setEstadoJogo] = useState(() => ({
    ...carregarEstadoJogo(cursos[0].id),
    somAtivo: true
  }))
  const [filaErros, setFilaErros] = useState(() => carregarFilaErros(cursos[0].id))
  const [licaoEmJogo, setLicaoEmJogo] = useState(null)
  const [modoRevisao, setModoRevisao] = useState(false)

  const [mascotState, setMascotState] = useState('idle')
  const errorStreakRef = useRef(0)
  const typingTimerRef = useRef(null)

  const somAtivo = estadoJogo?.somAtivo !== false
  const podeExecutarNoNavegador = cursoTemExecucaoReal(curso.id)

  const regrasSenha = {
    tamanho: senha.length >= 8,
    maiuscula: /[A-Z]/.test(senha),
    minuscula: /[a-z]/.test(senha),
    numero: /[0-9]/.test(senha),
    simbolo: /[^A-Za-z0-9]/.test(senha)
  }
  const senhaForteOk = Object.values(regrasSenha).every(Boolean)

  const extrasIa = (pacote?.licoes || []).filter((l) => l.origem === 'ia')
  const aulas = obterLicoes(curso.id, extrasIa)
  const aulaAtual = aulas[aulaIndex] || aulas[0] || { titulo: 'Lição', tipo: 'Teoria', texto: '', xp: 10 }

  useEffect(() => {
    localStorage.setItem('duocode_lang', idiomaApp)
    document.documentElement.dir = obterDirecaoIdioma(idiomaApp)
  }, [idiomaApp])

  useEffect(() => {
    localStorage.setItem('duocode_voice', vozAtiva ? '1' : '0')
    if (!vozAtiva) pararFalaMascote()
  }, [vozAtiva])

  useEffect(() => {
    const logado = getLogado()
    setUser(logado)
    if (!logado) setMascotState('curious')
  }, [])

  useEffect(() => {
    let ativo = true
    let cancelado = false

    const proximoPacote = obterPacoteLocal(curso.id)
    setPacote(proximoPacote)
    setAulaIndex(0)
    setAvaliacaoIa(null)
    setPreviewHtml('')
    const estadoCarregado = carregarEstadoJogo(curso.id)
    setEstadoJogo((prev) => ({
      ...estadoCarregado,
      somAtivo: prev?.somAtivo !== undefined ? prev.somAtivo : true
    }))
    setFilaErros(carregarFilaErros(curso.id))
    setLicaoEmJogo(null)
    setModoRevisao(false)

    if (user) {
      carregarProgressoOnline(curso.id).then((remoto) => {
        if (!ativo || !remoto) return
        setEstadoJogo(remoto)
        setFilaErros(carregarFilaErros(curso.id))
        if (Array.isArray(remoto.concluidasIds) && remoto.concluidasIds.length > 0) {
          setConcluidas((prev) => {
            const uniao = [...new Set([...prev, ...remoto.concluidasIds])]
            localStorage.setItem('duocode_aulas', JSON.stringify(uniao))
            return uniao
          })
        }
        if (Number(remoto.xpTotal || 0) > xp) {
          setXp(Number(remoto.xpTotal))
          localStorage.setItem('duocode_xp', String(remoto.xpTotal))
        }
      })
    }

    const temCacheIa = Array.isArray(proximoPacote?.licoes) && proximoPacote.licoes.length > 0
    if (!temCacheIa) {
      setCarregandoIa(true)
      gerarPacoteCursoIa({
        cursoId: curso.id,
        nivel: curso.nivel,
        quantidade: 4,
        idioma: idiomaApp,
        provider: 'gemini',
        forcarAtualizacao: false
      }).then((novoPacote) => {
        if (cancelado || !ativo) return
        const recebidasIa = (novoPacote?.licoes || []).map((l, idx) => ({
          ...l,
          id: l.id || `${curso.id}-ia-${Date.now()}-${idx}`,
          origem: 'ia'
        }))
        setPacote({ ...novoPacote, licoes: recebidasIa })
        setCarregandoIa(false)
      })
    } else {
      setCarregandoIa(false)
    }

    return () => {
      ativo = false
      cancelado = true
    }
  }, [curso.id, user, idiomaApp])

  useEffect(() => {
    return () => {
      if (typingTimerRef.current) clearTimeout(typingTimerRef.current)
      pararFalaMascote()
    }
  }, [])

  function triggerMascot(nextState, revertAfterMs = 3500) {
    setMascotState(nextState)
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current)
    if (revertAfterMs > 0) {
      typingTimerRef.current = setTimeout(() => {
        setMascotState(pagina === 'editor' ? 'coding' : 'idle')
      }, revertAfterMs)
    }
  }

  function atualizarEstadoJogo(updater) {
    setEstadoJogo((prev) => {
      const proximo = typeof updater === 'function' ? updater(prev) : updater
      guardarEstadoJogo(curso.id, proximo)
      return proximo
    })
  }

  function handlePerderVida() {
    tocarSomJogo('erro', somAtivo)
    triggerMascot('angryThinking', 3000)
    atualizarEstadoJogo((prev) =>
      prev.modoTreinoSemVidas
        ? prev
        : { ...prev, coracoes: Math.max(0, (prev.coracoes ?? 5) - 1) }
    )
  }

  function handleGanharVidaBonus() {
    tocarSomJogo('acerto', somAtivo)
    triggerMascot('excited', 2500)
    atualizarEstadoJogo((prev) => prev.modoTreinoSemVidas ? prev : { ...prev, coracoes: Math.min(5, (prev.coracoes ?? 5) + 1) })
  }

  function handleConcluirSessao({ licaoId, xpGanho, perfeita }) {
    const ganho = Number(xpGanho || 0)
    const totalXp = xp + ganho
    setXp(totalXp)
    localStorage.setItem('duocode_xp', String(totalXp))
    localDatabase.set('progress', 'xp', totalXp)

    atualizarEstadoJogo((prev) => {
      const concluidasSet = new Set(prev.concluidasIds || [])
      concluidasSet.add(licaoId)
      const perfeitasSet = new Set(prev.perfeitasIds || [])
      if (perfeita) perfeitasSet.add(licaoId)
      return {
        ...prev,
        xpTotal: (prev.xpTotal || 0) + ganho,
        concluidasIds: [...concluidasSet],
        perfeitasIds: [...perfeitasSet]
      }
    })

    if (!concluidas.includes(licaoId)) {
      const next = [...concluidas, licaoId]
      setConcluidas(next)
      localStorage.setItem('duocode_aulas', JSON.stringify(next))
      localDatabase.set('progress', 'lessons', next)
    }

    setLicaoEmJogo(null)
    setModoRevisao(false)
    tocarSomJogo('vitoria', somAtivo)
    triggerMascot('excited', 3500)
  }

  function handleAvatarChange(e) {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 1_500_000) {
      setErro('Escolhe uma imagem até 1.5 MB para a foto de perfil.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      setAvatarUrl(String(reader.result || ''))
      setErro('')
    }
    reader.readAsDataURL(file)
  }

  async function entrar(e) {
    e.preventDefault()
    setErro('')
    const nomeLimpo = nome.trim()
    if (!nomeLimpo || !senha.trim()) {
      setErro('Preenche o teu nome e a palavra-passe.')
      tocarSomJogo('aviso', somAtivo)
      triggerMascot('annoyed', 2500)
      return
    }

    if (modoAuth === 'register' && !senhaForteOk) {
      setErro('A senha precisa de 8+ caracteres, maiúscula, minúscula, número e símbolo.')
      tocarSomJogo('aviso', somAtivo)
      triggerMascot('annoyed', 2500)
      return
    }

    const apiBase = getApiBaseUrl()
    if (apiBase) {
      setAAutenticar(true)
      try {
        const endpoint = modoAuth === 'login' ? '/api/auth/login' : '/api/auth/register'
        const res = await fetch(`${apiBase}${endpoint}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            nome: nomeLimpo,
            senha,
            ...(modoAuth === 'register' ? { avatarUrl } : {})
          })
        })
        const data = await res.json().catch(() => ({}))
        if (!res.ok) {
          setErro(data?.error || 'Não foi possível autenticar.')
          tocarSomJogo('erro', somAtivo)
          triggerMascot('disappointed', 3000)
          setAAutenticar(false)
          return
        }
        guardarTokenAuth(data.token || '')
        const conta = {
          nome: data?.user?.nome || nomeLimpo,
          avatarUrl: data?.user?.avatarUrl || avatarUrl || '',
          criadoEm: new Date().toISOString()
        }
        setLogado(conta)
        setUser(conta)
        tocarSomJogo('acerto', somAtivo)
        triggerMascot('enthusiastic', 3000)
        setAAutenticar(false)
        return
      } catch {
        // Fallback para modo local se o servidor não estiver acessível
      }
      setAAutenticar(false)
    }

    const existente = buscarUsuario(nomeLimpo)
    if (modoAuth === 'login') {
      if (!existente) {
        setErro('Conta não encontrada. Muda para "Criar conta" para registares.')
        tocarSomJogo('erro', somAtivo)
        triggerMascot('disappointed', 3000)
        return
      }
      if (existente.senha !== senha) {
        setErro('Essa palavra-passe não corresponde a esta conta.')
        tocarSomJogo('erro', somAtivo)
        triggerMascot('disappointed', 3000)
        return
      }
      setLogado(existente)
      setUser(existente)
      tocarSomJogo('acerto', somAtivo)
      triggerMascot('enthusiastic', 3000)
      return
    }

    if (existente) {
      setErro('Esse nome já está em uso. Muda para "Iniciar sessão".')
      tocarSomJogo('aviso', somAtivo)
      triggerMascot('annoyed', 3000)
      return
    }

    const novo = { nome: nomeLimpo, senha, avatarUrl, criadoEm: new Date().toISOString() }
    salvarUsuario(novo)
    setLogado(novo)
    setUser(novo)
    tocarSomJogo('vitoria', somAtivo)
    triggerMascot('excited', 3000)
  }

  function sair() {
    pararFalaMascote()
    logout()
    limparSessaoAuth()
    setUser(null)
    setPagina('inicio')
    setNome('')
    setSenha('')
    setAvatarUrl('')
    setErro('')
    setMascotState('missing')
  }

  function guardarCodigo(valor) {
    const novo = { ...codigo, [curso.id]: valor }
    setCodigo(novo)
    localStorage.setItem('duocode_codigo', JSON.stringify(novo))
    guardarCodigoLocal(curso.id, valor)
    triggerMascot('coding', 2500)
  }

  function exportarDados() {
    tocarSomJogo('clique', somAtivo)
    const dados = {
      ...localDatabase.getAll(),
      versao: '1.8',
      exportadoEm: new Date().toISOString(),
      utilizadores: readJson('duocode_db', []),
      sessao: readJson('duocode_user_logado', null),
      aulas: readJson('duocode_aulas', []),
      xp: localStorage.getItem('duocode_xp') || '0',
      streak: localStorage.getItem('duocode_streak') || '1',
      codigo: readJson('duocode_codigo', {})
    }
    const blob = new Blob([JSON.stringify(dados, null, 2)], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'duocode-dados-locais.txt'
    a.click()
    URL.revokeObjectURL(url)
    triggerMascot('determined', 2500)
  }

  async function executarCodigo() {
    if (!cursoTemExecucaoReal(curso.id)) {
      setPreviewHtml('')
      setSaida('Este curso não tem compilador nativo no navegador. Usa "Avaliar com IA".')
      setExecutado(true)
      return
    }

    setExecutado(true)
    setPreviewHtml('')
    triggerMascot('thinking', 1200)
    const codigoAtual = codigo[curso.id] ?? cursos.find((c) => c.id === curso.id)?.template ?? ''
    if (curso.id === 'js') {
      const resultado = testarJavaScript(codigoAtual || 'console.log("Olá, DuoCode!")')
      setSaida(resultado)
      const pareceErro = /erro|error|referenceerror|syntaxerror|typeerror/i.test(String(resultado))
      if (pareceErro) {
        errorStreakRef.current += 1
        tocarSomJogo('erro', somAtivo)
        triggerMascot(errorStreakRef.current >= 3 ? 'bugPanic' : 'angryThinking', 4000)
      } else {
        errorStreakRef.current = 0
        tocarSomJogo('xp', somAtivo)
        triggerMascot('excited', 3000)
      }
      return
    }
    tocarSomJogo('clique', somAtivo)
    setSaida('A executar ' + curso.nome + '...')
    const res = await executarCodigoLivre({ cursoId: curso.id, codigo: codigoAtual })
    setPreviewHtml(res.tipo === 'html' && res.html ? res.html : '')
    setSaida(res.saida || 'Execução concluída.')
    if (!res.ok) {
      errorStreakRef.current += 1
      tocarSomJogo('erro', somAtivo)
      triggerMascot(errorStreakRef.current >= 3 ? 'bugPanic' : 'angryThinking', 4000)
    } else {
      errorStreakRef.current = 0
      tocarSomJogo('xp', somAtivo)
      triggerMascot('determined', 3000)
    }
  }

  async function pedirAvaliacaoIa() {
    setAvaliandoIa(true)
    setAvaliacaoIa(null)
    tocarSomJogo('clique', somAtivo)
    triggerMascot('thinking', 0)

    const codigoAtual =
      codigo[curso.id] ??
      cursos.find((c) => c.id === curso.id)?.template ??
      ''

    const resultado = await avaliarExercicioIa({
      cursoId: curso.id,
      codigo: codigoAtual,
      enunciado: aulaAtual.desafio || aulaAtual.titulo,
      idioma: idiomaApp,
      provider: 'gemini'
    })

    setAvaliacaoIa(resultado)
    setAvaliandoIa(false)
    tocarSomJogo(resultado.aprovado ? 'acerto' : 'aviso', somAtivo)
    triggerMascot(resultado.mascoteState || (resultado.aprovado ? 'excited' : 'angryThinking'), 4000)
  }

  const totalLicoesEstimadas = Math.max(24, cursos.length * 12)
  const percent = Math.min(100, Math.round((concluidas.length / totalLicoesEstimadas) * 100))

  if (!user) {
    return (
      <main className="login-screen">
        <div className="login-glow glow-a" />
        <div className="login-glow glow-b" />
        <section className="login-brand">
          <div className="brand-pill">
            <img src="/logo-duocode.png" alt="DuoCode" />
          </div>
          <Mascote state={mascotState} />
          <div className="brand-copy">
            <span className="eyebrow">{t(idiomaApp, 'heroEyebrow')}</span>
            <h1>
              {t(idiomaApp, 'heroTitulo1')}
              <br />
              <em>{t(idiomaApp, 'heroTitulo2')}</em>
            </h1>
            <p>{t(idiomaApp, 'heroSub')}</p>
            <div className="feature-pills">
              <span>{t(idiomaApp, 'pillJogo')}</span>
              <span>{t(idiomaApp, 'pillXp')}</span>
              <span>{t(idiomaApp, 'pillMascote')}</span>
            </div>
          </div>
        </section>
        <section className="login-card">
          <div className="mobile-logo">
            <Mascote small state={mascotState} />
            <span>
              Duo<span>Code</span>
            </span>
          </div>
          <div className="card-kicker">{t(idiomaApp, 'bemVindo')}</div>
          <h2>{modoAuth === 'login' ? t(idiomaApp, 'loginTitulo') : t(idiomaApp, 'registarTitulo')}</h2>
          <p className="muted">
            {modoAuth === 'login' ? t(idiomaApp, 'loginSub') : t(idiomaApp, 'registarSub')}
          </p>

          <div className="auth-tabs" style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
            <button
              type="button"
              className={modoAuth === 'login' ? 'primary-btn' : 'secondary-btn'}
              onClick={() => {
                setModoAuth('login')
                setErro('')
                tocarSomJogo('clique', somAtivo)
                triggerMascot('idle', 2000)
              }}
            >
              {t(idiomaApp, 'btnLogin')}
            </button>
            <button
              type="button"
              className={modoAuth === 'register' ? 'primary-btn' : 'secondary-btn'}
              onClick={() => {
                setModoAuth('register')
                setErro('')
                tocarSomJogo('clique', somAtivo)
                triggerMascot('curious', 2000)
              }}
            >
              {t(idiomaApp, 'btnRegistar')}
            </button>
          </div>

          <form onSubmit={entrar}>
            <label htmlFor="nome">{t(idiomaApp, 'lblNome')}</label>
            <div className="input-wrap">
              <span>👤</span>
              <input
                id="nome"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder={t(idiomaApp, 'lblNome')}
                autoComplete="username"
              />
            </div>

            <label htmlFor="senha">{t(idiomaApp, 'lblSenha')}</label>
            <div className="input-wrap">
              <span>🔒</span>
              <input
                id="senha"
                type={mostrarSenha ? "text" : "password"}
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                placeholder={modoAuth === 'login' ? t(idiomaApp, 'lblSenha') : 'DuoCode@2026'}
                autoComplete={modoAuth === 'login' ? 'current-password' : 'new-password'}
              />
              <button
                type="button"
                onClick={() => setMostrarSenha((v) => !v)}
                style={{
                  marginTop: 6,
                  fontSize: 12,
                  background: "transparent",
                  border: "none",
                  color: "#0f766e",
                  cursor: "pointer",
                  padding: 0
                }}
              >
                {mostrarSenha ? "Ocultar senha" : "Mostrar senha"}
              </button>
            </div>

            {modoAuth === 'register' && (
              <>
                <div
                  style={{
                    fontSize: 12,
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: 4,
                    marginTop: 8,
                    marginBottom: 12
                  }}
                >
                  <span style={{ color: regrasSenha.tamanho ? '#10b981' : '#64748b' }}>
                    {regrasSenha.tamanho ? '✓' : '○'} 8+
                  </span>
                  <span style={{ color: regrasSenha.maiuscula ? '#10b981' : '#64748b' }}>
                    {regrasSenha.maiuscula ? '✓' : '○'} A-Z
                  </span>
                  <span style={{ color: regrasSenha.minuscula ? '#10b981' : '#64748b' }}>
                    {regrasSenha.minuscula ? '✓' : '○'} a-z
                  </span>
                  <span style={{ color: regrasSenha.numero ? '#10b981' : '#64748b' }}>
                    {regrasSenha.numero ? '✓' : '○'} 0-9
                  </span>
                  <span style={{ color: regrasSenha.simbolo ? '#10b981' : '#64748b' }}>
                    {regrasSenha.simbolo ? '✓' : '○'} !@#$
                  </span>
                </div>

                <label htmlFor="avatar">{t(idiomaApp, 'lblAvatar')}</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 4, marginBottom: 10 }}>
                  {avatarUrl ? (
                    <img
                      src={avatarUrl}
                      alt="Prévia do perfil"
                      style={{ width: 48, height: 48, borderRadius: '50%', objectFit: 'cover' }}
                    />
                  ) : (
                    <div className="user-avatar" style={{ width: 48, height: 48 }}>
                      {(nome || 'D').slice(0, 1).toUpperCase()}
                    </div>
                  )}
                  <input id="avatar" type="file" accept="image/*" onChange={handleAvatarChange} />
                </div>
              </>
            )}

            {erro && <div className="error-msg">{erro}</div>}
            <button className="primary-btn" type="submit" disabled={aAutenticar}>
              {aAutenticar
                ? t(idiomaApp, 'aPensar')
                : modoAuth === 'login'
                  ? t(idiomaApp, 'btnEntrar')
                  : t(idiomaApp, 'btnCriarConta')}{' '}
              <span>→</span>
            </button>
          </form>
          <div className="local-note">
            <span className="status-dot" /> {t(idiomaApp, 'notaSync')}
          </div>
        </section>
        <footer className="login-footer">{t(idiomaApp, 'rodapeLogin')}</footer>
      </main>
    )
  }

  return (
    <div className="app-shell">
      <aside className={`sidebar ${menu ? 'sidebar-open' : ''}`}>
        <div className="side-brand">
          <img src="/logo-duocode.png" alt="DuoCode" />
          <button className="close-menu" onClick={() => setMenu(false)}>
            ✕
          </button>
        </div>
        <div className="side-label">MENU</div>
        <nav>
          <button
            className={pagina === 'inicio' ? 'nav-item active' : 'nav-item'}
            onClick={() => {
              setPagina('inicio')
              setMenu(false)
              tocarSomJogo('clique', somAtivo)
              triggerMascot('idle', 0)
            }}
          >
            <span>⌂</span> {t(idiomaApp, 'navInicio')}
          </button>
          <button
            className={pagina === 'cursos' ? 'nav-item active' : 'nav-item'}
            onClick={() => {
              setPagina('cursos')
              setMenu(false)
              tocarSomJogo('clique', somAtivo)
              triggerMascot('curious', 2500)
            }}
          >
            <span>▤</span> {t(idiomaApp, 'navCursos')}
          </button>
          <button
            className={pagina === 'aula' ? 'nav-item active' : 'nav-item'}
            onClick={() => {
              setPagina('aula')
              setMenu(false)
              tocarSomJogo('clique', somAtivo)
              triggerMascot('determined', 2500)
            }}
          >
            <span>⚡</span> {t(idiomaApp, 'navTrilho')}
          </button>
          <button
            className={pagina === 'comunidades' ? 'nav-item active' : 'nav-item'}
            onClick={() => {
              setPagina('comunidades')
              setMenu(false)
              tocarSomJogo('clique', somAtivo)
              triggerMascot('excited', 2500)
            }}
          >
            <span>💬</span> {t(idiomaApp, 'navComunidades')}
          </button>
          <button
            className={pagina === 'conquistas' ? 'nav-item active' : 'nav-item'}
            onClick={() => {
              setPagina('conquistas')
              setMenu(false)
              tocarSomJogo('clique', somAtivo)
              triggerMascot('excited', 3000)
            }}
          >
            <span>🏆</span> {t(idiomaApp, 'navConquistas')}
          </button>
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-owl">
            <Mascote small state={mascotState} />
            <strong>{t(idiomaApp, 'tutorNome')}</strong>
            <p>{t(idiomaApp, 'boasVindas')}</p>
          </div>
          <button className="nav-item logout-btn" onClick={sair}>
            <span>↪</span> {t(idiomaApp, 'sair')}
          </button>
          <div className="offline-tag">
            <span className="status-dot" /> {t(idiomaApp, 'progressoSync')}
          </div>
        </div>
      </aside>
      {menu && <div className="scrim" onClick={() => setMenu(false)} />}

      <main className="main-area">
        <header className="topbar">
          <button className="hamburger" onClick={() => setMenu(true)}>
            ☰
          </button>
          <div className="breadcrumb">
            DuoCode <span>/</span>{' '}
            <b>
              {pagina === 'inicio'
                ? t(idiomaApp, 'navInicio')
                : pagina === 'cursos'
                  ? t(idiomaApp, 'navCursos')
                  : pagina === 'aula'
                    ? t(idiomaApp, 'navTrilho')
                    : pagina === 'comunidades'
                      ? t(idiomaApp, 'navComunidades')
                      : pagina === 'editor'
                        ? t(idiomaApp, 'editorLivre')
                        : t(idiomaApp, 'navConquistas')}
            </b>
          </div>
          <div className="top-actions">
            <select
              aria-label="Idioma da aplicação e voz"
              value={idiomaApp}
              onChange={(e) => {
                tocarSomJogo('clique', somAtivo)
                setIdiomaApp(e.target.value)
              }}
              style={{
                borderRadius: 10,
                padding: '6px 8px',
                border: '1px solid rgba(148, 163, 184, 0.35)',
                background: '#0f172a',
                color: '#f8fafc',
                fontSize: 12,
                fontWeight: 600
              }}
            >
              {IDIOMAS_10.map((item) => (
                <option key={item.codigo} value={item.codigo}>
                  {item.flag} {item.label}
                </option>
              ))}
            </select>
            <div className="stat-chip fire">
              🔥 <b>{streak}</b>
            </div>
            <div className="stat-chip xp-chip">
              ✦ <b>{xp}</b>
              <small>XP</small>
            </div>
            {user.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt={user.nome}
                className="user-avatar"
                style={{ objectFit: 'cover' }}
              />
            ) : (
              <div className="user-avatar">{user.nome.slice(0, 1).toUpperCase()}</div>
            )}
            <div className="user-name">{user.nome}</div>
          </div>
        </header>

        {pagina === 'inicio' && (
          <div className="page-content">
            <div className="welcome-line">
              <div>
                <div className="card-kicker">{t(idiomaApp, 'missaoDiaria')}</div>
                <h1>
                  {tr(idiomaApp, 'ola', { nome: user.nome })} <span className="wave">👋</span>
                </h1>
                <p className="muted">{t(idiomaApp, 'prontoTrilho')}</p>
              </div>
              <div className="level-badge">
                <span>✦</span>
                <div>
                  <small>{t(idiomaApp, 'nivelLabel')}</small>
                  <b>{t(idiomaApp, 'nivelExplorador')}</b>
                </div>
              </div>
            </div>
            <section className="hero-banner">
              <div className="hero-orb orb1" />
              <div className="hero-orb orb2" />
              <div className="hero-text">
                <div className="hero-label">
                  <span /> {t(idiomaApp, 'modoJogoAtivo')}
                </div>
                <h2>
                  {t(idiomaApp, 'bannerTitulo1')}
                  <br />
                  {t(idiomaApp, 'bannerTitulo2')}
                </h2>
                <p>{t(idiomaApp, 'bannerSub')}</p>
                <button
                  className="hero-btn"
                  onClick={() => {
                    tocarSomJogo('clique', somAtivo)
                    setPagina('aula')
                  }}
                >
                  {t(idiomaApp, 'jogarAgora')} <span>→</span>
                </button>
                <div className="hero-progress">
                  <div>
                    <span>{t(idiomaApp, 'progressoGeral')}</span>
                    <b>{percent}%</b>
                  </div>
                  <div className="progress-track">
                    <i style={{ width: `${percent}%` }} />
                  </div>
                </div>
              </div>
              <div className="hero-mascot">
                <Mascote state={mascotState} />
                <div className="speech-bubble">{t(idiomaApp, 'boraJogar')}</div>
                <span className="floating-code code-one">&lt;/&gt;</span>
                <span className="floating-code code-two">{'{ }'}</span>
              </div>
            </section>
            <div className="section-heading">
              <div>
                <h2>{t(idiomaApp, 'cursosDisponiveis')}</h2>
                <p>{tr(idiomaApp, 'cursosSub', { count: cursos.length })}</p>
              </div>
              <button className="text-link" onClick={() => setPagina('cursos')}>
                {t(idiomaApp, 'verTodos')} <span>→</span>
              </button>
            </div>
            <div className="course-grid">
              {cursos.map((c) => {
                const feitasCurso = concluidas.filter((id) => id.startsWith(`${c.id}-`)).length
                const progressoCurso = Math.min(100, Math.round((feitasCurso / Math.max(1, c.aulas)) * 100))
                return (
                  <article className={`course-card ${c.cor}`} key={c.id}>
                    <div className="course-card-top">
                      <div className="course-icon">{c.icon}</div>
                      <span className="course-tag">{c.nivel}</span>
                    </div>
                    <h3>{c.nome}</h3>
                    <p>{c.sub}</p>
                    <div className="course-meta">
                      <span>▤ {tr(idiomaApp, 'fasesLabel', { count: c.aulas })}</span>
                      <span>✦ {c.xp} XP</span>
                    </div>
                    <div className="course-progress">
                      <div>
                        <span>{t(idiomaApp, 'progressoLabel')}</span>
                        <b>{progressoCurso}%</b>
                      </div>
                      <div className="progress-track">
                        <i style={{ width: `${progressoCurso}%` }} />
                      </div>
                    </div>
                    <button
                      className="course-btn"
                      onClick={() => {
                        tocarSomJogo('clique', somAtivo)
                        setCurso(c)
                        setAulaIndex(0)
                        setPagina('aula')
                        triggerMascot('curious', 2500)
                      }}
                    >
                      {progressoCurso ? t(idiomaApp, 'continuarTrilho') : t(idiomaApp, 'comecarTrilho')}{' '}
                      <span>→</span>
                    </button>
                    <button
                      className="editor-shortcut"
                      onClick={() => {
                        tocarSomJogo('clique', somAtivo)
                        setCurso(c)
                        setPagina('editor')
                        setSaida('')
                        setPreviewHtml('')
                        setExecutado(false)
                        triggerMascot('coding', 0)
                      }}
                    >
                      ⌨ {t(idiomaApp, 'editorLivre')}
                    </button>
                  </article>
                )
              })}
            </div>
          </div>
        )}

        {pagina === 'cursos' && (
          <div className="page-content">
            <div className="page-title">
              <div className="card-kicker">{t(idiomaApp, 'catalogoCompleto')}</div>
              <h1>{tr(idiomaApp, 'meusCursosTitulo', { count: cursos.length })}</h1>
              <p className="muted">{t(idiomaApp, 'escolheTrilho')}</p>
            </div>
            <div className="course-grid course-grid-large">
              {cursos.map((c) => {
                const feitasCurso = concluidas.filter((id) => id.startsWith(`${c.id}-`)).length
                const progressoCurso = Math.min(100, Math.round((feitasCurso / Math.max(1, c.aulas)) * 100))
                return (
                  <article className={`course-card ${c.cor}`} key={c.id}>
                    <div className="course-card-top">
                      <div className="course-icon">{c.icon}</div>
                      <span className="course-tag">{c.nivel}</span>
                    </div>
                    <h3>{c.nome}</h3>
                    <p>{c.sub}</p>
                    <div className="course-meta">
                      <span>▤ {tr(idiomaApp, 'fasesLabel', { count: c.aulas })}</span>
                      <span>✦ {c.xp} XP</span>
                    </div>
                    <div className="course-progress">
                      <div>
                        <span>{t(idiomaApp, 'progressoLabel')}</span>
                        <b>{progressoCurso}%</b>
                      </div>
                      <div className="progress-track">
                        <i style={{ width: `${progressoCurso}%` }} />
                      </div>
                    </div>
                    <button
                      className="course-btn"
                      onClick={() => {
                        tocarSomJogo('clique', somAtivo)
                        setCurso(c)
                        setAulaIndex(0)
                        setPagina('aula')
                      }}
                    >
                      {t(idiomaApp, 'abrirTrilho')} <span>→</span>
                    </button>
                    <button
                      className="editor-shortcut"
                      onClick={() => {
                        tocarSomJogo('clique', somAtivo)
                        setCurso(c)
                        setPagina('editor')
                        setSaida('')
                        setPreviewHtml('')
                        setExecutado(false)
                        triggerMascot('coding', 0)
                      }}
                    >
                      ⌨ {t(idiomaApp, 'editorLivre')}
                    </button>
                  </article>
                )
              })}
            </div>
          </div>
        )}

        {pagina === 'aula' && (
          <div className="page-content lesson-page">
            <div className="editor-actions" style={{ justifyContent: 'space-between', padding: 0 }}>
              <button
                className="back-link"
                onClick={() => {
                  tocarSomJogo('clique', somAtivo)
                  setPagina('inicio')
                }}
              >
                {t(idiomaApp, 'voltarPainel')}
              </button>
              <span className="muted">
                {curso.icon} {curso.nome} · {aulas.length}
              </span>
            </div>

            <div className="duo-tutor-layout">
              <div>
                {licaoEmJogo ? (
                  <SessaoJogo
                    cursoId={curso.id}
                    cursoNome={curso.nome}
                    licao={licaoEmJogo}
                    estadoJogo={estadoJogo}
                    errosAnteriores={modoRevisao ? filaErros : filaErros.slice(0, 1)}
                    onPerderVida={handlePerderVida}
                    onRegistarErro={(q) => setFilaErros(registarErroQuestao(curso.id, q))}
                    onRemoverErro={(id) => setFilaErros(removerErroQuestao(curso.id, id))}
                    onConcluirSessao={handleConcluirSessao}
                    onSair={() => {
                      setLicaoEmJogo(null)
                      setModoRevisao(false)
                    }}
                  />
                ) : (
                  <TrilhoCurso
                    cursoNome={curso.nome}
                    licoes={aulas}
                    estadoJogo={estadoJogo}
                    errosCount={filaErros.length}
                    gerandoIa={carregandoIa}
                    idioma={idiomaApp}
                    onIniciarLicao={(licao, idx) => {
                      tocarSomJogo('clique', somAtivo)
                      setAulaIndex(idx)
                      setModoRevisao(false)
                      setLicaoEmJogo(licao)
                      triggerMascot('determined', 2500)
                    }}
                    onRevisarErros={() => {
                      tocarSomJogo('clique', somAtivo)
                      setModoRevisao(true)
                      setLicaoEmJogo(
                        aulas[aulaIndex] || aulas[0] || { id: 'revisao', titulo: 'Revisão', xp: 20 }
                      )
                    }}
                    onToggleTreino={() => {
                      tocarSomJogo('clique', somAtivo)
                      atualizarEstadoJogo((prev) => ({
                        ...prev,
                        modoTreinoSemVidas: !prev.modoTreinoSemVidas
                      }))
                    }}
                    onToggleSom={() => {
                      const proximo = !somAtivo
                      tocarSomJogo('clique', proximo)
                      atualizarEstadoJogo((prev) => ({
                        ...prev,
                        somAtivo: proximo
                      }))
                    }}
                    onAbrirEditor={() => {
                      tocarSomJogo('clique', somAtivo)
                      setPagina('editor')
                      setSaida('')
                      setPreviewHtml('')
                      setExecutado(false)
                      triggerMascot('coding', 0)
                    }}
                    onGanharVidaBonus={handleGanharVidaBonus}
                  />
                )}
              </div>

              <TutorMascoteIa
                curso={curso}
                aulaAtual={licaoEmJogo || aulaAtual}
                codigoAtual={codigo[curso.id] || ''}
                estadoMascote={mascotState}
                carregandoIa={carregandoIa}
                idioma={idiomaApp}
                vozAtiva={vozAtiva}
                somAtivo={somAtivo}
                onChangeIdioma={setIdiomaApp}
                onToggleVoz={() => setVozAtiva((v) => !v)}
                onEstadoMascoteChange={triggerMascot}
              />
            </div>
          </div>
        )}

        {pagina === 'comunidades' && <Comunidades user={user} onSessaoExpirada={sair} />}

        {pagina === 'editor' && (
          <div className="page-content editor-page">
            <button className="back-link" onClick={() => setPagina('cursos')}>
              {t(idiomaApp, 'voltarCursos')}
            </button>
            <div className="page-title">
              <div className="card-kicker">{t(idiomaApp, 'labCodigo')}</div>
              <h1>{tr(idiomaApp, 'editorTitulo', { icon: curso.icon, nome: curso.nome })}</h1>
              <p className="muted">{t(idiomaApp, 'editorSub')}</p>
            </div>
            <section className="editor-panel">
              <div className="editor-toolbar">
                <span>main.{curso.id === 'python' ? 'py' : curso.id === 'html' ? 'html' : 'js'}</span>
                <span>{t(idiomaApp, 'guardadoLocal')}</span>
              </div>
              <textarea
                className="code-editor"
                spellCheck="false"
                value={
                  codigo[curso.id] ??
                  cursos.find((c) => c.id === curso.id)?.template ??
                  '// ...'
                }
                onChange={(e) => guardarCodigo(e.target.value)}
                aria-label={'Editor de código ' + curso.nome}
              />
              <div className="editor-actions">
                {podeExecutarNoNavegador && (
                  <button className="primary-btn" onClick={executarCodigo}>
                    {t(idiomaApp, 'executarTestar')}
                  </button>
                )}
                <button className="secondary-btn" onClick={pedirAvaliacaoIa} disabled={avaliandoIa}>
                  {avaliandoIa ? t(idiomaApp, 'aAvaliar') : t(idiomaApp, 'avaliarIa')}
                </button>
                <button className="secondary-btn" onClick={exportarDados}>
                  {t(idiomaApp, 'exportarTxt')}
                </button>
                <label className="secondary-btn import-backup">
                  {t(idiomaApp, 'importarTxt')}
                  <input
                    type="file"
                    accept=".txt,.json,application/json,text/plain"
                    onChange={(e) => {
                      const f = e.target.files?.[0]
                      if (!f) return
                      f.text()
                        .then((t) => {
                          localDatabase.importText(t)
                          setCodigo(localDatabase.get('codeFiles') || {})
                          setSaida('OK')
                          setPreviewHtml('')
                          setExecutado(true)
                          triggerMascot('excited', 3000)
                        })
                        .catch((err) => {
                          setSaida(err.message)
                          setPreviewHtml('')
                          setExecutado(true)
                        })
                      e.target.value = ''
                    }}
                  />
                </label>
              </div>
              {executado && (
                <div className="editor-output">
                  <b>{t(idiomaApp, 'saidaEstado')}</b>
                  <pre>{saida}</pre>
                  {previewHtml ? (
                    <iframe
                      title="Preview"
                      srcDoc={previewHtml}
                      sandbox="allow-scripts"
                      style={{
                        width: '100%',
                        minHeight: 240,
                        marginTop: 12,
                        border: 0,
                        borderRadius: 12,
                        background: '#fff'
                      }}
                    />
                  ) : null}
                </div>
              )}
              {avaliacaoIa && (
                <div className="editor-output">
                  <b>
                    {t(idiomaApp, 'avaliarIa')}{' '}
                    {avaliacaoIa.ok ? `· ${avaliacaoIa.pontuacao}/100` : ''}
                  </b>
                  <pre>
                    {avaliacaoIa.feedback}
                    {avaliacaoIa.proximaDica ? `\n\n💡 ${avaliacaoIa.proximaDica}` : ''}
                  </pre>
                </div>
              )}
            </section>
          </div>
        )}

        {pagina === 'conquistas' && (
          <div className="page-content">
            <div className="page-title">
              <div className="card-kicker">{t(idiomaApp, 'salaTrofeus')}</div>
              <h1>{t(idiomaApp, 'conquistasTitulo')}</h1>
              <p className="muted">{t(idiomaApp, 'conquistasSub')}</p>
            </div>
            <div className="course-grid">
              <article className="course-card emerald">
                <h3>{t(idiomaApp, 'medalha1Titulo')}</h3>
                <p>{t(idiomaApp, 'medalha1Desc')}</p>
                <b>
                  {concluidas.length >= 1 ? t(idiomaApp, 'desbloqueada') : t(idiomaApp, 'emProgresso')}
                </b>
              </article>
              <article className="course-card sky">
                <h3>{t(idiomaApp, 'medalha2Titulo')}</h3>
                <p>{t(idiomaApp, 'medalha2Desc')}</p>
                <b>{xp >= 100 ? t(idiomaApp, 'desbloqueada') : `${xp} / 100 XP`}</b>
              </article>
              <article className="course-card amber">
                <h3>{t(idiomaApp, 'medalha3Titulo')}</h3>
                <p>{t(idiomaApp, 'medalha3Desc')}</p>
                <b>
                  {(estadoJogo?.perfeitasIds?.length || 0) >= 1
                    ? t(idiomaApp, 'desbloqueada')
                    : t(idiomaApp, 'porDesbloquear')}
                </b>
              </article>
            </div>
          </div>
        )}
      </main>
      <DuoCodeDownloadBubble />
    </div>
  )
}

export default App
