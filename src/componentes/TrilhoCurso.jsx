import React from 'react';
import { OwlMascot } from './OwlMascot.jsx';
import { t, tr } from '../servicos/idiomaAudio.js';
import { lerEstadoRecompensa, aguardarRetornoAnuncio } from '../utils/recompensaVida.js';
import ShareLifeModal from './ShareLifeModal.jsx';

export default function TrilhoCurso({
  cursoNome,
  licoes = [],
  estadoJogo,
  errosCount = 0,
  gerandoIa = false,
  idioma = 'pt-PT',
  onIniciarLicao,
  onRevisarErros,
  onToggleTreino,
  onToggleSom,
  onAbrirEditor,
  onGanharVidaBonus
}) {
  const concluidas = new Set(estadoJogo?.concluidasIds || []);
  const perfeitas = new Set(estadoJogo?.perfeitasIds || []);

  // �ndice da primeira li��o ainda n�o conclu�da
  const indiceAtual = licoes.findIndex((l) => !concluidas.has(l.id));
  const ativoIdx = indiceAtual === -1 ? Math.max(0, licoes.length - 1) : indiceAtual;
  const [recompensandoVida, setRecompensandoVida] = React.useState(false);
  const [avisoVida, setAvisoVida] = React.useState('');
  const [shareModalOpen, setShareModalOpen] = React.useState(false);
  const [returnRouteAfterShare, setReturnRouteAfterShare] = React.useState('');
  const coracoesAtuais = estadoJogo?.coracoes ?? 5;
  const podePedirBonus = !estadoJogo?.modoTreinoSemVidas && coracoesAtuais < 5;
  async function handlePedirVidaBonus() { if (!podePedirBonus || recompensandoVida) return; setAvisoVida(''); setRecompensandoVida(true); try { const res = await new Promise((resolve) => { window.__duocodeResolveShareLife = resolve; setShareModalOpen(true); setReturnRouteAfterShare(window.location.href); }); if (res?.concedida) onGanharVidaBonus?.(); else if (res?.motivo === 'cooldown') setAvisoVida(Math.max(1, Math.ceil((res.restanteMs || 0) / 1000)) + 's'); else if (res?.motivo === 'limite_diario') setAvisoVida('5/5'); } finally { setRecompensandoVida(false); } }

  return (
    <section className="duocode-trilho-wrap">
      <div className="duocode-hud">
        <div className="hud-item">?? <strong>{estadoJogo?.ofensivaDias ?? 1}</strong> dias</div>
        <div className="hud-item">
          ?? <strong>{estadoJogo?.modoTreinoSemVidas ? '8' : estadoJogo?.coracoes ?? 5}</strong>/5
          {podePedirBonus && <button type="button" className="hud-btn" disabled={recompensandoVida} onClick={handlePedirVidaBonus}>{recompensandoVida ? '...' : avisoVida ? '+1 (' + avisoVida + ')' : '+1'}</button>}
        </div>
        <div className="hud-item">? <strong>{estadoJogo?.xpTotal ?? 0}</strong> XP</div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" className="hud-btn" onClick={onToggleSom}>
            {estadoJogo?.somAtivo === false ? t(idioma, 'somOff') : t(idioma, 'somOn')}
          </button>
          <button type="button" className="hud-btn" onClick={onToggleTreino}>
            {estadoJogo?.modoTreinoSemVidas ? t(idioma, 'treinoOn') : t(idioma, 'treinoOff')}
          </button>
        </div>
      </div>

      <div className="duocode-trilho-acoes">
        {gerandoIa && (
          <span className="duocode-aviso">{t(idioma, 'aGerar')}</span>
        )}
        {errosCount > 0 && (
          <button type="button" className="btn-secundario" onClick={onRevisarErros}>
            ?? {errosCount}
          </button>
        )}
        <button type="button" className="btn-secundario" onClick={onAbrirEditor}>
          ?? {t(idioma, 'abrirEditor')}
        </button>
      </div>

      <div className="duocode-caminho">
        {licoes.map((licao, idx) => {
          const feita = concluidas.has(licao.id);
          const perfeita = perfeitas.has(licao.id);
          const atual = idx === ativoIdx && !feita;
          // S� abre a li��o atual se a anterior foi conclu�da (idx === 0 ou concluidas.has(licoes[idx - 1].id))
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
                title={bloqueada ? licao.titulo : licao.titulo}
              >
                <span className="no-numero">
                  {perfeita ? String.fromCodePoint(0x1F451) : feita ? "\u2713" : bloqueada ? String.fromCodePoint(0x1F512) : idx + 1}
                </span>
              </button>
              <div className="no-meta">
                <div className="no-titulo">{licao.titulo}</div>
                <div className="no-sub">
                  {cursoNome} � +{licao.xp || 20} XP{' '}
                  {bloqueada
                    ? `� ${t(idioma, 'porDesbloquear')}`
                    : licao.origem === 'ia'
                      ? '� IA'
                      : ''}
                </div>
              </div>
            </div>
          );
        })}
      </div>
      <ShareLifeModal
        open={shareModalOpen}
        returnUrl={returnRouteAfterShare}
        onRewardLife={() => {
          onGanharVidaBonus?.();
        }}
        onClose={() => {
          setShareModalOpen(false);
          if (typeof window !== 'undefined' && window.__duocodeResolveShareLife) {
            window.__duocodeResolveShareLife({ concedida: false, motivo: 'fechado' });
            window.__duocodeResolveShareLife = null;
          }
        }}
      />

      <div className="duocode-trilho-mascote">
        <OwlMascot state={gerandoIa ? 'thinking' : 'idle'} alt="Coruja DuoCode" />
      </div>
    </section>
  );
}


