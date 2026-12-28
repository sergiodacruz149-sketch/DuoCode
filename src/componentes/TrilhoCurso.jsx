import React from 'react';
import { OwlMascot } from './OwlMascot.jsx';

export default function TrilhoCurso({
  cursoNome,
  licoes = [],
  estadoJogo,
  errosCount = 0,
  gerandoIa = false,
  avisoIa = '',
  onIniciarLicao,
  onRevisarErros,
  onGerarIa,
  onToggleTreino,
  onToggleSom,
  onAbrirEditor
}) {
  const concluidas = new Set(estadoJogo?.concluidasIds || []);
  const perfeitas = new Set(estadoJogo?.perfeitasIds || []);

  // Índice da primeira lição ainda não concluída
  const indiceAtual = licoes.findIndex((l) => !concluidas.has(l.id));
  const ativoIdx = indiceAtual === -1 ? Math.max(0, licoes.length - 1) : indiceAtual;

  return (
    <section className="duocode-trilho-wrap">
      <div className="duocode-hud">
        <div className="hud-item">🔥 <strong>{estadoJogo?.ofensivaDias ?? 1}</strong> dias</div>
        <div className="hud-item">
          ❤️ <strong>{estadoJogo?.modoTreinoSemVidas ? '∞' : estadoJogo?.coracoes ?? 5}</strong>/5
        </div>
        <div className="hud-item">⚡ <strong>{estadoJogo?.xpTotal ?? 0}</strong> XP</div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" className="hud-btn" onClick={onToggleSom}>
            {estadoJogo?.somAtivo === false ? '🔇 Som OFF' : '🔊 Som ON'}
          </button>
          <button type="button" className="hud-btn" onClick={onToggleTreino}>
            {estadoJogo?.modoTreinoSemVidas ? 'Treino: ON' : 'Treino: OFF'}
          </button>
        </div>
      </div>

      <div className="duocode-trilho-acoes">
        <button type="button" className="btn-primario" disabled={gerandoIa} onClick={onGerarIa}>
          {gerandoIa ? 'A gerar com IA...' : '✨ Gerar aulas/exercícios (IA)'}
        </button>
        {errosCount > 0 && (
          <button type="button" className="btn-secundario" onClick={onRevisarErros}>
            🔁 Rever erros ({errosCount})
          </button>
        )}
        <button type="button" className="btn-secundario" onClick={onAbrirEditor}>
          💻 Abrir editor
        </button>
      </div>

      {avisoIa && <p className="duocode-aviso">{avisoIa}</p>}

      <div className="duocode-caminho">
        {licoes.map((licao, idx) => {
          const feita = concluidas.has(licao.id);
          const perfeita = perfeitas.has(licao.id);
          const atual = idx === ativoIdx && !feita;
          // Só abre a lição atual se a anterior foi concluída (idx === 0 ou concluidas.has(licoes[idx - 1].id))
          const anteriorFeita = idx === 0 || concluidas.has(licoes[idx - 1]?.id);
          const bloqueada = !feita && !anteriorFeita;
          const alinhamento = idx % 2 === 0 ? 'esquerda' : 'direita';

          let estadoClasse = 'no-bloqueado';
          if (perfeita) estadoClasse = 'no-dourado';
          else if (feita) estadoClasse = 'no-concluido';
          else if (atual || anteriorFeita) estadoClasse = 'no-atual';

          return (
            <div key={licao.id || idx} className={`no-linha ${alinhamento}`}>
              <button
                type="button"
                disabled={bloqueada}
                className={`no-circulo ${estadoClasse}`}
                onClick={() => !bloqueada && onIniciarLicao(licao, idx)}
                title={bloqueada ? 'Conclui a lição anterior para desbloquear' : licao.titulo}
              >
                <span className="no-numero">
                  {perfeita ? '👑' : feita ? '✓' : bloqueada ? '🔒' : idx + 1}
                </span>
              </button>
              <div className="no-meta">
                <div className="no-titulo">{licao.titulo}</div>
                <div className="no-sub">
                  {cursoNome} · +{licao.xp || 20} XP {bloqueada ? '· Bloqueada' : licao.origem === 'ia' ? '· IA' : ''}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="duocode-trilho-mascote">
        <OwlMascot state={gerandoIa ? 'thinking' : 'idle'} alt="Coruja DuoCode" />
      </div>
    </section>
  );
}
