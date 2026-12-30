import express from 'express'
import cors from 'cors'
import crypto from 'crypto'
import pg from 'pg'
import dotenv from 'dotenv'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: path.join(__dirname, '.env') })

const { Pool } = pg
const app = express()
app.use(cors())
app.use(express.json({ limit: '5mb' }))

const PORT = process.env.PORT || 8787
const AUTH_SECRET = process.env.AUTH_SECRET || 'duocode-dev-secret-altera-em-producao'
const pool = process.env.DATABASE_URL
  ? new Pool({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false } })
  : null

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex')
  const derived = crypto.scryptSync(password, salt, 64).toString('hex')
  return `${salt}:${derived}`
}

function verifyPassword(password, stored) {
  const [salt, key] = String(stored || '').split(':')
  if (!salt || !key) return false
  const derived = crypto.scryptSync(password, salt, 64)
  const keyBuf = Buffer.from(key, 'hex')
  return derived.length === keyBuf.length && crypto.timingSafeEqual(derived, keyBuf)
}

function validarSenhaForte(senha) {
  const s = String(senha || '')
  return (
    s.length >= 8 &&
    /[A-Z]/.test(s) &&
    /[a-z]/.test(s) &&
    /[0-9]/.test(s) &&
    /[^A-Za-z0-9]/.test(s)
  )
}

function signToken(payload) {
  const data = Buffer.from(JSON.stringify(payload)).toString('base64url')
  const sig = crypto.createHmac('sha256', AUTH_SECRET).update(data).digest('base64url')
  return `${data}.${sig}`
}

function verifyToken(token) {
  if (!token) return null
  const [data, sig] = String(token).split('.')
  if (!data || !sig) return null
  const expected = crypto.createHmac('sha256', AUTH_SECRET).update(data).digest('base64url')
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null
  return JSON.parse(Buffer.from(data, 'base64url').toString('utf8'))
}

async function authMiddleware(req, res, next) {
  const header = req.headers.authorization || ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : ''
  const payload = verifyToken(token)
  if (!payload?.userId) return res.status(401).json({ error: 'Sessão inválida ou expirada.' })
  req.user = payload
  next()
}

function normalizarHistorico(historico = []) {
  if (!Array.isArray(historico)) return []
  return historico
    .slice(-6)
    .filter((m) => m && (m.autor === 'user' || m.autor === 'tutor') && m.texto)
    .map((m) => ({
      role: m.autor === 'user' ? 'user' : 'model',
      parts: [{ text: String(m.texto).slice(0, 1200) }]
    }))
}

function parseJsonSeguro(rawText) {
  if (!rawText) return null
  const limpo = String(rawText)
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim()
  try {
    return JSON.parse(limpo)
  } catch {
    const match = limpo.match(/\{[\s\S]*\}/)
    if (!match) return null
    try {
      return JSON.parse(match[0])
    } catch {
      return null
    }
  }
}

async function chamarGemini({ systemInstruction, contents, temperature = 0.55, jsonMode = true }) {
  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) return null

  const configurado = String(process.env.GEMINI_MODEL || '')
    .replace(/^models\//, '')
    .trim()

  const candidatos = [
    configurado,
    'gemini-3.5-flash-lite',
    'gemini-2.5-flash',
    'gemini-2.0-flash'
  ].filter((m, idx, arr) => m && arr.indexOf(m) === idx)

  let ultimoErro = null

  for (const model of candidatos) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemInstruction }] },
        contents,
        generationConfig: {
          temperature,
          ...(jsonMode ? { responseMimeType: 'application/json' } : {})
        }
      })
    })

    if (res.ok) {
      const data = await res.json().catch(() => null)
      return data?.candidates?.[0]?.content?.parts?.[0]?.text || null
    }

    const txt = await res.text().catch(() => '')
    ultimoErro = new Error(`${model} -> HTTP ${res.status}: ${txt}`)
    if (res.status !== 404) {
      throw ultimoErro
    }
  }

  throw ultimoErro || new Error('Nenhum modelo Gemini disponível')
}

