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

const DOWNLOAD_TARGETS: Record<PlatformKey, DownloadTarget> = {
  apk: {
    key: "apk",
    label: "Android (.APK)",
    fileName: "DuoCode.apk",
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
    url: "https://download1586.mediafire.com/xfm6j55v7mbgt7NRk8KeXn2PD7b-_v8436GFEu3xkBS0nWStkh_P8UmA0w-p6f7hnv1GGlMppSc8NhT4jtz3j99sWVuKAMYejRs7Yg-UZLin6ddA-8o96pXj1N6rVjTJHFUT3Y7tVQLpvYl8Xcbk1Hzg92pg1_lRP72ao3ykHTAFt5o5/yx7xbog684vbd5v/DuoCode.apk",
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
    url: "https://download1335.mediafire.com/jiqjr8ggv80gx6A1uJ8iGJvyxi9jOMGai2eireypY1vgvhinlHuMNTLch82gAmKuhZ8M9wAgAf-LW3Gn5msrgXoqnuz3juoQ1x-cw5YYBwrBMtlsyQ2kWeq9Tr6zz1lvRt67Tolab0bIm8ZhoUCuvSqVW1GRi9KRZ1k_xu-o-D78J4WF/q43l1u7tx7am98i/DuoCode+Setup+1.0.0.exe",
  },
  ipa: {
    key: "ipa",
    label: "iOS (.IPA)",
    fileName: "Em breve",
    badge: "Em breve",
    headline: "Versão iOS em preparação",
    summary:
      "O pacote .IPA assinado ainda não está publicado no MediaFire. Enquanto isso, podes usar o DuoCode como atalho no iPhone.",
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

const bubbleStyle: React.CSSProperties = {
  position: "fixed",
  right: 18,
  bottom: 18,
  zIndex: 9999,
  width: 318,
  maxWidth: "calc(100vw - 36px)",
  borderRadius: 20,
  border: "1px solid rgba(125, 211, 252, 0.35)",
  background: "linear-gradient(160deg, rgba(7, 25, 65, 0.97), rgba(10, 42, 94, 0.96))",
  color: "#f8fafc",
  boxShadow: "0 20px 50px rgba(2, 10, 32, 0.65)",
  backdropFilter: "blur(12px)",
  padding: 16,
  fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif",
};

const logoStyle: React.CSSProperties = {
  width: 42,
  height: 42,
  minWidth: 42,
  maxWidth: 42,
  minHeight: 42,
  maxHeight: 42,
  borderRadius: 12,
  objectFit: "cover",
  border: "1px solid rgba(255, 255, 255, 0.2)",
  display: "block",
};

const closeBtnStyle: React.CSSProperties = {
  width: 30,
  height: 30,
  borderRadius: 10,
  border: "1px solid rgba(255, 255, 255, 0.14)",
  background: "rgba(255, 255, 255, 0.08)",
  color: "#e2e8f0",
  fontSize: 15,
  fontWeight: 700,
  cursor: "pointer",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  flexShrink: 0,
};

export function DuoCodeDownloadBubble() {
  const [hidden, setHidden] = useState(true);
  const [bubbleOpen, setBubbleOpen] = useState(true);
  const [selected, setSelected] = useState<DownloadTarget | null>(null);
  const [agreed, setAgreed] = useState(false);
  const [startedDownload, setStartedDownload] = useState(false);

  useEffect(() => {
    setHidden(isStandaloneApp());
  }, []);

  if (hidden || !bubbleOpen) return null;

  const openModal = (target: DownloadTarget) => {
    setSelected(target);
    setAgreed(false);
    setStartedDownload(false);
  };

  const confirmAndDownload = () => {
    if (!selected?.url || selected.disabled || !agreed) return;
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
      <aside style={bubbleStyle} aria-label="Baixar DuoCode">
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 10 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
            <img src="/logo-duocode.png" alt="DuoCode" style={logoStyle} />
            <div style={{ minWidth: 0 }}>
              <span
                style={{
                  display: "inline-block",
                  fontSize: 10,
                  fontWeight: 700,
                  letterSpacing: "0.06em",
                  textTransform: "uppercase",
                  color: "#7dd3fc",
                  background: "rgba(14, 165, 233, 0.18)",
                  padding: "2px 8px",
                  borderRadius: 999,
                }}
              >
                Jogo de Pseudocódigo
              </span>
              <div style={{ fontSize: 15, fontWeight: 800, marginTop: 3, lineHeight: 1.2 }}>
                Baixar DuoCode
              </div>
            </div>
          </div>

          <button
            type="button"
            aria-label="Fechar balão de download"
            onClick={() => setBubbleOpen(false)}
            style={closeBtnStyle}
          >
            ✕
          </button>
        </div>

        <p style={{ margin: "10px 0 12px", fontSize: 12, lineHeight: 1.45, color: "#cbd5e1" }}>
          Escolhe a tua plataforma para ver os detalhes antes de iniciar o download direto.
        </p>

        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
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
                  padding: "9px 12px",
                  borderRadius: 12,
                  border: isApk
                    ? "1px solid rgba(52, 211, 153, 0.45)"
                    : isExe
                      ? "1px solid rgba(56, 189, 248, 0.45)"
                      : "1px solid rgba(255, 255, 255, 0.14)",
                  background: isApk
                    ? "rgba(16, 185, 129, 0.18)"
                    : isExe
                      ? "rgba(14, 165, 233, 0.18)"
                      : "rgba(255, 255, 255, 0.06)",
                  color: item.disabled ? "#94a3b8" : "#f8fafc",
                  fontSize: 12.5,
                  fontWeight: 700,
                  cursor: "pointer",
                  textAlign: "left",
                }}
              >
                <span>{item.label}</span>
                <span style={{ fontSize: 11, opacity: 0.9 }}>
                  {item.disabled ? "Em breve" : "Ver info →"}
                </span>
              </button>
            );
          })}
        </div>
      </aside>

      {selected && (
        <div
          role="dialog"
          aria-modal="true"
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 10000,
            background: "rgba(2, 6, 23, 0.78)",
            backdropFilter: "blur(6px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 16,
            fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif",
          }}
        >
          <div
            style={{
              width: "100%",
              maxWidth: 440,
              borderRadius: 20,
              border: "1px solid rgba(125, 211, 252, 0.35)",
              background: "#071941",
              color: "#f8fafc",
              padding: 20,
              boxShadow: "0 24px 64px rgba(0, 0, 0, 0.65)",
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
