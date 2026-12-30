import initSqlJs from 'sql.js';

let sqlDbPromise = null;
let pyodidePromise = null;

async function getSqlDb() {
  if (!sqlDbPromise) {
    sqlDbPromise = (async () => {
      const SQL = await initSqlJs({
        locateFile: (f) => `https://sql.js.org/dist/${f}`,
      });
      return new SQL.Database();
    })();
  }
  return sqlDbPromise;
}

async function getPyodide() {
  if (!pyodidePromise) {
    pyodidePromise = (async () => {
      if (typeof window.loadPyodide !== 'function') {
        await new Promise((res, rej) => {
          const s = document.createElement('script');
          s.src = 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/pyodide.js';
          s.onload = res;
          s.onerror = () => rej(new Error('Falha ao carregar Pyodide'));
          document.head.appendChild(s);
        });
      }
      return window.loadPyodide();
    })();
  }
  return pyodidePromise;
}

export async function executarCodigoLivre({ cursoId = '', codigo = '' }) {
  const texto = String(codigo || '');
  const id = String(cursoId || '').toLowerCase();

  if (!texto.trim()) {
    return { ok: false, saida: 'Escreve código antes de executar.' };
  }

  if (id.includes('html') || id.includes('css') || id.includes('web') || /<(!doctype|html|body|div|h1|p|style)/i.test(texto)) {
    return { ok: true, tipo: 'html', html: texto, saida: 'Pré-visualização HTML/CSS pronta.' };
  }

  if (id.includes('sql') || /\b(select|insert|update|delete|create\s+table)\b/i.test(texto)) {
    try {
      const db = await getSqlDb();
      const res = db.exec(texto);
      return { ok: true, tipo: 'sql', saida: res.length ? JSON.stringify(res, null, 2) : 'SQL executado.' };
    } catch (e) {
      return { ok: false, saida: `Erro SQL: ${e?.message || e}` };
    }
  }

  if (id.includes('python') || id.includes('py') || /\bdef\s+\w+\s*\(|\bprint\s*\(/i.test(texto)) {
    try {
      const py = await getPyodide();
      let buf = '';
      py.setStdout({ batched: (m) => { buf += m + '\n'; } });
      py.setStderr({ batched: (m) => { buf += m + '\n'; } });
      const ret = await py.runPythonAsync(texto);
      return { ok: true, tipo: 'python', saida: buf.trim() || (ret !== undefined ? String(ret) : 'Python executado.') };
    } catch (e) {
      return { ok: false, saida: `Erro Python: ${e?.message || e}` };
    }
  }

  if (id.includes('js') || id.includes('javascript') || id.includes('logica') || id.includes('algoritmo')) {
    const logs = [];
    const orig = console.log;
    try {
      console.log = (...a) => logs.push(a.map((x) => (typeof x === 'object' ? JSON.stringify(x) : String(x))).join(' '));
      const ret = new Function(texto)();
      if (ret !== undefined) logs.push(String(ret));
      return { ok: true, tipo: 'js', saida: logs.join('\n') || 'Executado.' };
    } catch (e) {
      return { ok: false, saida: `Erro JS: ${e?.message || e}` };
    } finally {
      console.log = orig;
    }
  }

  return {
    ok: true,
    tipo: 'simulado',
    saida: `Simulação (${id || 'geral'}): ${texto.split('\n').filter(Boolean).length} linha(s).`,
  };
}
