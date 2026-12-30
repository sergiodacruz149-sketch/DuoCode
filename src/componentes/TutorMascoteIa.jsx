import { useEffect, useRef, useState } from 'react'
import { OwlMascot } from './OwlMascot.jsx'
import { avaliarExercicioIa } from '../servicos/conteudoIa.js'
import {
  lerEstadoBloqueio,
  registarTentativaTutor,
  anexarAvisoPolitica
} from '../servicos/politicaTutor.js'
import {
  IDIOMAS_10,
  t,
  falarMascote,
  pararFalaMascote,
  tocarSomJogo
} from '../servicos/idiomaAudio.js'

const SAUDACAO_RE = /^(oi|ol[áa]|ei|e a[ií]|t[áa] a[ií]|bom dia|boa tarde|boa noite)[!.?]*$/i

export default function TutorMascoteIa({
  curso,
  aulaAtual,
  codigoAtual,
  ultimoExecucao,
  usuarioId,
  estadoMascote,
  carregandoIa,
  idioma,
  vozAtiva,
  somAtivo,
  onChangeIdioma,
  onToggleVoz,
  onEstadoMascoteChange
}) {
  const [aberto, setAberto] = useState(true)
  const [pergunta, setPergunta] = useState('')
  const [aPensar, setAPensar] = useState(false)
  const [aFalar, setAFalar] = useState(false)
  const inputRef = useRef(null)
  const contaId = usuarioId || curso?.id || 'anon'

  const [mensagens, setMensagens] = useState(() => [
    {
      id: 'boas-vindas',
      autor: 'tutor',
      texto: anexarAvisoPolitica(t(idioma, 'boasVindas'), idioma)
    }
  ])

  useEffect(() => {
    setMensagens((prev) =>
      prev.map((m) =>
        m.id === 'boas-vindas'
          ? { ...m, texto: anexarAvisoPolitica(t(idioma, 'boasVindas'), idioma) }
          : m
      )
    )
  }, [idioma])

  useEffect(() => {
    return () => pararFalaMascote()
  }, [])

  function falarTexto(texto) {
    if (!vozAtiva) return
    falarMascote(texto, {
      idioma,
      vozAtiva,
      onStart: () => setAFalar(true),
      onEnd: () => setAFalar(false)
    })
  }

  function empurrarTutor(texto, score, som = 'aviso', mascote = 'thinking') {
    const finalTexto = anexarAvisoPolitica(texto, idioma)
    setMensagens((prev) => [
      ...prev.slice(-7),
      {
        id: `t-${Date.now() + Math.random()}`,
        autor: 'tutor',
        texto: finalTexto,
        ...(typeof score === 'number' ? { score } : {})
      }
    ])
    setAPensar(false)
    tocarSomJogo(som, somAtivo)
    onEstadoMascoteChange?.(mascote, 3500)
    falarTexto(finalTexto)
  }

  async function enviarAoTutor(promptCustom, modo = 'duvida') {
    const texto = String(promptCustom ?? pergunta).trim()
    if (!texto || aPensar) return

    tocarSomJogo('clique', somAtivo)
    if (vozAtiva && typeof window !== 'undefined' && window.speechSynthesis?.resume) {
      try { window.speechSynthesis.resume() } catch {}
    }

    const msgUser = { id: `u-${Date.now()}`, autor: 'user', texto }
    setMensagens((prev) => [...prev.slice(-7), msgUser])
    if (!promptCustom) setPergunta('')
    inputRef.current?.blur?.()

    const agora = Date.now()
    const estadoLock = lerEstadoBloqueio(contaId)
    if (estadoLock.bloqueadoAte > agora) {
      const min = Math.max(1, Math.ceil((estadoLock.bloqueadoAte - agora) / 60000))
      empurrarTutor(
        `Conta bloqueada temporariamente. Tenta novamente em ${min} minuto(s).`,
        undefined,
        'erro',
        'bugPanic'
      )
      return
    }

    setAPensar(true)
    onEstadoMascoteChange?.('thinking', 0)

    if (modo === 'duvida' && SAUDACAO_RE.test(texto)) {
      const tentativa = registarTentativaTutor(contaId, agora)
      const extra = tentativa.acabouDeBloquear
        ? `\n\nConta bloqueada por ${tentativa.minutos} minutos após 5 tentativas.`
        : ''
      empurrarTutor(
        `Oi! Estou no trilho ${curso?.nome || 'ativo'} (${aulaAtual?.titulo || 'fase atual'}). Diz o que queres testar ou resolver.${extra}`,
        undefined,
        'clique',
        'enthusiastic'
      )
      return
    }

    const resumoExec = ultimoExecucao
      ? `\n[Compilador: ok=${Boolean(ultimoExecucao.ok)} exit=${ultimoExecucao.exitCode ?? ''} stdout=${String(ultimoExecucao.stdout || '').slice(0, 300)} stderr=${String(ultimoExecucao.stderr || '').slice(0, 300)}]`
      : ''

    const enunciado =
      modo === 'explicar'
        ? `Explica em ${idioma} de forma simples e visual a fase "${aulaAtual?.titulo || 'atual'}".${resumoExec}`
        : modo === 'bug'
          ? `Encontra possíveis bugs ou armadilhas na fase "${aulaAtual?.titulo || 'atual'}" e responde em ${idioma}.${resumoExec}`
          : `${aulaAtual?.desafio || aulaAtual?.titulo || 'Exercício'}${resumoExec}`

    try {
      const res = await avaliarExercicioIa({
        cursoId: curso?.id || 'js',
        codigo: codigoAtual || '',
        enunciado,
        perguntaTutor: texto,
        idioma,
        ultimoExecucao
      })

      const tentativa = registarTentativaTutor(contaId, Date.now())
      const baseResposta = res.proximaDica
        ? `${res.feedback}\n\n💡 ${t(idioma, 'proxPasso')}: ${res.proximaDica}`
        : res.feedback
      const extraBloqueio = tentativa.acabouDeBloquear
        ? `\n\nConta bloqueada por ${tentativa.minutos} minutos após 5 tentativas.`
        : ''

      empurrarTutor(
        `${baseResposta}${extraBloqueio}`,
        res.ok ? res.pontuacao : undefined,
        res.aprovado ? 'acerto' : 'aviso',
        res.mascoteState || (res.ok ? 'excited' : 'bugPanic')
      )
    } catch (err) {
      empurrarTutor('Não consegui responder agora neste trilho. Tenta novamente em instantes.', undefined, 'erro', 'bugPanic')
    } finally {
      setAPensar(false)
    }
  }

  const ultimaRespostaTutor = [...mensagens].reverse().find((m) => m.autor === 'tutor')?.texto || ''

  return (
    <aside className={`duo-tutor-dock ${aberto ? 'is-open' : 'is-collapsed'}`}>
      <div className="duo-tutor-header">
        <div className="duo-tutor-identity">
          <div className={`duo-tutor-avatar-ring ${aFalar ? 'is-speaking' : ''}`}>
            <OwlMascot
              state={aPensar ? 'thinking' : aFalar ? 'enthusiastic' : estadoMascote}
              alt="Tutor DuoCode"
            />
          </div>
          <div>
            <span className="duo-tutor-badge">{t(idioma, 'tutorBadge')}</span>
            <strong>{t(idioma, 'tutorNome')}</strong>
            <small>{curso?.nome || 'Trilho ativo'}</small>
          </div>
        </div>
        <button
          type="button"
          className="duo-tutor-toggle"
          onClick={() => {
            tocarSomJogo('clique', somAtivo)
            setAberto((v) => !v)
          }}
          aria-label="Alternar tutor"
        >
          {aberto ? '—' : '🦉'}
        </button>
      </div>

      {aberto && (
        <>
          <div className="duo-tutor-controls">
            <select
              className="duo-lang-select"
              value={idioma}
              onChange={(e) => {
                tocarSomJogo('clique', somAtivo)
                onChangeIdioma?.(e.target.value)
              }}
              aria-label="Idioma da mascote e da app"
            >
              {IDIOMAS_10.map((item) => (
                <option key={item.codigo} value={item.codigo}>
                  {item.flag} {item.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              className="duo-voice-btn"
              onClick={() => {
                if (vozAtiva) pararFalaMascote()
                onToggleVoz?.()
              }}
            >
              {vozAtiva ? t(idioma, 'vozOn') : t(idioma, 'vozOff')}
            </button>

            <button
              type="button"
              className="duo-voice-btn"
              onClick={() => falarTexto(ultimaRespostaTutor)}
              disabled={!vozAtiva || !ultimaRespostaTutor}
            >
              {t(idioma, 'repetirVoz')}
            </button>
          </div>

          <div className="duo-tutor-chips">
            <button
              type="button"
              onClick={() => enviarAoTutor(t(idioma, 'promptExplicar'), 'explicar')}
              disabled={aPensar}
            >
              {t(idioma, 'explicarFase')}
            </button>
            <button
              type="button"
              onClick={() => enviarAoTutor(t(idioma, 'promptBug'), 'bug')}
              disabled={aPensar}
            >
              {t(idioma, 'cacarBug')}
            </button>
          </div>

          {carregandoIa && <div className="duo-tutor-status">{t(idioma, 'aGerar')}</div>}

          <div className="duo-tutor-feed">
            {mensagens.map((m) => (
              <div
                key={m.id}
                className={m.autor === 'tutor' ? 'duo-msg is-tutor' : 'duo-msg is-user'}
              >
                <pre>{m.texto}</pre>
                {typeof m.score === 'number' && (
                  <span className="duo-msg-score">{m.score}/100</span>
                )}
              </div>
            ))}
            {aPensar && (
              <div className="duo-msg is-tutor is-typing">
                {t(idioma, 'aPensar')}
              </div>
            )}
          </div>

          <form
            className="duo-tutor-form"
            onSubmit={(e) => {
              e.preventDefault()
              enviarAoTutor()
            }}
          >
            <input
              ref={inputRef}
              value={pergunta}
              onChange={(e) => setPergunta(e.target.value)}
              placeholder={t(idioma, 'placeholderTutor')}
              disabled={aPensar}
            />
            <button type="submit" disabled={aPensar || !pergunta.trim()}>
              {t(idioma, 'enviar')}
            </button>
          </form>
        </>
      )}
    </aside>
  )
}