async function initDb() {
  if (!pool) {
    console.warn('[DB] DATABASE_URL não definida — rotas /api/* em modo offline.')
    return
  }
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id BIGSERIAL PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      avatar_url TEXT,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
    ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar_url TEXT;

    CREATE TABLE IF NOT EXISTS game_progress (
      user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      curso_id TEXT NOT NULL,
      xp_total INTEGER DEFAULT 0,
      coracoes INTEGER DEFAULT 5,
      ofensiva_dias INTEGER DEFAULT 1,
      ultimo_dia_ativo TEXT,
      modo_treino_sem_vidas BOOLEAN DEFAULT FALSE,
      som_ativo BOOLEAN DEFAULT TRUE,
      concluidas_ids JSONB DEFAULT '[]'::jsonb,
      perfeitas_ids JSONB DEFAULT '[]'::jsonb,
      fila_erros JSONB DEFAULT '[]'::jsonb,
      updated_at TIMESTAMPTZ DEFAULT NOW(),
      PRIMARY KEY (user_id, curso_id)
    );

    CREATE TABLE IF NOT EXISTS ai_course_packs (
      curso_id TEXT PRIMARY KEY,
      payload JSONB NOT NULL,
      updated_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS community_groups (
      id BIGSERIAL PRIMARY KEY,
      nome TEXT NOT NULL,
      descricao TEXT DEFAULT '',
      criado_por BIGINT REFERENCES users(id) ON DELETE SET NULL,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS community_members (
      group_id BIGINT NOT NULL REFERENCES community_groups(id) ON DELETE CASCADE,
      user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      joined_at TIMESTAMPTZ DEFAULT NOW(),
      PRIMARY KEY (group_id, user_id)
    );

    CREATE TABLE IF NOT EXISTS community_messages (
      id BIGSERIAL PRIMARY KEY,
      group_id BIGINT NOT NULL REFERENCES community_groups(id) ON DELETE CASCADE,
      user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      tipo TEXT DEFAULT 'texto',
      conteudo TEXT DEFAULT '',
      project_meta JSONB,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
  `)

  const countGroups = await pool.query('SELECT COUNT(*)::int AS total FROM community_groups')
  if (countGroups.rows[0].total === 0) {
    await pool.query(
      `INSERT INTO community_groups (nome, descricao) VALUES ($1, $2)`,
      ['Comunidade Geral DuoCode', 'Espaço para tirar dúvidas, conversar e partilhar projetos.']
    )
  }

  console.log('[DB] Tabelas PostgreSQL prontas (incluindo Comunidades).')
}

// ---------- AUTH ----------
app.post('/api/auth/register', async (req, res) => {
  if (!pool) return res.status(503).json({ error: 'Base de dados online não configurada.' })
  const username = String(req.body?.nome || req.body?.username || '').trim()
  const senha = String(req.body?.senha || req.body?.password || '')
  const avatarUrl = String(req.body?.avatarUrl || '').trim() || null

  if (!username || !senha) {
    return res.status(400).json({ error: 'Nome e palavra-passe obrigatórios.' })
  }
  if (!validarSenhaForte(senha)) {
    return res.status(400).json({
      error: 'A senha precisa de no mínimo 8 caracteres, 1 maiúscula, 1 minúscula, 1 número e 1 símbolo.'
    })
  }
  if (avatarUrl && avatarUrl.length > 2_000_000) {
    return res.status(400).json({ error: 'A foto de perfil é demasiado grande.' })
  }

  try {
    const existing = await pool.query('SELECT id FROM users WHERE LOWER(username) = LOWER($1)', [username])
    if (existing.rows.length > 0) {
      return res.status(409).json({ error: 'Esse nome já está em uso.' })
    }
    const passwordHash = hashPassword(senha)
    const created = await pool.query(
      'INSERT INTO users (username, password_hash, avatar_url) VALUES ($1, $2, $3) RETURNING id, username, avatar_url',
      [username, passwordHash, avatarUrl]
    )
    const user = created.rows[0]
    const token = signToken({ userId: user.id, username: user.username })
    return res.status(201).json({
      token,
      user: { id: user.id, nome: user.username, avatarUrl: user.avatar_url }
    })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

app.post('/api/auth/login', async (req, res) => {
  if (!pool) return res.status(503).json({ error: 'Base de dados online não configurada.' })
  const username = String(req.body?.nome || req.body?.username || '').trim()
  const senha = String(req.body?.senha || req.body?.password || '')
  if (!username || !senha) return res.status(400).json({ error: 'Nome e palavra-passe obrigatórios.' })

  try {
    const result = await pool.query(
      'SELECT id, username, password_hash, avatar_url FROM users WHERE LOWER(username) = LOWER($1)',
      [username]
    )
    const row = result.rows[0]
    if (!row || !verifyPassword(senha, row.password_hash)) {
      return res.status(401).json({ error: 'Credenciais inválidas.' })
    }
    const token = signToken({ userId: row.id, username: row.username })
    return res.json({
      token,
      user: { id: row.id, nome: row.username, avatarUrl: row.avatar_url }
    })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

// ---------- PROGRESS ----------
app.get('/api/progress/:cursoId', authMiddleware, async (req, res) => {
  if (!pool) return res.status(503).json({ error: 'Base de dados online não configurada.' })
  const result = await pool.query(
    'SELECT * FROM game_progress WHERE user_id = $1 AND curso_id = $2',
    [req.user.userId, req.params.cursoId]
  )
  return res.json({ progress: result.rows[0] || null })
})

app.post('/api/progress/sync', authMiddleware, async (req, res) => {
  if (!pool) return res.status(503).json({ error: 'Base de dados online não configurada.' })
  const { cursoId, estado = {}, filaErros = [] } = req.body || {}
  if (!cursoId) return res.status(400).json({ error: 'cursoId obrigatório.' })

  await pool.query(
    `
    INSERT INTO game_progress (
      user_id, curso_id, xp_total, coracoes, ofensiva_dias, ultimo_dia_ativo,
      modo_treino_sem_vidas, som_ativo, concluidas_ids, perfeitas_ids, fila_erros, updated_at
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb, $10::jsonb, $11::jsonb, NOW())
    ON CONFLICT (user_id, curso_id) DO UPDATE SET
      xp_total = GREATEST(game_progress.xp_total, EXCLUDED.xp_total),
      coracoes = EXCLUDED.coracoes,
      ofensiva_dias = GREATEST(game_progress.ofensiva_dias, EXCLUDED.ofensiva_dias),
      ultimo_dia_ativo = EXCLUDED.ultimo_dia_ativo,
      modo_treino_sem_vidas = EXCLUDED.modo_treino_sem_vidas,
      som_ativo = EXCLUDED.som_ativo,
      concluidas_ids = EXCLUDED.concluidas_ids,
      perfeitas_ids = EXCLUDED.perfeitas_ids,
      fila_erros = EXCLUDED.fila_erros,
      updated_at = NOW()
    `,
    [
      req.user.userId,
      cursoId,
      Number(estado.xpTotal || 0),
      Number(estado.coracoes ?? 5),
      Number(estado.ofensivaDias ?? 1),
      String(estado.ultimoDiaAtivo || new Date().toISOString().slice(0, 10)),
      Boolean(estado.modoTreinoSemVidas),
      estado.somAtivo !== false,
      JSON.stringify(estado.concluidasIds || []),
      JSON.stringify(estado.perfeitasIds || []),
      JSON.stringify(filaErros || [])
    ]
  )
  return res.json({ ok: true })
})

// ---------- AI TUTOR & PACKS ----------
app.post('/api/ai/grade', async (req, res) => {
  const {
    cursoId = 'pseudocodigo',
    cursoNome = 'Pseudocódigo',
    aulaTitulo = '',
    codigo = '',
    enunciado = '',
    perguntaTutor = '',
    historico = [],
    idioma = 'pt-PT',
    xp = 0
  } = req.body || {}

  const systemInstruction = [
    'És a Coruja Mentor, o tutor inteligente do DuoCode.',
    'Responde sempre no idioma pedido pelo utilizador, de forma clara, direta e útil.',
    'Responde a qualquer pergunta: sobre o DuoCode (cursos, trilho, editor, comunidades, conquistas, áudio, 10 línguas, autoria de Sérgio Da Cruz / DC) e a dúvidas gerais de programação, lógica ou explicações.',
    'Quando houver código, aponta o bug real, explica o porquê e dá o próximo passo.',
    'Responde APENAS com JSON válido: {"aprovado":boolean,"pontuacao":number,"mascoteState":"excited|enthusiastic|determined|curious|angryThinking|bugPanic","feedback":"string","proximaDica":"string"}.'
  ].join(' ')

  const contextoAtual = [
    `Idioma: ${idioma}`,
    `Curso: ${cursoNome} (${cursoId})`,
    `Fase atual: ${aulaTitulo || enunciado || 'Geral'}`,
    `XP do aluno: ${xp}`,
    codigo ? `Código atual:\n${String(codigo).slice(0, 2500)}` : 'Código atual: (vazio)',
    `Mensagem do utilizador: ${perguntaTutor || enunciado || 'Ajuda-me nesta fase.'}`
  ].join('\n\n')

  try {
    const rawText = await chamarGemini({
      systemInstruction,
      contents: [
        ...normalizarHistorico(historico),
        { role: 'user', parts: [{ text: contextoAtual }] }
      ],
      temperature: 0.55,
      jsonMode: true
    })

    if (!rawText) {
      return res.json({
        ok: true,
        fallback: false,
        aprovado: false,
        pontuacao: null,
        mascoteState: 'curious',
        feedback:
          'O DuoCode foi criado por Sérgio Da Cruz (DC) e reúne trilhos interativos, editor, comunidades e tutor IA. Configura GEMINI_API_KEY no Render para respostas abertas de LLM em tempo real.',
        proximaDica: 'Adiciona GEMINI_API_KEY nas variáveis de ambiente do Render e faz Manual Deploy.'
      })
    }

    const parsed = parseJsonSeguro(rawText) || { feedback: rawText }

    return res.json({
      ok: true,
      aprovado: Boolean(parsed?.aprovado ?? true),
      pontuacao: Number(parsed?.pontuacao ?? 92),
      mascoteState: parsed?.mascoteState || 'excited',
      feedback: String(parsed?.feedback || rawText || 'Sem resposta.'),
      proximaDica: String(parsed?.proximaDica || '')
    })
  } catch (err) {
    console.error('[AI GRADE ERROR]', err?.message || err)
    return res.status(200).json({
      ok: false,
      erroIa: true,
      fallback: false,
      aprovado: false,
      pontuacao: null,
      mascoteState: 'curious',
      feedback:
        'O DuoCode foi criado por Sérgio Da Cruz (DC). O provedor Gemini devolveu um erro temporário no servidor, mas o tutor continua ativo em modo de contingência.',
      proximaDica: 'Confirma GEMINI_API_KEY e GEMINI_MODEL nos logs do Render.'
    })
  }
})

app.get('/api/ai/pack/:cursoId', async (req, res) => {
  if (!pool) return res.status(404).json({ pack: null })
  const result = await pool.query('SELECT payload FROM ai_course_packs WHERE curso_id = $1', [req.params.cursoId])
  return res.json({ pack: result.rows[0]?.payload || null })
})

app.post('/api/ai/pack', async (req, res) => {
  const { cursoId, cursoNome, nivel = 'Iniciante', quantidade = 4, idioma = 'pt-PT', payload } = req.body || {}
  if (!cursoId) return res.status(400).json({ error: 'cursoId obrigatório.' })

  if (payload && pool) {
    await pool.query(
      `
      INSERT INTO ai_course_packs (curso_id, payload, updated_at)
      VALUES ($1, $2::jsonb, NOW())
      ON CONFLICT (curso_id) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW()
      `,
      [cursoId, JSON.stringify(payload)]
    )
    return res.json({ ok: true })
  }

  const licoesFallback = Array.from({ length: Number(quantidade) || 4 }, (_, i) => ({
    id: `${cursoId}-ia-${Date.now()}-${i + 1}`,
    titulo: `Desafio IA #${i + 1} (${cursoNome || cursoId})`,
    tipo: 'Prática guiada',
    xp: 25 + i * 5,
    origem: 'ia',
    desafio: `Resolve um exercício prático de ${cursoNome || cursoId} (${nivel}).`,
    dicaTutor: 'Divide em entrada, lógica e saída.'
  }))

  try {
    const raw = await chamarGemini({
      systemInstruction:
        'Gera aulas curtas de programação em JSON válido: {"licoes":[{"titulo":"string","tipo":"string","xp":number,"desafio":"string","dicaTutor":"string"}]}. Responde no idioma pedido.',
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: `Curso: ${cursoNome || cursoId}, Nível: ${nivel}, Quantidade: ${quantidade}, Idioma: ${idioma}`
            }
          ]
        }
      ],
      temperature: 0.6,
      jsonMode: true
    })

    const parsed = parseJsonSeguro(raw)
    const licoes = Array.isArray(parsed?.licoes) && parsed.licoes.length > 0 ? parsed.licoes : licoesFallback
    return res.json({ cursoId, idioma, licoes })
  } catch (err) {
    console.error('[AI PACK ERROR]', err?.message || err)
    return res.json({ cursoId, idioma, licoes: licoesFallback })
  }
})

