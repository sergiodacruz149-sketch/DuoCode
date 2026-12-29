import React, { useEffect, useState } from "react";

type PlatformKey = "apk" | "exe" | "ipa";

interface DownloadTarget {
  key: PlatformKey;
  label: string;
  fileName: string;
  badge: string;
  headline: string;
  summary: string;
  highlights: string[];
  notes: string[];
  url?: string;
  disabled?: boolean;
}

const SNOOZE_KEY = "duocode_ad_snooze_until_v1";
const DOWNLOADED_KEY = "duocode_ad_downloaded_v1";
const SNOOZE_MS = 5 * 60 * 1000;

const APK_DIRECT_URL = "https://download1584.mediafire.com/nb827ve7frtg4GCqkBAmfnxOr_ID4pouwuI_AzCupkWsNCx2wtLobVrndTF4dc2LTTVXZgc-fLl5NItYHb5ck1lGTbMLl8Yx3obtyAVkUbOYKLLo6OgsJ3vyhFUfEHFM4ZFbD3JrJNmUx9k0HDBj9Itnk7IRmlxkveTSnBKZ1LiPM4cP/cp37qhhhve4nnya/DuoCode-latest.apk";
const CMD_DIRECT_URL = "https://download1335.mediafire.com/jr4n2f14lgagFlibAbanGTy14VLlkj70Oy_T46HGebJOtJg4G4KEz_36c8JBmAWNG0IzVb12igrKfdOjjNYVLyrG-AYrsBqlIQu_JyRAGs8yaVOK2_HiXe7zvK23WA-rUiQxlOAxaw7GBsDyrGCww4rR4b7ij8CW8_vYz7RkUzK1EAcX/3qytoxyaf69q8f5/DuoCode+Setup+1.0.0.exe";

const DOWNLOAD_TARGETS: Record<PlatformKey, DownloadTarget> = {
  apk: {
    key: "apk",
    label: "Android (.APK)",
    fileName: "DuoCode-latest.apk",
    badge: "Download Direto",
    headline: "Joga o DuoCode no Android",
    summary:
      "Treina lógica de programação e pseudocódigo no telemóvel com acesso rápido às fases e ao modo de prática.",
    highlights: [
      "Instalação direta sem depender de fila longa na loja",
      "Ícone oficial do DuoCode e interface adaptada ao toque",
      "Ideal para estudar algoritmos em qualquer lugar",
    ],
    notes: [
      "Se o Android pedir permissão, ativa 'Instalar apps desconhecidos' no navegador ou gestor de ficheiros.",
      "Caso já tenhas uma versão antiga instalada, desinstala primeiro se o ícone ficar em cache.",
    ],
    url: APK_DIRECT_URL,
  },
  exe: {
    key: "exe",
    label: "Windows (.EXE)",
    fileName: "DuoCode Setup 1.0.0.exe",
    badge: "Instalador PC",
    headline: "Instala o DuoCode no Windows",
    summary:
      "Versão desktop pensada para sessões mais longas de pseudocódigo, testes rápidos e uso em laboratório ou PC.",
    highlights: [
      "Instalador completo DuoCode Setup 1.0.0",
      "Experiência em ecrã grande com teclado e rato",
      "Ótimo para aulas, revisões e maratonas de lógica",
    ],
    notes: [
      "No Windows SmartScreen, se aparecer aviso por ser um instalador independente, clica em 'Mais informações' -> 'Executar mesmo assim'.",
      "Confirma que o ficheiro descarregado é o DuoCode Setup 1.0.0.exe antes de abrir.",
    ],
    url: CMD_DIRECT_URL,
  },
  ipa: {
    key: "ipa",
    label: "iOS (.IPA)",
    fileName: "Em breve",
    badge: "Em breve",
    headline: "Versão iOS em preparação",
    summary:
      "O pacote .IPA assinado ainda não está publicado para download direto. Enquanto isso, podes usar o DuoCode como atalho no iPhone.",
    highlights: [
      "Abre o site no Safari em https://duo-code-liard.vercel.app/",
      "Toca em Partilhar -> Adicionar ao Ecrã Principal",
      "Acesso rápido sem gastar espaço com instaladores externos",
    ],
    notes: [
      "A distribuição de .IPA fora da App Store exige assinatura/certificado Apple válido.",
    ],
    disabled: true,
  },
};

