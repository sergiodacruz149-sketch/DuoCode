import { useEffect, useState } from 'react'
import { OwlMascot } from './OwlMascot.jsx'
import { avaliarExercicioIa } from '../servicos/conteudoIa.js'
import {
  IDIOMAS_10,
  t,
  falarMascote,
  pararFalaMascote,
  tocarSomJogo
} from '../servicos/idiomaAudio.js'

export default function TutorMascoteIa({
  curso,
  aulaAtual,
  codigoAtual,
  estadoMascote,
  statusIa,
  carregandoIa,
  idioma,
  vozAtiva,
  somAtivo,
  onChangeIdioma,
  onToggleVoz,
  onGerarAulas,
  onEstadoMascoteChange
}) {
  const [aberto, setAberto] = useState(true)
  const [pergunta, setPergunta] = useState('')
  const [aPensar, setAPensar] = useState(false)
  const [aFalar, setAFalar] = useState(false)
  const [mensagens, setMensagens] = useState(() => [
    {
      id: 'boas-vindas',
      autor: 'tutor',
      texto: t(idioma, 'boasVindas')
    }
  ])

  useEffect(() => {
    setMensagens((prev) =>
      prev.map((m) =>
        m.id === 'boas-vindas' ? { ...m, texto: t(idioma, 'boasVindas') } : m
      )
    )
  }, [idioma])

  useEffect(() => {
    return () => pararFalaMascote()
  }, [])

  function falarTexto(texto) {
    falarMascote(texto, {
      idioma,
      vozAtiva,
      onStart: () => setAFalar(true),
      onEnd: () => setAFalar(false)
    })
  }

  async function enviarAoTutor(promptCustom, modo = 'duvida') {
    const texto = String(promptCustom ?? pergunta).trim()
    if (!texto || aPensar) return

    tocarSomJogo('clique', somAtivo)
    const msgUser = { id: `u-${Date.now()}`, autor: 'user', texto }
    setMensagens((prev) => [...prev.slice(-7), msgUser])
    if (!promptCustom) setPergunta('')

    setAPensar(true)
    onEstadoMascoteChange?.('thinking', 0)

    const enunciado =
      modo === 'explicar'
        ? `Explica em ${idioma} de forma simples e visual a fase "${aulaAtual?.titulo || 'atual'}".`
        : modo === 'bug'
          ? `Encontra possíveis bugs ou armadilhas na fase "${aulaAtual?.titulo || 'atual'}" e responde em ${idioma}.`
          : aulaAtual?.desafio || aulaAtual?.titulo || 'Exercício'

    const res = await avaliarExercicioIa({
      cursoId: curso?.id || 'js',
      codigo: codigoAtual || '',
      enunciado,
      perguntaTutor: texto
    })

    const respostaFormatada = res.proximaDica
      ? `${res.feedback}\n\n💡 ${t(idioma, 'proxPasso')}: ${res.proximaDica}`
      : res.feedback

    setMensagens((prev) => [
      ...prev.slice(-7),
      {
        id: `t-${Date.now() + 1}`,
        autor: 'tutor',
        texto: respostaFormatada,
        score: res.pontuacao
      }
    ])

    setAPensar(false)
    tocarSomJogo(res.aprovado ? 'acerto' : 'aviso', somAtivo)
    onEstadoMascoteChange?.(res.mascoteState || 'excited', 3500)
    falarTexto(respostaFormatada)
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
            <button
              type="button"
              onClick={() => {
                tocarSomJogo('xp', somAtivo)
                onGerarAulas?.()
              }}
              disabled={carregandoIa || aPensar}
            >
              {carregandoIa ? t(idioma, 'aGerar') : t(idioma, 'gerarFases')}
            </button>
          </div>

          {statusIa && <div className="duo-tutor-status">{statusIa}</div>}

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