// ---------- COMUNIDADES & GRUPOS ----------
app.get('/api/groups', authMiddleware, async (req, res) => {
  if (!pool) return res.status(503).json({ error: 'Base de dados online não configurada.' })
  const result = await pool.query(
    `
    SELECT
      g.id, g.nome, g.descricao, g.created_at,
      COUNT(DISTINCT m.user_id)::int AS membros_count,
      BOOL_OR(m.user_id = $1) AS sou_membro
    FROM community_groups g
    LEFT JOIN community_members m ON m.group_id = g.id
    GROUP BY g.id
    ORDER BY g.created_at DESC
    `,
    [req.user.userId]
  )
  return res.json({ groups: result.rows })
})

app.post('/api/groups', authMiddleware, async (req, res) => {
  if (!pool) return res.status(503).json({ error: 'Base de dados online não configurada.' })
  const nome = String(req.body?.nome || '').trim()
  const descricao = String(req.body?.descricao || '').trim()
  if (!nome) return res.status(400).json({ error: 'Dá um nome ao grupo.' })

  const created = await pool.query(
    'INSERT INTO community_groups (nome, descricao, criado_por) VALUES ($1, $2, $3) RETURNING *',
    [nome, descricao, req.user.userId]
  )
  const group = created.rows[0]
  await pool.query(
    'INSERT INTO community_members (group_id, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
    [group.id, req.user.userId]
  )
  return res.status(201).json({ group })
})