function isStandaloneApp(): boolean {
  if (typeof window === "undefined") return true;
  const cap = (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
  if (cap?.isNativePlatform?.()) return true;
  const ua = navigator.userAgent || "";
  if (/Electron/i.test(ua)) return true;
  if (window.location.protocol === "file:") return true;
  return false;
}

function shouldShowAdNow(): boolean {
  if (isStandaloneApp()) return false;
  try {
    if (localStorage.getItem(DOWNLOADED_KEY) === "1") return false;
    const until = Number(localStorage.getItem(SNOOZE_KEY) || "0");
    if (Number.isFinite(until) && Date.now() < until) return false;
  } catch {
    // ignora bloqueio de storage
  }
  return true;
}

const backdropStyle: React.CSSProperties = {
  position: "fixed",
  inset: 0,
  zIndex: 9999,
  background: "rgba(2, 6, 23, 0.72)",
  backdropFilter: "blur(6px)",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  padding: 18,
  fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif",
};

const adCardStyle: React.CSSProperties = {
  width: "100%",
  maxWidth: 430,
  borderRadius: 24,
  border: "1px solid rgba(125, 211, 252, 0.42)",
  background: "linear-gradient(160deg, rgba(7, 25, 65, 0.98), rgba(10, 42, 94, 0.98))",
  color: "#f8fafc",
  boxShadow: "0 28px 80px rgba(2, 10, 32, 0.78)",
  padding: 22,
};

const logoStyle: React.CSSProperties = {
  width: 52,
  height: 52,
  minWidth: 52,
  maxWidth: 52,
  minHeight: 52,
  maxHeight: 52,
  borderRadius: 15,
  objectFit: "cover",
  border: "1px solid rgba(255, 255, 255, 0.22)",
  display: "block",
};

const closeBtnStyle: React.CSSProperties = {
  width: 34,
  height: 34,
  borderRadius: 11,
  border: "1px solid rgba(255, 255, 255, 0.16)",
  background: "rgba(255, 255, 255, 0.09)",
  color: "#f8fafc",
  fontSize: 16,
  fontWeight: 700,
  cursor: "pointer",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  flexShrink: 0,
};

export function DuoCodeDownloadBubble() {
  const [adOpen, setAdOpen] = useState(false);
  const [selected, setSelected] = useState<DownloadTarget | null>(null);
  const [agreed, setAgreed] = useState(false);
  const [startedDownload, setStartedDownload] = useState(false);

  useEffect(() => {
    setAdOpen(shouldShowAdNow());

    const timer = window.setInterval(() => {
      if (shouldShowAdNow()) {
        setAdOpen(true);
      }
    }, 15000);

    return () => window.clearInterval(timer);
  }, []);

  const dismissForFiveMinutes = () => {
    try {
      localStorage.setItem(SNOOZE_KEY, String(Date.now() + SNOOZE_MS));
    } catch {
      // ignora bloqueio de storage
    }
    setSelected(null);
    setAdOpen(false);
  };

  if (!adOpen) return null;

  const openModal = (target: DownloadTarget) => {
    setSelected(target);
    setAgreed(false);
    setStartedDownload(false);
  };

  const confirmAndDownload = () => {
    if (!selected?.url || selected.disabled || !agreed) return;
    try {
      localStorage.setItem(DOWNLOADED_KEY, "1");
      localStorage.removeItem(SNOOZE_KEY);
    } catch {
      // ignora bloqueio de storage
    }
    const link = document.createElement("a");
    link.href = selected.url;
    link.download = selected.fileName;
    link.rel = "noopener noreferrer";
    document.body.appendChild(link);
    link.click();
    link.remove();
    setStartedDownload(true);
  };

  return (
    <>
      {!selected && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Anúncio DuoCode"
          style={backdropStyle}
          onClick={(e) => {
            if (e.target === e.currentTarget) dismissForFiveMinutes();
          }}
        >
          <aside style={adCardStyle}>
            <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
                <img src="/logo-duocode.png" alt="DuoCode" style={logoStyle} />
                <div style={{ minWidth: 0 }}>
                  <span
                    style={{
                      display: "inline-block",
                      fontSize: 10.5,
                      fontWeight: 700,
                      letterSpacing: "0.07em",
                      textTransform: "uppercase",
                      color: "#7dd3fc",
                      background: "rgba(14, 165, 233, 0.2)",
                      padding: "3px 9px",
                      borderRadius: 999,
                    }}
                  >
                    Destaque · Jogo de Pseudocódigo
                  </span>
                  <div style={{ fontSize: 19, fontWeight: 800, marginTop: 4, lineHeight: 1.15 }}>
                    Leva o DuoCode contigo
                  </div>
                </div>
              </div>

              <button
                type="button"
                aria-label="Fechar anúncio"
                onClick={dismissForFiveMinutes}
                style={closeBtnStyle}
              >
                ✕
              </button>
            </div>

            <p style={{ margin: "14px 0 16px", fontSize: 13.5, lineHeight: 1.55, color: "#cbd5e1" }}>
              Escolhe a tua plataforma para rever os avisos e iniciar o download direto antes de continuares.
            </p>

            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {(["apk", "exe", "ipa"] as PlatformKey[]).map((key) => {
                const item = DOWNLOAD_TARGETS[key];
                const isApk = key === "apk";
                const isExe = key === "exe";
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => openModal(item)}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      padding: "12px 14px",
                      borderRadius: 14,
                      border: isApk
                        ? "1px solid rgba(52, 211, 153, 0.5)"
                        : isExe
                          ? "1px solid rgba(56, 189, 248, 0.5)"
                          : "1px solid rgba(255, 255, 255, 0.14)",
                      background: isApk
                        ? "rgba(16, 185, 129, 0.2)"
                        : isExe
                          ? "rgba(14, 165, 233, 0.2)"
                          : "rgba(255, 255, 255, 0.06)",
                      color: item.disabled ? "#94a3b8" : "#f8fafc",
                      fontSize: 13.5,
                      fontWeight: 700,
                      cursor: "pointer",
                      textAlign: "left",
                    }}
                  >
                    <span><span aria-hidden="true" style={{ marginRight: 6 }}>↓</span>{item.label}</span>
                    <span style={{ fontSize: 12, opacity: 0.92 }}>
                      {item.disabled ? "Em breve" : "Ver info →"}
                    </span>
                  </button>
                );
              })}
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 14 }}>
              <button
                type="button"
                onClick={dismissForFiveMinutes}
                style={{
                  border: "none",
                  background: "transparent",
                  color: "#94a3b8",
                  fontSize: 12.5,
                  fontWeight: 600,
                  cursor: "pointer",
                  padding: "4px 6px",
                }}
              >
                Continuar no navegador
              </button>
            </div>
          </aside>
        </div>
      )}

      {selected && (
        <div
          role="dialog"
          aria-modal="true"
          style={{
            ...backdropStyle,
            zIndex: 10000,
            background: "rgba(2, 6, 23, 0.82)",
          }}
        >
          <div
            style={{
              width: "100%",
              maxWidth: 440,
              borderRadius: 22,
              border: "1px solid rgba(125, 211, 252, 0.38)",
              background: "#071941",
              color: "#f8fafc",
              padding: 22,
              boxShadow: "0 24px 64px rgba(0, 0, 0, 0.7)",
            }}
          >
            <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12 }}>
              <div>
                <span
                  style={{
                    display: "inline-block",
                    fontSize: 11,
                    fontWeight: 700,
                    color: "#fcd34d",
                    background: "rgba(245, 158, 11, 0.18)",
                    padding: "3px 10px",
                    borderRadius: 999,
                  }}
                >
                  {selected.badge} · {selected.fileName}
                </span>
                <h2 style={{ margin: "8px 0 0", fontSize: 18, fontWeight: 800 }}>{selected.headline}</h2>
              </div>
              <button
                type="button"
                aria-label="Fechar janela"
                onClick={() => setSelected(null)}
                style={closeBtnStyle}
              >
                ✕
              </button>
            </div>

            <p style={{ margin: "12px 0", fontSize: 13.5, lineHeight: 1.5, color: "#e2e8f0" }}>
              {selected.summary}
            </p>

            <div style={{ borderRadius: 14, background: "rgba(255, 255, 255, 0.06)", padding: 12 }}>
              <div style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", color: "#7dd3fc" }}>
                Por que vale a pena baixar
              </div>
              <ul style={{ margin: "8px 0 0", paddingLeft: 18, fontSize: 12.5, lineHeight: 1.55, color: "#e2e8f0" }}>
                {selected.highlights.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>

            <div
              style={{
                marginTop: 10,
                borderRadius: 14,
                border: "1px solid rgba(251, 191, 36, 0.3)",
                background: "rgba(245, 158, 11, 0.12)",
                padding: 12,
              }}
            >
              <div style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", color: "#fcd34d" }}>
                Avisos importantes
              </div>
              <ul style={{ margin: "6px 0 0", paddingLeft: 18, fontSize: 12.5, lineHeight: 1.5, color: "#fef3c7" }}>
                {selected.notes.map((note) => (
                  <li key={note}>{note}</li>
                ))}
              </ul>
            </div>

            {!selected.disabled ? (
              <>
                <label style={{ display: "flex", alignItems: "flex-start", gap: 10, marginTop: 14, fontSize: 12.5, cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={agreed}
                    onChange={(e) => setAgreed(e.target.checked)}
                    style={{ marginTop: 2, width: 16, height: 16, accentColor: "#10b981" }}
                  />
                  <span>
                    Concordo com os avisos acima e quero iniciar o download direto de{" "}
                    <strong>{selected.fileName}</strong>.
                  </span>
                </label>

                {startedDownload && (
                  <div
                    style={{
                      marginTop: 12,
                      borderRadius: 10,
                      background: "rgba(16, 185, 129, 0.2)",
                      padding: "8px 12px",
                      fontSize: 12,
                      color: "#a7f3d0",
                    }}
                  >
                    Download iniciado. Se o navegador bloquear o pop-up, verifica a barra de transferências.
                  </div>
                )}

                <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 16 }}>
                  <button
                    type="button"
                    onClick={() => setSelected(null)}
                    style={{
                      borderRadius: 12,
                      border: "1px solid rgba(255, 255, 255, 0.16)",
                      background: "rgba(255, 255, 255, 0.08)",
                      color: "#e2e8f0",
                      padding: "9px 16px",
                      fontSize: 12.5,
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    disabled={!agreed}
                    onClick={confirmAndDownload}
                    style={{
                      borderRadius: 12,
                      border: "none",
                      background: agreed ? "#10b981" : "rgba(16, 185, 129, 0.35)",
                      color: agreed ? "#022c22" : "#94a3b8",
                      padding: "9px 16px",
                      fontSize: 12.5,
                      fontWeight: 800,
                      cursor: agreed ? "pointer" : "not-allowed",
                    }}
                  >
                    Concordo e Baixar
                  </button>
                </div>
              </>
            ) : (
              <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 16 }}>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  style={{
                    borderRadius: 12,
                    border: "none",
                    background: "#0ea5e9",
                    color: "#041c2c",
                    padding: "9px 18px",
                    fontSize: 12.5,
                    fontWeight: 800,
                    cursor: "pointer",
                  }}
                >
                  Entendi
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}




