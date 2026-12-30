const CHAVE_COOLDOWN = "duocode_vida_bonus_ultimo_ms";
const CHAVE_CONTAGEM_DIA = "duocode_vida_bonus_dia";

export const COOLDOWN_MS = 5 * 60 * 1000; // 5 minutos
export const TEMPO_MIN_AUSENCIA_MS = 8 * 1000; // 8s fora do ecrã
export const LIMITE_DIARIO = 5;

function chaveHoje() {
  return new Date().toISOString().slice(0, 10);
}

export function lerEstadoRecompensa() {
  const agora = Date.now();
  const ultimoMs = Number(localStorage.getItem(CHAVE_COOLDOWN) || "0");
  const restanteMs = Math.max(0, COOLDOWN_MS - (agora - ultimoMs));

  let registoDia = { dia: chaveHoje(), usadas: 0 };
  try {
    const parsed = JSON.parse(localStorage.getItem(CHAVE_CONTAGEM_DIA) || "{}");
    if (parsed.dia === chaveHoje()) {
      registoDia = { dia: parsed.dia, usadas: Number(parsed.usadas || 0) };
    }
  } catch {
    // ignora JSON inválido
  }

  return {
    disponivel: restanteMs === 0 && registoDia.usadas < LIMITE_DIARIO,
    restanteMs,
    usadasHoje: registoDia.usadas,
    limiteDiario: LIMITE_DIARIO,
  };
}

export function aguardarRetornoAnuncio({ onDispararFluxo } = {}) {
  return new Promise((resolve) => {
    const estado = lerEstadoRecompensa();
    if (!estado.disponivel) {
      resolve({
        concedida: false,
        motivo: estado.usadasHoje >= LIMITE_DIARIO ? "limite_diario" : "cooldown",
        restanteMs: estado.restanteMs,
      });
      return;
    }

    const inicioMs = Date.now();
    let saiuDoSeparador = false;
    let resolvido = false;

    const finalizar = (concedida, motivo) => {
      if (resolvido) return;
      resolvido = true;
      window.clearTimeout(timerLimite);
      document.removeEventListener("visibilitychange", aoMudarVisibilidade);
      window.removeEventListener("blur", aoPerderFoco);

      if (concedida) {
        const agora = Date.now();
        localStorage.setItem(CHAVE_COOLDOWN, String(agora));
        const atual = lerEstadoRecompensa();
        localStorage.setItem(
          CHAVE_CONTAGEM_DIA,
          JSON.stringify({ dia: chaveHoje(), usadas: atual.usadasHoje + 1 })
        );
      }
      resolve({ concedida, motivo });
    };

    const aoPerderFoco = () => {
      saiuDoSeparador = true;
    };

    const aoMudarVisibilidade = () => {
      if (document.hidden) {
        saiuDoSeparador = true;
        return;
      }
      const duracao = Date.now() - inicioMs;
      if (saiuDoSeparador && duracao >= TEMPO_MIN_AUSENCIA_MS) {
        finalizar(true, "retorno_limpo");
      } else {
        finalizar(false, "retorno_curto");
      }
    };

    document.addEventListener("visibilitychange", aoMudarVisibilidade);
    window.addEventListener("blur", aoPerderFoco);

    if (typeof onDispararFluxo === "function") {
      onDispararFluxo();
    }

    // Janela máxima de espera (ex.: 90s) caso o utilizador não volte
    const timerLimite = window.setTimeout(() => {
      finalizar(false, "tempo_esgotado");
    }, 90 * 1000);
  });
}
