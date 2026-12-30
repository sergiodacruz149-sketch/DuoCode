import { useEffect } from "react";
const ZONA_VIGNETTE = import.meta.env.VITE_MONETAG_VIGNETTE_ZONE || "12604066";
export function dispararVignetteMonetag() {
  if (!ZONA_VIGNETTE) return false;
  window.dispatchEvent(new CustomEvent("duocode:monetag-vignette", { detail: { zone: ZONA_VIGNETTE } }));
  return Boolean(document.querySelector('script[data-duocode-monetag="true"]'));
}
export default function AnuncioRodape() {
  useEffect(() => {
    if (!ZONA_VIGNETTE || document.querySelector('script[data-duocode-monetag="true"]')) return;
    const s = document.createElement("script");
    s.async = true; s.dataset.duocodeMonetag = "true"; s.dataset.zone = ZONA_VIGNETTE; s.src = "https://n6wxm.com/vignette.min.js";
    (document.body || document.documentElement).appendChild(s);
  }, []);
  if (!ZONA_VIGNETTE) return null;
  return <aside aria-label="Publicidade" className="mt-4 rounded-xl border border-white/10 bg-slate-900/60 px-3 py-2 text-xs text-slate-400">Patrocinio � DuoCode v1</aside>;
}
