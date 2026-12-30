import { useEffect } from "react";

const ZONA_VIGNETTE = import.meta.env.VITE_MONETAG_VIGNETTE_ZONE || "12604066";

export default function AnuncioRodape() {
  useEffect(() => {
    if (!ZONA_VIGNETTE) return;
    if (document.querySelector('script[data-duocode-monetag="true"]')) return;

    const script = document.createElement("script");
    script.async = true;
    script.dataset.duocodeMonetag = "true";
    script.dataset.zone = ZONA_VIGNETTE;
    script.src = "https://n6wxm.com/vignette.min.js";
    (document.body || document.documentElement).appendChild(script);
  }, []);

  if (!ZONA_VIGNETTE) return null;

  return (
    <aside
      aria-label="Publicidade"
      className="mt-4 rounded-xl border border-white/10 bg-slate-900/60 px-3 py-2 text-xs text-slate-400"
    >
      Patrocínio · Mantém o DuoCode gratuito na v1
    </aside>
  );
}
