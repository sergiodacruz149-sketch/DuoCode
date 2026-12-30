import React, { useMemo, useState } from 'react';
import { AgeGate15Plus } from '../AgeGate15Plus.jsx';
import { construirSessaoLicao, validarPassoLocal } from '../logica/motorJogo.js';
import { avaliarExercicioIa } from '../servicos/conteudoIa.js';
import {tocarSomJogo, falarMascote, solicitarPermissaoVoz} from '../servicos/idiomaAudio.js';

export default function SessaoJogo({
  cursoId,
  cursoNome,
  licao,
  estadoJogo,
  errosAnteriores = [],
  onPerderVida,
  onRegistarErro,
  onRemoverErro,
  onConcluirSessao,
  onSair
}) {
  const passos = useMemo(
    () => construirSessaoLicao(licao, cursoNome, errosAnteriores, cursoId),
    [licao, cursoNome, errosAnteriores, cursoId]
  );

  const [indice, setIndice] = useState(0);
  const [escolha, setEscolha] = useState('');
  const [blocosSelecionados, setBlocosSelecionados] = useState([]);
  const [codigo, setCodigo] = useState(passos[0]?.codigoInicial || '');
  const [combo, setCombo] = useState(0);
  const [xpGanho, setXpGanho] = useState(0);
  const [errosSessao, setErrosSessao] = useState(0);
  const [feedback, setFeedback] = useState(null); // { ok: boolean, texto: string }
  const [avaliando, setAvaliando] = useState(false);
  const [idadeConfirmada, setIdadeConfirmada] = useState(() => { try { return localStorage.getItem('duocode_age_15_ok') === '1'; } catch { return false; } });
  if (!idadeConfirmada) { return (<div className="p-4"><AgeGate15Plus onConfirm={() => { try { localStorage.setItem('duocode_age_15_ok', '1'); } catch {} setIdadeConfirmada(true); }} /></div>); }

  const passo = passos[indice];
  const progressoPct = Math.round(((indice + (feedback?.ok ? 1 : 0)) / passos.length) * 100);

  function alternarBloco(bloco) {
    if (feedback) return;
    setBlocosSelecionados((prev) =>
      prev.includes(bloco) ? prev.filter((b) => b !== bloco) : [...prev, bloco]
    );
  }

  async function verificarResposta() {
    if (!passo || avaliando) return;

    let resultado = null;
    if (passo.tipo === 'escolha' || passo.tipo === 'lacuna') {
      resultado = validarPassoLocal(passo, escolha);
    } else if (passo.tipo === 'ordenar') {
      resultado = validarPassoLocal(passo, blocosSelecionados);
    } else {
      setAvaliando(true);
      const aval = await avaliarExercicioIa({
        cursoId,
        codigo,
        enunciado: passo.prompt
      });
      setAvaliando(false);

      if (aval.offline) {
        // Fallback local rÃ¡pido se não houver rede/IA no momento
        const temCodigo = codigo.trim().length >= 8;
        resultado = {
          acertou: temCodigo,
          feedback: temCodigo
            ? `${aval.feedback} (Validado localmente por ter c\u00f3digo estruturado.)`
            : 'Escreve pelo menos uma linha de c\u00f3digo antes de verificar.'
        };
      } else {
        resultado = {
          acertou: Boolean(aval.aprovado),
          feedback: aval.feedback || (aval.aprovado ? 'C\u00f3digo aprovado!' : 'Rev\u00ea o c\u00f3digo.')
        };
      }
    }

    if (resultado.acertou) {
      try { tocarSomJogo('acerto', true); } catch {}
      const bonusCombo = combo >= 2 ? 5 : 0;
      setCombo((c) => c + 1);
      setXpGanho((x) => x + (passo.xp || 10) + bonusCombo);
      setFeedback({ ok: true, texto: resultado.feedback });
      if (passo.ehRevisao) {
        onRemoverErro?.(passo.id.replace(/^rev-/, ''));
      }
    } else {
      setCombo(0);
      try { tocarSomJogo('erro', true); } catch {}
      setErrosSessao((e) => e + 1);
      setFeedback({ ok: false, texto: resultado.feedback });
      onRegistarErro?.(passo);
      onPerderVida?.();
    }
  }

  function avancar() {
    setFeedback(null);
    setEscolha('');
    setBlocosSelecionados([]);

    if (indice + 1 < passos.length) {
      const proximo = passos[indice + 1];
      setIndice((i) => i + 1);
      setCodigo(proximo.codigoInicial || '');
    } else {
      onConcluirSessao?.({
        licaoId: licao.id,
        xpGanho,
        perfeita: errosSessao === 0
      });
    }
  }

  if (!passo) return null;

  return (
    <div className="duocode-sessao">
      <header className="sessao-topo">
        <button type="button" className="btn-fechar" onClick={onSair}>&#10005;</button>
        <div className="barra-progresso">
          <div className="barra-fill" style={{ width: `${progressoPct}%` }} />
        </div>
        <div className="sessao-vidas">{estadoJogo?.modoTreinoSemVidas ? 'âˆž' : estadoJogo?.coracoes ?? 5}
          {combo >= 2 && <span className="combo-badge">🔥 {combo}x</span>}
        </div>
      </header>

      <main className="sessao-corpo">
        {passo.ehRevisao && <span className="tag-revisao">Revisão de erro</span>}
        <h2 className="sessao-prompt">{passo.prompt}</h2>
        {passo.contexto && <p className="sessao-contexto">{passo.contexto}</p>}

        {(passo.tipo === 'escolha' || passo.tipo === 'lacuna') && (
          <div className="opcoes-lista">
            {passo.opcoes.map((op) => (
              <button
                key={op}
                type="button"
                disabled={Boolean(feedback)}
                className={`opcao-card ${escolha === op ? 'selecionada' : ''}`}
                onClick={() => setEscolha(op)}
              >
                <code>{op}</code>
              </button>
            ))}
          </div>
        )}

        {passo.tipo === 'ordenar' && (
          <>
            <div className="zona-resposta">
              {blocosSelecionados.length === 0 ? (
                <span className="placeholder-blocos">Toca nos blocos abaixo para montar a resposta</span>
              ) : (
                blocosSelecionados.map((b, i) => (
                  <button
                    key={`${b}-${i}`}
                    type="button"
                    className="bloco-chip ativo"
                    onClick={() => alternarBloco(b)}
                  >
                    {b}
                  </button>
                ))
              )}
            </div>
            <div className="banco-blocos">
              {passo.blocosDisponiveis.map((b, i) => {
                const usado = blocosSelecionados.includes(b);
                return (
                  <button
                    key={`${b}-${i}`}
                    type="button"
                    disabled={usado || Boolean(feedback)}
                    className={`bloco-chip ${usado ? 'usado' : ''}`}
                    onClick={() => alternarBloco(b)}
                  >
                    {b}
                  </button>
                );
              })}
            </div>
          </>
        )}

        {passo.tipo === 'codigo' && (
          <textarea
            className="editor-rapido"
            rows={6}
            value={codigo}
            disabled={Boolean(feedback) || avaliando}
            onChange={(e) => setCodigo(e.target.value)}
            placeholder="Escreve a tua solução aqui..."
          />
        )}
      </main>

      <footer className={`sessao-rodape ${feedback ? (feedback.ok ? 'ok' : 'erro') : ''}`}>
        <div className="rodape-texto">
          {feedback ? (
            <>
              <strong>{feedback.ok ? "\u2713 Correto!" : String.fromCodePoint(0x274C)+" Aten\u00E7\u00E3o"}</strong>
              <p>{feedback.texto}</p>
            </>
          ) : (
            <span>Dica: {passo.dica}</span>
          )}
        </div>

        {!feedback ? (
          <button
            type="button"
            className="btn-verificar"
            disabled={avaliando}
            onClick={verificarResposta}
          >
            {avaliando ? 'A avaliar...' : 'Verificar'}
          </button>
        ) : (
          <button type="button" className="btn-continuar" onClick={avancar}>
            Continuar →
          </button>
        )}
      </footer>
    </div>
  );
}

