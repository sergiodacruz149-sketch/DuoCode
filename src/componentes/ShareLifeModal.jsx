import React, { useEffect, useMemo, useState } from "react";

const GOAL = 5;
const STORAGE_KEY = "duocode_share_life_progress_v1";
const APK_RELEASE_URL =
  import.meta.env.VITE_APK_DOWNLOAD_URL ||
  "https://github.com/sergiodacruz149-sketch/DuoCode/releases/latest/download/DuoCode.apk";

export default function ShareLifeModal({
  open,
  onClose,
  onRewardLife,
  returnUrl,
  shareUrl = typeof window !== "undefined" ? window.location.origin : "https://duo-code.vercel.app",
}) {
  const [count, setCount] = useState(0);
  const [copied, setCopied] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [lastShareAt, setLastShareAt] = useState(0);

  useEffect(() => {
    if (!open) return;
    setUnlocked(false);
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      setCount(saved && typeof saved.count === "number" ? Math.min(GOAL, Math.max(0, saved.count)) : 0);
    } catch {
      setCount(0);
    }
  }, [open]);

  const inviteMessage = useMemo(
    () =>
      [
        "Estas a aprender programacao? Entra no DuoCode, criado por Sergio Da Cruz (DC)!",
        "Treina logica, codigo e IA passo a passo no site ou instala ja o app Android (APK):",
        "Baixar app (APK): " + APK_RELEASE_URL,
        "Site oficial: " + shareUrl,
      ].join("\n"),
    [shareUrl]
  );

  if (!open) return null;

  const completeReward = () => {
    setUnlocked(true);
    try { localStorage.removeItem(STORAGE_KEY); } catch {}
    onRewardLife?.();
    if (typeof window !== "undefined" && window.__duocodeResolveShareLife) { window.__duocodeResolveShareLife({ concedida: true }); window.__duocodeResolveShareLife = null; }
    setTimeout(() => {
      onClose?.();
      if (returnUrl && typeof window !== "undefined" && window.location.href !== returnUrl) {
        window.history.replaceState(null, "", returnUrl);
      }
    }, 650);
  };

  const registerShare = () => {
    const now = Date.now();
    if (now - lastShareAt < 1200 || unlocked) return;
    setLastShareAt(now);
    setCount((prev) => {
      const next = Math.min(GOAL, prev + 1);
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ count: next, updatedAt: now })); } catch {}
      if (next >= GOAL) completeReward();
      return next;
    });
  };

  const openExternal = (url) => {
    window.open(url, "_blank", "noopener,noreferrer");
    registerShare();
  };

  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(inviteMessage)}`;
  const facebookHref = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}&quote=${encodeURIComponent(inviteMessage)}`;
  const smsHref = `sms:?body=${encodeURIComponent(inviteMessage)}`;

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: "DuoCode", text: inviteMessage, url: shareUrl });
        registerShare();
        return;
      } catch {}
    }
    openExternal(whatsappHref);
  };

  const handleCopyInvite = async () => {
    try {
      await navigator.clipboard.writeText(inviteMessage);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
      registerShare();
    } catch {
      openExternal(smsHref);
    }
  };

  const progressPct = Math.round((count / GOAL) * 100);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4" role="dialog" aria-modal="true">
      <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-5 text-white shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-300">+1 Vida sem anuncios</span>
            <h3 className="mt-2 text-lg font-bold">Partilha com 5 amigos</h3>
            <p className="mt-1 text-xs text-slate-300">Completa 5 partilhas para ganhar +1 vida e voltar ao trilho.</p>
          </div>
          <button type="button" onClick={() => { if (typeof window !== "undefined" && window.__duocodeResolveShareLife) { window.__duocodeResolveShareLife({ concedida: false, motivo: "fechado" }); window.__duocodeResolveShareLife = null; } onClose?.(); }} className="rounded-lg px-2 py-1 text-sm text-slate-400 hover:bg-slate-800 hover:text-white">X</button>
        </div>
        <div className="mt-4">
          <div className="mb-1.5 flex items-center justify-between text-xs font-medium"><span>Progresso</span><span>{count} / {GOAL}</span></div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800"><div className="h-full bg-emerald-400 transition-all duration-300" style={{ width: `${progressPct}%` }} /></div>
        </div>
        <div className="mt-4 whitespace-pre-line rounded-xl border border-slate-800 bg-slate-950/90 p-3 text-xs text-slate-200">{inviteMessage}</div>
        {unlocked ? (
          <div className="mt-4 rounded-xl border border-emerald-500/40 bg-emerald-500/15 p-3 text-center text-sm font-semibold text-emerald-200">5/5 concluido. +1 vida adicionada.</div>
        ) : (
          <>
            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <button type="button" onClick={() => openExternal(whatsappHref)} className="rounded-xl bg-emerald-600 px-3 py-2.5 text-sm font-semibold hover:bg-emerald-500">WhatsApp</button>
              <button type="button" onClick={() => openExternal(facebookHref)} className="rounded-xl bg-blue-600 px-3 py-2.5 text-sm font-semibold hover:bg-blue-500">Facebook</button>
              <button type="button" onClick={() => openExternal(smsHref)} className="rounded-xl bg-slate-800 px-3 py-2.5 text-sm font-semibold hover:bg-slate-700">Mensagem (SMS)</button>
              <button type="button" onClick={handleNativeShare} className="rounded-xl bg-indigo-600 px-3 py-2.5 text-sm font-semibold hover:bg-indigo-500">Outros apps</button>
            </div>
            <button type="button" onClick={handleCopyInvite} className="mt-2.5 w-full rounded-xl border border-slate-700 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800">
              {copied ? "Convite copiado (+1)" : "Copiar convite (site + APK)"}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
