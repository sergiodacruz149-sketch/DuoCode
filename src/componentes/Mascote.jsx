import React, { useEffect, useState } from 'react';

/** Mascote Duo: alterna automaticamente entre a animação normal e a animação a falar. */
export default function Mascote({ small = false, mood = 'happy' }) {
  const [aFalar, setAFalar] = useState(false);

  useEffect(() => {
    const timer = window.setInterval(() => setAFalar((atual) => !atual), 4200);
    return () => window.clearInterval(timer);
  }, []);

  const imagem = mood === 'talking' || aFalar
    ? '/mascote-duo-falar.gif'
    : '/mascote-duo-normal.gif';

  return (
    <div className={`mascote ${small ? 'mascote-small' : ''} mascote-${mood}`} role="img" aria-label="Duo, a coruja programadora do DuoCode">
      <img src={imagem} alt="Duo, mascote coruja do DuoCode" />
      <span className="mascote-spark" aria-hidden="true">✦</span>
      <span className="mascote-orbit" aria-hidden="true">✧</span>
      <span className="mascote-code-pop" aria-hidden="true">&lt;/&gt;</span>
    </div>
  );
}
