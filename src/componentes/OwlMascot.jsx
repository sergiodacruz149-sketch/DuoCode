import { useEffect, useState } from "react";
import { MASCOT_GIFS } from "../dados/mascotGifs";

const FALLBACKS = [
  "/mascote-duo-normal.gif",
  "/mascote-duo-normal.png",
  "/mascote-coruja.png"
];

const EMOCAO_PARA_ESTADO = {
  acerto: "excited",
  acertou: "excited",
  vitoria: "enthusiastic",
  erro: "angryThinking",
  errou: "bugPanic",
  pensando: "thinking",
  login_erro: "disappointed",
  neutro: "idle"
};

export function OwlMascot({ state = "idle", emotion, alt = "Mascote DuoCode" }) {
  const estadoResolvido = emotion ? (EMOCAO_PARA_ESTADO[emotion] || emotion) : state;
  const targetSrc = MASCOT_GIFS[estadoResolvido] || MASCOT_GIFS.idle;
  const [src, setSrc] = useState(targetSrc);
  const [fallbackIdx, setFallbackIdx] = useState(0);

  useEffect(() => {
    setSrc(targetSrc);
    setFallbackIdx(0);
  }, [targetSrc]);

  const handleError = () => {
    if (fallbackIdx < FALLBACKS.length) {
      setSrc(FALLBACKS[fallbackIdx]);
      setFallbackIdx((i) => i + 1);
    }
  };

  return (
    <img
      src={src}
      alt={alt}
      onError={handleError}
      className={`duocode-mascot is-${estadoResolvido}`}
      draggable={false}
    />
  );
}
