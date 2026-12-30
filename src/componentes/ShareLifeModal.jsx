import React, { useEffect, useMemo, useState } from "react";

const GOAL = 5;
const STORAGE_KEY = "duocode_share_life_progress_v1";
const APK_RELEASE_URL =
  import.meta.env.VITE_APK_DOWNLOAD_URL ||
  "https://github.com/sergiodacruz149-sketch/DuoCode/releases/latest/download/DuoCode.apk";

const STYLES = `
.dc-share-backdrop {
  position: fixed;
  inset: 0;
  z-index: 99999;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  background: rgba(2, 6, 23, 0.78);
  backdrop-filter: blur(6px);
}
.dc-share-card {
  width: 100%;
  max-width: 460px;
  max-height: 90vh;
  overflow-y: auto;
  border-radius: 22px;
  border: 1px solid rgba(148, 163, 184, 0.28);
  background: linear-gradient(180deg, #0f172a 0%, #090d16 100%);
  color: #f8fafc;
  padding: 20px;
  box-shadow: 0 24px 70px rgba(0, 0, 0, 0.65);
  font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif;
}
.dc-share-top { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
.dc-share-badge { display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px; border-radius: 999px; font-size: 12px; font-weight: 700; background: rgba(16, 185, 129, 0.16); color: #6ee7b7; border: 1px solid rgba(16, 185, 129, 0.35); }
.dc-share-title { margin: 8px 0 4px; font-size: 19px; font-weight: 800; line-height: 1.25; }
.dc-share-sub { margin: 0; font-size: 13px; color: #cbd5e1; }
.dc-share-close { border: 1px solid rgba(148, 163, 184, 0.3); background: rgba(30, 41, 59, 0.85); color: #f8fafc; border-radius: 10px; width: 34px; height: 34px; font-size: 15px; font-weight: 700; cursor: pointer; flex-shrink: 0; }
.dc-share-close:hover { background: #16a34a; border-color: #22c55e; }
.dc-share-progress-wrap { margin-top: 14px; }
.dc-share-progress-head { display: flex; justify-content: space-between; font-size: 12px; font-weight: 700; color: #e2e8f0; margin-bottom: 6px; }
.dc-share-bar { height: 10px; width: 100%; border-radius: 999px; background: #1e293b; overflow: hidden; }
.dc-share-bar-fill { height: 100%; background: linear-gradient(90deg, #22c55e, #38bdf8); transition: width 0.25s ease; }
.dc-share-preview { margin-top: 14px; padding: 12px; border-radius: 14px; background: rgba(2, 6, 23, 0.85); border: 1px solid rgba(71, 85, 105, 0.45); font-size: 12px; line-height: 1.5; white-space: pre-line; color: #e2e8f0; }
.dc-share-grid { margin-top: 14px; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
.dc-share-btn { border: 0; border-radius: 13px; padding: 11px 12px; font-size: 13px; font-weight: 700; color: #fff; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 6px; }
.dc-share-btn:hover { filter: brightness(1.08); }
.dc-btn-wa { background: #16a34a; }
.dc-btn-fb { background: #2563eb; }
.dc-btn-sms { background: #334155; }
.dc-btn-more { background: linear-gradient(135deg, #7c3aed, #ec4899); }
.dc-share-picker { margin-top: 10px; padding: 12px; border-radius: 14px; background: rgba(15, 23, 42, 0.95); border: 1px solid rgba(168, 85, 247, 0.45); }
.dc-share-picker-title { font-size: 12px; font-weight: 700; color: #f3e8ff; margin-bottom: 8px; }
.dc-share-picker-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
.dc-share-copy { margin-top: 10px; width: 100%; border-radius: 13px; border: 1px solid rgba(148, 163, 184, 0.35); background: rgba(30, 41, 59, 0.75); color: #f8fafc; padding: 10px 12px; font-size: 12px; font-weight: 700; cursor: pointer; }
.dc-share-done { margin-top: 14px; padding: 14px; border-radius: 14px; text-align: center; font-weight: 800; font-size: 14px; background: rgba(16, 185, 129, 0.18); border: 1px solid rgba(52, 211, 153, 0.5); color: #a7f3d0; }
`;

