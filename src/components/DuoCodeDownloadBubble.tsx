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
      "No Windows SmartScreen, se aparecer aviso por ser um instalador independente, clica em 'Mais informações' → 'Executar mesmo assim'.",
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
      "Toca em Partilhar → Adicionar ao Ecrã Principal",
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
      <div className="fixed bottom-4 right-4 z-40 w-[310px] max-w-[calc(100vw-2rem)] rounded-2xl border border-sky-400/30 bg-[#071941]/95 p-4 text-white shadow-2xl backdrop-blur">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <img src="/logo-duocode.png" alt="DuoCode" className="h-9 w-9 rounded-xl border border-white/15 object-cover" />
            <div>
              <span className="inline-block rounded-full bg-sky-500/20 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-sky-300">
                Jogo de Pseudocódigo
              </span>
              <h3 className="text-sm font-bold leading-tight">Baixar DuoCode</h3>
            </div>
          </div>
          <button
            type="button"
            aria-label="Fechar balão de download"
            onClick={() => setBubbleOpen(false)}
            className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/10 text-sm font-bold text-slate-200 transition hover:bg-red-500/80 hover:text-white"
          >
            ✕
          </button>
        </div>
        <p className="mt-2.5 text-xs leading-relaxed text-slate-300">
          Escolhe a tua plataforma para ver os detalhes antes de iniciar o download direto.
        </p>
        <div className="mt-3 grid grid-cols-1 gap-2">
          <button
            type="button"
            onClick={() => openModal(DOWNLOAD_TARGETS.apk)}
            className="flex items-center justify-between rounded-xl bg-emerald-500/20 px-3 py-2 text-left text-xs font-semibold text-emerald-200 ring-1 ring-emerald-400/40 transition hover:bg-emerald-500/30"
          >
            <span>Android (.APK)</span>
            <span className="text-[11px] opacity-90">Ver info →</span>
          </button>
          <button
            type="button"
            onClick={() => openModal(DOWNLOAD_TARGETS.exe)}
            className="flex items-center justify-between rounded-xl bg-sky-500/20 px-3 py-2 text-left text-xs font-semibold text-sky-200 ring-1 ring-sky-400/40 transition hover:bg-sky-500/30"
          >
            <span>Windows (.EXE)</span>
            <span className="text-[11px] opacity-90">Ver info →</span>
          </button>
          <button
            type="button"
            onClick={() => openModal(DOWNLOAD_TARGETS.ipa)}
            className="flex items-center justify-between rounded-xl bg-white/5 px-3 py-2 text-left text-xs font-medium text-slate-400 ring-1 ring-white/10 transition hover:bg-white/10"
          >
            <span>iOS (.IPA)</span>
            <span className="text-[11px]">Em breve</span>
          </button>
        </div>
      </div>

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm" role="dialog" aria-modal="true">
          <div className="w-full max-w-md rounded-2xl border border-sky-400/30 bg-[#071941] p-5 text-white shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="inline-block rounded-full bg-amber-400/20 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300">
                  {selected.badge} · {selected.fileName}
                </span>
                <h2 className="mt-1.5 text-lg font-bold">{selected.headline}</h2>
              </div>
              <button
                type="button"
                aria-label="Fechar janela"
                onClick={() => setSelected(null)}
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 text-sm font-bold text-slate-200 transition hover:bg-red-500/80 hover:text-white"
              >
                ✕
              </button>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-slate-200">{selected.summary}</p>
            <div className="mt-4 rounded-xl bg-white/5 p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-sky-300">Por que vale a pena baixar</p>
              <ul className="mt-2 space-y-1.5 text-xs text-slate-200">
                {selected.highlights.map((item) => (
                  <li key={item}>• {item}</li>
                ))}
              </ul>
            </div>
            <div className="mt-3 rounded-xl border border-amber-400/25 bg-amber-500/10 p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-amber-300">Avisos importantes</p>
              <ul className="mt-1.5 space-y-1.5 text-xs text-amber-100/90">
                {selected.notes.map((note) => (
                  <li key={note}>• {note}</li>
                ))}
              </ul>
            </div>
            {!selected.disabled ? (
              <>
                <label className="mt-4 flex cursor-pointer items-start gap-2.5 text-xs text-slate-200">
                  <input
                    type="checkbox"
                    checked={agreed}
                    onChange={(e) => setAgreed(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded accent-emerald-400"
                  />
                  <span>
                    Concordo com os avisos acima e quero iniciar o download direto de <strong>{selected.fileName}</strong>.
                  </span>
                </label>
                {startedDownload && (
                  <p className="mt-3 rounded-lg bg-emerald-500/15 px-3 py-2 text-xs text-emerald-200">
                    Download iniciado. Se o navegador bloquear o pop-up, verifica a barra de transferências.
                  </p>
                )}
                <div className="mt-4 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setSelected(null)}
                    className="rounded-xl bg-white/10 px-4 py-2 text-xs font-semibold text-slate-200 hover:bg-white/15"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    disabled={!agreed}
                    onClick={confirmAndDownload}
                    className="rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Concordo e Baixar
                  </button>
                </div>
              </>
            ) : (
              <div className="mt-4 flex justify-end">
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="rounded-xl bg-sky-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-sky-400"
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
