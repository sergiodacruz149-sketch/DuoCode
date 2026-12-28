/** DuoCode Local Database (JSON text in localStorage; no MySQL, no server). */
const DB_KEY = 'duocode_local_database_v1';
const empty = () => ({ app: 'DuoCode', schemaVersion: 1, updatedAt: new Date().toISOString(), users: [], progress: {}, codeFiles: {}, settings: { theme: 'light' }, activity: [] });
function read() { try { const raw = localStorage.getItem(DB_KEY); return raw ? { ...empty(), ...JSON.parse(raw) } : empty(); } catch { return empty(); } }
function write(db) { db.updatedAt = new Date().toISOString(); localStorage.setItem(DB_KEY, JSON.stringify(db)); window.dispatchEvent(new CustomEvent('duocode-db-updated', { detail: db.updatedAt })); return db; }
export const localDatabase = {
  key: DB_KEY,
  getAll: read,
  saveAll: write,
  get(table, key) { const db = read(); return key === undefined ? db[table] : db[table]?.[key]; },
  set(table, key, value) { const db = read(); if (arguments.length === 2) db[table] = key; else db[table] = { ...(db[table] || {}), [key]: value }; return write(db); },
  addActivity(type, details = {}) { const db = read(); db.activity.unshift({ id: crypto?.randomUUID?.() || String(Date.now()), type, details, at: new Date().toISOString() }); db.activity = db.activity.slice(0, 200); write(db); },
  exportText() { return JSON.stringify(read(), null, 2); },
  importText(text) { const parsed = JSON.parse(text); if (parsed.app !== 'DuoCode' || !parsed.schemaVersion) throw new Error('Este ficheiro não é uma cópia válida do DuoCode.'); write({ ...empty(), ...parsed }); return true; },
  clear() { localStorage.removeItem(DB_KEY); }
};
// Migração inicial dos dados usados pela versão anterior.
if (!localStorage.getItem(DB_KEY)) {
  const db = empty();
  try { db.users = JSON.parse(localStorage.getItem('duocode_db') || '[]'); } catch {}
  try { db.progress.lessons = JSON.parse(localStorage.getItem('duocode_aulas') || '[]'); } catch {}
  db.progress.xp = Number(localStorage.getItem('duocode_xp') || 0);
  db.progress.streak = Number(localStorage.getItem('duocode_streak') || 1);
  try { db.codeFiles = JSON.parse(localStorage.getItem('duocode_codigo') || '{}'); } catch {}
  localStorage.setItem(DB_KEY, JSON.stringify(db));
}