function resolveGlobalShareLife(payload) {
  if (typeof window !== "undefined" && typeof window.__duocodeResolveShareLife === "function") {
    const fn = window.__duocodeResolveShareLife;
    window.__duocodeResolveShareLife = null;
    fn(payload);
  }
}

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
  const [showMoreApps, setShowMoreApps] = useState(false);

  useEffect(() => {
    if (!open) return;
    setUnlocked(false);
    setShowMoreApps(false);
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      setCount(saved && typeof saved.count === "number" ? Math.min(GOAL, Math.max(0, saved.count)) : 0);
    } catch {
      setCount(0);
    }
  }, [open]);

  const inviteMessage = useMemo(
    () => [
      "🔥 EstÃ¡s a curtir programaÃ§Ã£o? Vem subir de nÃ­vel no DuoCode (criado por SÃ©rgio Da Cruz / DC)! 🚀",
      "💻 Desafios de lÃ³gica, cÃ³digo e IA com a Coruja Mentor â€” grÃ¡tis no site ou no Android:",
      "📲 Baixar APK oficial: " + APK_RELEASE_URL,
      "🌐 Jogar agora: " + shareUrl,
    ].join("\n"),
    [shareUrl]
  );

  if (!open) return null;

  const finishWithLife = (origem = "concluido") => {
    setUnlocked(true);
    try { localStorage.removeItem(STORAGE_KEY); } catch {}
    onRewardLife?.();
    resolveGlobalShareLife({ concedida: true, origem });
    setTimeout(() => {
      onClose?.();
      if (returnUrl && typeof window !== "undefined" && window.location.href !== returnUrl) {
        try { window.history.replaceState(null, "", returnUrl); } catch {}
      }
    }, 550);
  };

  const registerShare = () => {
    const now = Date.now();
    if (now - lastShareAt < 1000 || unlocked) return;
    setLastShareAt(now);
    setCount((prev) => {
      const next = Math.min(GOAL, prev + 1);
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ count: next, updatedAt: now })); } catch {}
      if (next >= GOAL) finishWithLife("meta_5_5");
      return next;
    });
  };

  const openExternal = (url) => { window.open(url, "_blank", "noopener,noreferrer"); registerShare(); };
  const whatsappHref = `https://wa.me/?text=`;
  const facebookHref = `https://www.facebook.com/sharer/sharer.php?u=&quote=`;
  const smsHref = `sms:?body=`;
  const telegramHref = `https://t.me/share/url?url=&text=`;
  const xHref = `https://twitter.com/intent/tweet?text=`;

  const handleCopyInvite = async () => {
    try { await navigator.clipboard.writeText(inviteMessage); setCopied(true); setTimeout(() => setCopied(false), 1800); registerShare(); }
    catch { openExternal(smsHref); }
  };

  const handleAppPick = async (app) => {
    if (app === "instagram") { try { await navigator.clipboard.writeText(inviteMessage); } catch {} setCopied(true); setTimeout(() => setCopied(false), 1800); openExternal("https://www.instagram.com/"); return; }
    if (app === "tiktok") { try { await navigator.clipboard.writeText(inviteMessage); } catch {} setCopied(true); setTimeout(() => setCopied(false), 1800); openExternal("https://www.tiktok.com/upload"); return; }
    if (app === "telegram") return openExternal(telegramHref);
    if (app === "x") return openExternal(xHref);
    if (app === "sistema" && navigator.share) { try { await navigator.share({ title: "DuoCode", text: inviteMessage, url: shareUrl }); registerShare(); return; } catch {} }
    handleCopyInvite();
  };

  const progressPct = Math.round((count / GOAL) * 100);

  return (
    <div className="dc-share-backdrop" role="dialog" aria-modal="true" onClick={(e) => { if (e.target === e.currentTarget) finishWithLife("fechar_backdrop"); }}>
      <style>{STYLES}</style>
      <div className="dc-share-card">
        <div className="dc-share-top">
          <div>
            <span className="dc-share-badge">💚 +1 Vida Extra â€¢ Sem AnÃºncios</span>
            <h3 className="dc-share-title">Partilha o DuoCode com a tropa!</h3>
            <p className="dc-share-sub">Completa 5 partilhas â€” ou fecha no X para resgatar +1 vida agora.</p>
          </div>
          <button type="button" onClick={() => finishWithLife("fechar_x")} className="dc-share-close" title="Resgatar +1 vida e fechar">âœ•</button>
        </div>
        <div className="dc-share-progress-wrap">
          <div className="dc-share-progress-head"><span>⚡ Progresso</span><span>{count} / {GOAL}</span></div>
          <div className="dc-share-bar"><div className="dc-share-bar-fill" style={{ width: `%` }} /></div>
        </div>
        <div className="dc-share-preview">{inviteMessage}</div>
        {unlocked ? (
          <div className="dc-share-done">🎉 Vida desbloqueada! +1 ❤ adicionada ao teu trilho.</div>
        ) : (
          <>
            <div className="dc-share-grid">
              <button type="button" onClick={() => openExternal(whatsappHref)} className="dc-share-btn dc-btn-wa">💬 WhatsApp</button>
              <button type="button" onClick={() => openExternal(facebookHref)} className="dc-share-btn dc-btn-fb">📘 Facebook</button>
              <button type="button" onClick={() => openExternal(smsHref)} className="dc-share-btn dc-btn-sms">✉ SMS</button>
              <button type="button" onClick={() => setShowMoreApps((v) => !v)} className="dc-share-btn dc-btn-more">✨ Outros apps</button>
            </div>
            {showMoreApps && (
              <div className="dc-share-picker">
                <div className="dc-share-picker-title">Escolhe onde queres partilhar (convite copiado p/ Stories/VÃ­deos):</div>
                <div className="dc-share-picker-grid">
                  <button type="button" onClick={() => handleAppPick("instagram")} className="dc-share-btn dc-btn-more">📸 Instagram</button>
                  <button type="button" onClick={() => handleAppPick("tiktok")} className="dc-share-btn dc-btn-sms">🎵 TikTok</button>
                  <button type="button" onClick={() => handleAppPick("telegram")} className="dc-share-btn dc-btn-fb">✈ Telegram</button>
                  <button type="button" onClick={() => handleAppPick("x")} className="dc-share-btn dc-btn-wa">ð• X / Twitter</button>
                  <button type="button" onClick={() => handleAppPick("sistema")} className="dc-share-btn dc-btn-sms" style={{ gridColumn: "1 / -1" }}>📲 Menu do aparelho</button>
                </div>
              </div>
            )}
            <button type="button" onClick={handleCopyInvite} className="dc-share-copy">
              {copied ? "✅ Convite copiado! (+1)" : "📋 Copiar convite chamativo (site + APK)"}
            </button>
          </>
        )}
      </div>
    </div>
  );
}