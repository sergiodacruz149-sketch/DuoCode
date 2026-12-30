const STORAGE_PREFIX = "duocode_tutor_lock_v1_";

function chaveConta(usuarioId = "anon") {
  return `${STORAGE_PREFIX}${String(usuarioId || "anon").trim()}`;
}

export function lerEstadoBloqueio(usuarioId = "anon") {
  try {
    const raw = localStorage.getItem(chaveConta(usuarioId));
    if (!raw) return { tentativas: 0, ciclo: 0, bloqueadoAte: 0 };
    const data = JSON.parse(raw);
    return {
      tentativas: Number(data?.tentativas) || 0,
      ciclo: Number(data?.ciclo) || 0,
      bloqueadoAte: Number(data?.bloqueadoAte) || 0
    };
  } catch {
    return { tentativas: 0, ciclo: 0, bloqueadoAte: 0 };
  }
}

export function salvarEstadoBloqueio(usuarioId = "anon", estado) {
  try {
    localStorage.setItem(chaveConta(usuarioId), JSON.stringify(estado));
  } catch {}
}

export function minutosBloqueioPorCiclo(ciclo) {
  const n = Math.max(1, Number(ciclo) || 1);
  return 5 * Math.pow(2, n - 1);
}

export function registarTentativaTutor(usuarioId = "anon", agora = Date.now()) {
  const atual = lerEstadoBloqueio(usuarioId);

  if (atual.bloqueadoAte > agora) {
    const restanteMs = atual.bloqueadoAte - agora;
    return {
      bloqueado: true,
      restanteMs,
      minutos: Math.ceil(restanteMs / 60000),
      ciclo: atual.ciclo,
      tentativas: atual.tentativas
    };
  }

  const tentativas = atual.tentativas + 1;
  if (tentativas >= 5) {
    const ciclo = atual.ciclo + 1;
    const minutos = minutosBloqueioPorCiclo(ciclo);
    const bloqueadoAte = agora + minutos * 60 * 1000;
    const proximo = { tentativas: 0, ciclo, bloqueadoAte };
    salvarEstadoBloqueio(usuarioId, proximo);
    return {
      bloqueado: true,
      acabouDeBloquear: true,
      restanteMs: bloqueadoAte - agora,
      minutos,
      ciclo,
      tentativas: 0
    };
  }

  const proximo = { ...atual, tentativas };
  salvarEstadoBloqueio(usuarioId, proximo);
  return {
    bloqueado: false,
    acabouDeBloquear: false,
    restanteMs: 0,
    minutos: 0,
    ciclo: atual.ciclo,
    tentativas
  };
}

export function anexarAvisoPolitica(resposta, idioma = "pt-PT") {
  const base = String(resposta || "").trim();
  const avisoPt =
    "Sérgio Da Cruz não permite questões não associadas à aula ou ao app. " +
    "Mais de 5 tentativas bloqueiam a conta por 5 minutos; se ao abrir voltares a fazer 5 tentativas, " +
    "sobe para 10 minutos, depois 20 minutos e assim sucessivamente.";

  const avisoEn =
    "Sérgio Da Cruz does not allow questions unrelated to the lesson or the app. " +
    "More than 5 attempts lock the account for 5 minutes; repeating 5 attempts after reopening " +
    "escalates to 10 minutes, then 20 minutes, and so on.";

  const aviso = String(idioma || "pt").toLowerCase().startsWith("en") ? avisoEn : avisoPt;
  if (base.includes("Sérgio Da Cruz")) return base;
  return base ? `${base}\n\n${aviso}` : aviso;
}