app.post('/api/groups/:groupId/join', authMiddleware, async (req, res) => {
  if (!pool) return res.status(503).json({ error: 'Base de dados online não configurada.' })
  await pool.query(
    'INSERT INTO community_members (group_id, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
    [req.params.groupId, req.user.userId]
  )
  return res.json({ ok: true })
})

app.get('/api/groups/:groupId/messages', authMiddleware, async (req, res) => {
  if (!pool) return res.status(503).json({ error: 'Base de dados online não configurada.' })
  const result = await pool.query(
    `
    SELECT
      m.id, m.group_id, m.user_id, m.tipo, m.conteudo, m.project_meta, m.created_at,
      u.username AS autor_nome, u.avatar_url AS autor_avatar
    FROM community_messages m
    JOIN users u ON u.id = m.user_id
    WHERE m.group_id = $1
    ORDER BY m.created_at ASC
    LIMIT 100
    `,
    [req.params.groupId]
  )
  return res.json({ messages: result.rows })
})

app.post('/api/groups/:groupId/messages', authMiddleware, async (req, res) => {
  if (!pool) return res.status(503).json({ error: 'Base de dados online não configurada.' })
  const tipo = req.body?.tipo === 'projeto' ? 'projeto' : 'texto'
  const conteudo = String(req.body?.conteudo || '').trim()
  const projectMeta = tipo === 'projeto' ? req.body?.projectMeta || null : null

  if (!conteudo && !projectMeta) {
    return res.status(400).json({ error: 'Escreve uma mensagem ou preenche o projeto.' })
  }

  await pool.query(
    'INSERT INTO community_members (group_id, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
    [req.params.groupId, req.user.userId]
  )

  const inserted = await pool.query(
    `
    INSERT INTO community_messages (group_id, user_id, tipo, conteudo, project_meta)
    VALUES ($1, $2, $3, $4, $5::jsonb)
    RETURNING id, group_id, user_id, tipo, conteudo, project_meta, created_at
    `,
    [req.params.groupId, req.user.userId, tipo, conteudo, projectMeta ? JSON.stringify(projectMeta) : null]
  )

  const userRes = await pool.query('SELECT username, avatar_url FROM users WHERE id = $1', [req.user.userId])
  const u = userRes.rows[0] || {}
  return res.status(201).json({
    message: {
      ...inserted.rows[0],
      autor_nome: u.username,
      autor_avatar: u.avatar_url
    }
  })
})

initDb()
  .then(() => {
    app.listen(PORT, () => console.log(`[DuoCode API] a correr em http://localhost:${PORT}`))
  })
  .catch((err) => {
    console.error('[DB] Falha ao iniciar:', err.message)
    app.listen(PORT, () => console.log(`[DuoCode API] sem BD em http://localhost:${PORT}`))
  })