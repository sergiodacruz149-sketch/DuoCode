import { useState } from 'react'
import { OwlMascot } from './OwlMascot.jsx'
import { avaliarExercicioIa } from '../servicos/conteudoIa.js'

export default function TutorMascoteIa({
  curso,
  aulaAtual,
  codigoAtual,
  estadoMascote,
  statusIa,
  carregandoIa,
  onGerarAulas,
  onEstadoMascoteChange
}) {
  const [aberto, setAberto] = useState(true)
  const [pergunta, setPergunta] = useState('')
  const [aPensar, setAPensar] = useState(false)
  const [mensagens, setMensagens] = useState(() => [
    {
      id: 'boas-vindas',
      autor: 'tutor',
      texto:
        'Estou ao teu lado no trilho. Clica numa ação rápida ou pergunta o que travou na lógica.'
    }
  ])

  async function enviarAoTutor(promptCustom, modo = 'duvida') {
    const texto = String(promptCustom ?? pergunta).trim()
    if (!texto || aPensar) return

    const msgUser = { id: `u-${Date.now()}`, autor: 'user', texto }
    setMensagens((prev) => [...prev.slice(-7), msgUser])
    if (!promptCustom) setPergunta('')

    setAPensar(true)
    onEstadoMascoteChange?.('thinking', 0)

    const enunciado =
      modo === 'explicar'
        ? `Explica de forma simples e visual a fase "${aulaAtual?.titulo || 'atual'}".`
        : modo === 'bug'
          ? `Encontra possíveis bugs ou armadilhas na fase "${aulaAtual?.titulo || 'atual'}".`
          : aulaAtual?.desafio || aulaAtual?.titulo || 'Exercício'

    const res = await avaliarExercicioIa({
      cursoId: curso?.id || 'js',
      codigo: codigoAtual || '',
      enunciado,
      perguntaTutor: texto
    })

    const respostaFormatada = res.proximaDica
      ? `${res.feedback}\n\n💡 Próximo passo: ${res.proximaDica}`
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
    onEstadoMascoteChange?.(res.mascoteState || 'excited', 3500)
  }

  return (
    <aside className={`duo-tutor-dock ${aberto ? 'is-open' : 'is-collapsed'}`}>
      <div className="duo-tutor-header">
        <div className="duo-tutor-identity">
          <div className="duo-tutor-avatar-ring">
            <OwlMascot state={aPensar ? 'thinking' : estadoMascote} alt="Tutor DuoCode" />
          </div>
          <div>
            <span className="duo-tutor-badge">TUTOR IA · AO VIVO</span>
            <strong>Coruja Mentor</strong>
            <small>{curso?.nome || 'Trilho ativo'}</small>
          </div>
        </div>
        <button
          type="button"
          className="duo-tutor-toggle"
          onClick={() => setAberto((v) => !v)}
          aria-label="Alternar tutor"
        >
          {aberto ? '—' : '🦉'}
        </button>
      </div>

      {aberto && (
        <>
          <div className="duo-tutor-chips">
            <button
              type="button"
              onClick={() => enviarAoTutor('Explica esta fase em 3 pontos simples.', 'explicar')}
              disabled={aPensar}
            >
              ✨ Explicar fase
            </button>
            <button
              type="button"
              onClick={() => enviarAoTutor('Que erros comuns devo evitar aqui?', 'bug')}
              disabled={aPensar}
            >
              🐛 Caçar bug
            </button>
            <button
              type="button"
              onClick={onGerarAulas}
              disabled={carregandoIa || aPensar}
            >
              {carregandoIa ? '⏳ A gerar...' : '⚡ +4 Fases IA'}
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
                A analisar o teu trilho e código...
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
              placeholder="Pergunta ao tutor..."
              disabled={aPensar}
            />
            <button type="submit" disabled={aPensar || !pergunta.trim()}>
              Enviar
            </button>
          </form>
        </>
      )}
    </aside>
  )
}
