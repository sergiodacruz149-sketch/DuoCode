import { courseById } from '../dados/cursos.js';
import { obterLicoes } from '../dados/licoes.js';

const CACHE_PREFIX = 'duocode_ia_pack_v1_';
const DEFAULT_TIMEOUT_MS = 45000;

function getApiBaseUrl() {
  const envUrl =
    typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_API_URL
      ? String(import.meta.env.VITE_API_URL).trim()
      : '';
  return envUrl.replace(/\/+$/, '');
}

function readCache(cursoId) {
  try {
    const raw = localStorage.getItem(`${CACHE_PREFIX}${cursoId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.licoes)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeCache(cursoId, payload) {
  try {
    localStorage.setItem(
      `${CACHE_PREFIX}${cursoId}`,
      JSON.stringify({
        ...payload,
        atualizadoEm: new Date().toISOString()
      })
    );
  } catch {
    // Ignora erros de quota/armazenamento no navegador
  }
}

async function fetchJsonWithTimeout(url, options = {}, timeoutMs = DEFAULT_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(new Error(`Timeout após ${timeoutMs}ms`)), timeoutMs);

  try {
    const res = await fetch(url, {
      ...options,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {})
      }
    });

    if (!res.ok) {
      let detalhe = '';
      try {
        const errJson = await res.json();
        detalhe = errJson?.erro ? `: ${errJson.erro}` : '';
      } catch {
        // Ignora corpo não-JSON
      }
      throw new Error(`HTTP ${res.status}${detalhe}`);
    }
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Devolve aulas e exercícios combinando a base local + cache IA.
 * Nunca falha se não houver ligação ao backend.
 */
export function obterPacoteLocal(cursoId) {
  const curso = courseById(cursoId);
  const cache = readCache(curso.id);
  const extrasIa = cache?.licoes || [];
  const licoes = obterLicoes(curso.id, extrasIa);
  const exerciciosIa = Array.isArray(cache?.exercicios) ? cache.exercicios : [];

  return {
    cursoId: curso.id,
    cursoNome: curso.nome,
    origem: extrasIa.length > 0 ? 'cache-ia' : 'local',
    atualizadoEm: cache?.atualizadoEm || null,
    licoes,
    exerciciosIa
  };
}

/**
 * Gera ou atualiza um pacote de aulas e exercícios via servidor (/api/ai/pack)
 * e guarda em cache local para uso offline.
 */
export async function gerarPacoteCursoIa({
  cursoId,
  nivel = 'Iniciante',
  quantidade = 2,
  provider = 'gemini',
  forcarAtualizacao = false
}) {
  const curso = courseById(cursoId);
  const cache = readCache(curso.id);

  if (!forcarAtualizacao && cache && Array.isArray(cache.licoes) && cache.licoes.length > 0) {
    return obterPacoteLocal(curso.id);
  }

  const baseUrl = getApiBaseUrl();
  if (!baseUrl) {
    return {
      ...obterPacoteLocal(curso.id),
      aviso: 'VITE_API_URL não configurado — a usar apenas o conteúdo local.'
    };
  }

  try {
    const data = await fetchJsonWithTimeout(`${baseUrl}/api/ai/pack`, {
      method: 'POST',
      body: JSON.stringify({
        cursoId: curso.id,
        cursoNome: curso.nome,
        nivel: curso.nivel || nivel,
        quantidade,
        provider
      })
    });

    const licoesIa = Array.isArray(data?.licoes) ? data.licoes : [];
    const exerciciosIa = Array.isArray(data?.exercicios) ? data.exercicios : [];

    writeCache(curso.id, {
      provider: data?.provider || provider,
      licoes: licoesIa,
      exercicios: exerciciosIa
    });

    return obterPacoteLocal(curso.id);
  } catch (err) {
    const motivo = err?.cause?.message || err?.message || 'Erro desconhecido';
    return {
      ...obterPacoteLocal(curso.id),
      aviso: `Sem resposta da IA (${motivo}). Fallback local activo.`
    };
  }
}

/**
 * Pede avaliação/correção de código ou resposta ao servidor (/api/ai/grade).
 */
export async function avaliarExercicioIa({
  cursoId,
  codigo,
  enunciado,
  provider = 'gemini'
}) {
  const curso = courseById(cursoId);
  const baseUrl = getApiBaseUrl();

  if (!baseUrl) {
    return {
      ok: false,
      offline: true,
      mascoteState: 'determined',
      feedback: 'Modo offline ativo: guarda e testa o teu código localmente ou exporta a cópia .txt.'
    };
  }

  try {
    const data = await fetchJsonWithTimeout(`${baseUrl}/api/ai/grade`, {
      method: 'POST',
      body: JSON.stringify({
        cursoId: curso.id,
        cursoNome: curso.nome,
        codigo: String(codigo || ''),
        enunciado: String(enunciado || ''),
        provider
      })
    });

    return {
      ok: true,
      offline: false,
      aprovado: Boolean(data?.aprovado),
      pontuacao: Number(data?.pontuacao ?? 0),
      mascoteState: data?.mascoteState || (data?.aprovado ? 'excited' : 'angryThinking'),
      feedback: data?.feedback || 'Avaliação concluída.',
      proximaDica: data?.proximaDica || ''
    };
  } catch (err) {
    const motivo = err?.cause?.message || err?.message || 'Erro desconhecido';
    return {
      ok: false,
      offline: true,
      mascoteState: 'bugPanic',
      feedback: `Não foi possível avaliar online (${motivo}). Verifica o teu código localmente.`
    };
  }
}

export function limparCacheCursoIa(cursoId) {
  try {
    localStorage.removeItem(`${CACHE_PREFIX}${cursoId}`);
  } catch {
    // Ignora
  }
}
