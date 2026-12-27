import 'dotenv/config';
import express from 'express';
import http from 'http';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { WebSocketServer } from 'ws';
import pg from 'pg';
import { GoogleGenAI } from '@google/genai';

const PORT = Number(process.env.PORT || 4000);
const JWT_SECRET = process.env.JWT_SECRET || 'krikbuzz_super_secret_key_2026';
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const ai = GEMINI_API_KEY && !GEMINI_API_KEY.startsWith('YOUR_')
  ? new GoogleGenAI({ apiKey: GEMINI_API_KEY })
  : null;

const { Pool } = pg;
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

/* ==========================================================================
   HELPERS: Auth, Rate Limit, Bucket Scoring, WebSocket Hub
   ========================================================================== */
const clientsByMatch = new Map(); // matchId -> Set<ws>
const chatRateMap = new Map();    // userId -> number[] (timestamps)

function broadcast(matchId, payload) {
  const set = clientsByMatch.get(matchId);
  if (!set) return;
  const msg = JSON.stringify(payload);
  for (const ws of set) {
    if (ws.readyState === 1) ws.send(msg);
  }
}

function authMiddleware(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Missing Bearer token' });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    return next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

function adminOnly(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }
  return next();
}

function getBucket(runs) {
  if (runs <= 5) return '0-5';
  if (runs <= 10) return '6-10';
  return '11+';
}

function scorePrediction(predictedBucket, actualBucket) {
  const order = ['0-5', '6-10', '11+'];
  const p = order.indexOf(predictedBucket);
  const a = order.indexOf(actualBucket);
  if (p === -1 || a === -1) return 0;
  if (p === a) return 10;
  if (Math.abs(p - a) === 1) return 3;
  return 0;
}

function formatOvers(legalBalls) {
  const completed = Math.floor(legalBalls / 6);
  const rem = legalBalls % 6;
  return `${completed}.${rem}`;
}

function formatRunRate(runs, legalBalls) {
  if (legalBalls === 0) return '0.00';
  return ((runs / legalBalls) * 6).toFixed(2);
}

/* ==========================================================================
   AI HELPERS (Non-blocking commentary, moderation, grounded Q&A)
   ========================================================================== */
async function generateCommentary(ball) {
  const fallback = ball.isWicket
    ? `WICKET! ${ball.bowler} removes ${ball.batter}!`
    : ball.runs === 6
      ? `SIX! Huge strike by ${ball.batter} off ${ball.bowler}!`
      : ball.runs === 4
        ? `FOUR! ${ball.batter} finds the boundary off ${ball.bowler}.`
        : `${ball.over}.${ball.ballInOver}: ${ball.runs} run(s) by ${ball.batter}.`;

  if (!ai) return fallback;
  try {
    const prompt = `Write ONE short, exciting cricket commentary line strictly from this ball data only. Do not invent any extra stats.\nBall: over ${ball.over}.${ball.ballInOver}, batter ${ball.batter}, bowler ${ball.bowler}, runs ${ball.runs}, extras ${ball.extras}, wicket ${ball.isWicket}, legal ${ball.isLegal}.`;
    const resp = await ai.models.generateContent({ model: 'gemini-2.5-flash', contents: prompt });
    const text = (resp.text || '').trim().split('\n')[0];
    return text || fallback;
  } catch {
    return fallback;
  }
}

async function moderateChat(text) {
  const banned = ['idiot', 'stupid', 'hate', 'kill', 'abuse', 'fuck', 'shit', 'bitch'];
  const lower = text.toLowerCase();
  if (banned.some((w) => lower.includes(w))) return false;
  if (!ai) return true;
  try {
    const prompt = `Reply strictly with SAFE or UNSAFE. Is this cricket fan chat message abusive, hateful, harassing, or profane? Message: "${text}"`;
    const resp = await ai.models.generateContent({ model: 'gemini-2.5-flash', contents: prompt });
    return !(resp.text || '').toUpperCase().includes('UNSAFE');
  } catch {
    return true;
  }
}

/* ==========================================================================
   CREATE TABLES & ENSURE DEMO MATCH EXISTS
   ========================================================================== */
async function ensureDemoMatch() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS "User" (
      "id" TEXT PRIMARY KEY,
      "name" TEXT NOT NULL,
      "email" TEXT UNIQUE NOT NULL,
      "passwordHash" TEXT NOT NULL,
      "role" TEXT NOT NULL DEFAULT 'fan',
      "createdAt" TIMESTAMP NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS "Match" (
      "id" TEXT PRIMARY KEY,
      "teamA" TEXT NOT NULL,
      "teamB" TEXT NOT NULL,
      "status" TEXT NOT NULL DEFAULT 'LIVE',
      "innings" INTEGER NOT NULL DEFAULT 1,
      "runs" INTEGER NOT NULL DEFAULT 0,
      "wickets" INTEGER NOT NULL DEFAULT 0,
      "legalBalls" INTEGER NOT NULL DEFAULT 0,
      "currentOver" INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS "Ball" (
      "id" TEXT PRIMARY KEY,
      "matchId" TEXT NOT NULL REFERENCES "Match"("id") ON DELETE CASCADE,
      "seq" INTEGER NOT NULL,
      "innings" INTEGER NOT NULL,
      "over" INTEGER NOT NULL,
      "ballInOver" INTEGER NOT NULL,
      "runs" INTEGER NOT NULL,
      "extras" INTEGER NOT NULL DEFAULT 0,
      "isWicket" BOOLEAN NOT NULL DEFAULT FALSE,
      "isLegal" BOOLEAN NOT NULL DEFAULT TRUE,
      "batter" TEXT NOT NULL,
      "bowler" TEXT NOT NULL,
      "commentary" TEXT NOT NULL DEFAULT '',
      "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
      UNIQUE ("matchId", "seq")
    );

    CREATE TABLE IF NOT EXISTS "Prediction" (
      "id" TEXT PRIMARY KEY,
      "matchId" TEXT NOT NULL REFERENCES "Match"("id") ON DELETE CASCADE,
      "userId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
      "innings" INTEGER NOT NULL,
      "over" INTEGER NOT NULL,
      "bucket" TEXT NOT NULL,
      "points" INTEGER NOT NULL DEFAULT 0,
      "scored" BOOLEAN NOT NULL DEFAULT FALSE,
      "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
      UNIQUE ("matchId", "userId", "innings", "over")
    );

    CREATE TABLE IF NOT EXISTS "ChatMessage" (
      "id" TEXT PRIMARY KEY,
      "matchId" TEXT NOT NULL REFERENCES "Match"("id") ON DELETE CASCADE,
      "userId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
      "text" TEXT NOT NULL,
      "createdAt" TIMESTAMP NOT NULL DEFAULT NOW()
    );
  `);

  await pool.query(
    `INSERT INTO "Match" ("id", "teamA", "teamB", "status", "innings", "runs", "wickets", "legalBalls", "currentOver")
     VALUES ('demo', 'IND', 'AUS', 'LIVE', 1, 0, 0, 0, 0)
     ON CONFLICT ("id") DO NOTHING`
  );
}

/* ==========================================================================
   BALL SIMULATION CORE (used by both background timer & admin endpoint)
   ========================================================================== */
const BATTERS = ['V. Kohli', 'R. Sharma', 'H. Pandya', 'S. Yadav', 'K. Rahul'];
const BOWLERS = ['M. Starc', 'P. Cummins', 'A. Zampa', 'J. Hazlewood'];

async function scoreCompletedOver(matchId, innings, completedOver) {
  const { rows: overBalls } = await pool.query(
    `SELECT "runs", "extras" FROM "Ball" WHERE "matchId" = $1 AND "innings" = $2 AND "over" = $3`,
    [matchId, innings, completedOver]
  );
  const overRuns = overBalls.reduce((sum, b) => sum + b.runs + b.extras, 0);
  const actualBucket = getBucket(overRuns);

  const { rows: preds } = await pool.query(
    `SELECT "id", "bucket" FROM "Prediction" WHERE "matchId" = $1 AND "innings" = $2 AND "over" = $3 AND "scored" = false`,
    [matchId, innings, completedOver]
  );

  for (const p of preds) {
    const pts = scorePrediction(p.bucket, actualBucket);
    await pool.query(`UPDATE "Prediction" SET "points" = $1, "scored" = true WHERE "id" = $2`, [pts, p.id]);
  }
}

async function simulateNextBall(matchId = 'demo') {
  const { rows: matchRows } = await pool.query(`SELECT * FROM "Match" WHERE "id" = $1`, [matchId]);
  if (!matchRows.length) return null;
  let match = matchRows[0];

  if (match.legalBalls >= 120 || match.wickets >= 10) {
    await pool.query(
      `UPDATE "Match" SET "runs" = 0, "wickets" = 0, "legalBalls" = 0, "currentOver" = 0, "innings" = CASE WHEN "innings" = 1 THEN 2 ELSE 1 END WHERE "id" = $1`,
      [matchId]
    );
    const refreshed = await pool.query(`SELECT * FROM "Match" WHERE "id" = $1`, [matchId]);
    match = refreshed.rows[0];
  }

  const { rows: lastSeqRows } = await pool.query(
    `SELECT COALESCE(MAX("seq"), 0)::int AS "maxSeq" FROM "Ball" WHERE "matchId" = $1`,
    [matchId]
  );
  const nextSeq = lastSeqRows[0].maxSeq + 1;

  const outcomes = [
    { runs: 0, extras: 0, isWicket: false, isLegal: true },
    { runs: 1, extras: 0, isWicket: false, isLegal: true },
    { runs: 2, extras: 0, isWicket: false, isLegal: true },
    { runs: 4, extras: 0, isWicket: false, isLegal: true },
    { runs: 6, extras: 0, isWicket: false, isLegal: true },
    { runs: 0, extras: 0, isWicket: true, isLegal: true },
    { runs: 0, extras: 1, isWicket: false, isLegal: false },
  ];
  const pick = outcomes[Math.floor(Math.random() * outcomes.length)];
  const nextLegalBalls = match.legalBalls + (pick.isLegal ? 1 : 0);
  const overNum = Math.floor(match.legalBalls / 6);
  const ballInOver = (match.legalBalls % 6) + (pick.isLegal ? 1 : 0);
  const nextRuns = match.runs + pick.runs + pick.extras;
  const nextWickets = match.wickets + (pick.isWicket ? 1 : 0);
  const nextCurrentOver = Math.floor(nextLegalBalls / 6);
  const batter = BATTERS[nextWickets % BATTERS.length];
  const bowler = BOWLERS[overNum % BOWLERS.length];

  const id = `ball-${matchId}-${nextSeq}`;
  const { rows: inserted } = await pool.query(
    `INSERT INTO "Ball" ("id", "matchId", "seq", "innings", "over", "ballInOver", "runs", "extras", "isWicket", "isLegal", "batter", "bowler", "commentary")
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,'')
     RETURNING *`,
    [id, matchId, nextSeq, match.innings, overNum, ballInOver, pick.runs, pick.extras, pick.isWicket, pick.isLegal, batter, bowler]
  );

  await pool.query(
    `UPDATE "Match" SET "runs" = $1, "wickets" = $2, "legalBalls" = $3, "currentOver" = $4 WHERE "id" = $5`,
    [nextRuns, nextWickets, nextLegalBalls, nextCurrentOver, matchId]
  );

  const ball = inserted[0];
  const payload = {
    type: 'ball',
    seq: ball.seq,
    matchId,
    innings: ball.innings,
    over: ball.over,
    ballInOver: ball.ballInOver,
    runs: ball.runs,
    extras: ball.extras,
    isWicket: ball.isWicket,
    isLegal: ball.isLegal,
    batter: ball.batter,
    bowler: ball.bowler,
    commentary: ball.commentary,
    score: {
      runs: nextRuns,
      wickets: nextWickets,
      legalBalls: nextLegalBalls,
      overs: formatOvers(nextLegalBalls),
      runRate: formatRunRate(nextRuns, nextLegalBalls),
      currentOver: nextCurrentOver,
    },
  };

  broadcast(matchId, payload);

  if (pick.isLegal && nextLegalBalls > 0 && nextLegalBalls % 6 === 0) {
    scoreCompletedOver(matchId, match.innings, overNum).catch(() => {});
  }

  generateCommentary(ball).then(async (line) => {
    await pool.query(`UPDATE "Ball" SET "commentary" = $1 WHERE "id" = $2`, [line, ball.id]).catch(() => {});
    broadcast(matchId, { type: 'commentary', seq: ball.seq, matchId, commentary: line });
  });

  return payload;
}

/* ==========================================================================
   REST API ENDPOINTS (Hackathon Contract)
   ========================================================================== */
app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));

app.post('/api/auth/signup', async (req, res) => {
  try {
    const { email, password, name, role } = req.body || {};
    if (!email || !password || !name) return res.status(400).json({ error: 'email, password, and name required' });
    const passwordHash = await bcrypt.hash(password, 10);
    const id = `u-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const safeRole = role === 'admin' ? 'admin' : 'fan';
    const { rows } = await pool.query(
      `INSERT INTO "User" ("id", "name", "email", "passwordHash", "role")
       VALUES ($1,$2,$3,$4,$5)
       RETURNING "id", "name", "email", "role"`,
      [id, name, email.toLowerCase(), passwordHash, safeRole]
    );
    const user = rows[0];
    const token = jwt.sign(user, JWT_SECRET, { expiresIn: '7d' });
    return res.status(201).json({ token, user });
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'Email already exists' });
    return res.status(500).json({ error: 'Signup failed' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) return res.status(400).json({ error: 'email and password required' });
    const { rows } = await pool.query(`SELECT * FROM "User" WHERE "email" = $1`, [email.toLowerCase()]);
    if (!rows.length) return res.status(401).json({ error: 'Invalid credentials' });
    const u = rows[0];
    const ok = await bcrypt.compare(password, u.passwordHash);
    if (!ok) return res.status(401).json({ error: 'Invalid credentials' });
    const user = { id: u.id, name: u.name, email: u.email, role: u.role };
    const token = jwt.sign(user, JWT_SECRET, { expiresIn: '7d' });
    return res.json({ token, user });
  } catch {
    return res.status(500).json({ error: 'Login failed' });
  }
});

app.get('/api/matches', async (_req, res) => {
  const { rows } = await pool.query(`SELECT * FROM "Match" ORDER BY "id" ASC`);
  const matches = rows.map((m) => ({
    ...m,
    overs: formatOvers(m.legalBalls),
    runRate: formatRunRate(m.runs, m.legalBalls),
  }));
  return res.json({ matches });
});

app.get('/api/matches/:id/balls', async (req, res) => {
  const since = Number(req.query.since || 0);
  const { rows } = await pool.query(
    `SELECT * FROM "Ball" WHERE "matchId" = $1 AND "seq" > $2 ORDER BY "seq" ASC`,
    [req.params.id, Number.isFinite(since) ? since : 0]
  );
  return res.json({ balls: rows });
});

app.post('/api/matches/:id/predictions', authMiddleware, async (req, res) => {
  const { innings, over, bucket } = req.body || {};
  if (!['0-5', '6-10', '11+'].includes(bucket)) {
    return res.status(400).json({ error: 'bucket must be 0-5, 6-10, or 11+' });
  }
  const { rows: matchRows } = await pool.query(`SELECT * FROM "Match" WHERE "id" = $1`, [req.params.id]);
  if (!matchRows.length) return res.status(404).json({ error: 'Match not found' });
  const match = matchRows[0];

  const targetInnings = Number(innings ?? match.innings);
  const targetOver = Number(over);
  if (!Number.isInteger(targetOver) || targetOver < 0) {
    return res.status(400).json({ error: 'Invalid over' });
  }
  if (targetInnings === match.innings && targetOver <= match.currentOver) {
    return res.status(409).json({ error: 'Prediction locked: over already started' });
  }

  try {
    const id = `pred-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const { rows } = await pool.query(
      `INSERT INTO "Prediction" ("id", "matchId", "userId", "innings", "over", "bucket")
       VALUES ($1,$2,$3,$4,$5,$6)
       RETURNING *`,
      [id, req.params.id, req.user.id, targetInnings, targetOver, bucket]
    );
    return res.status(201).json({ prediction: rows[0] });
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'Already predicted for this over' });
    return res.status(500).json({ error: 'Failed to save prediction' });
  }
});

app.get('/api/matches/:id/leaderboard', async (req, res) => {
  const { rows } = await pool.query(
    `SELECT u."id", u."name", COALESCE(SUM(p."points"), 0)::int AS "points"
     FROM "Prediction" p
     JOIN "User" u ON u."id" = p."userId"
     WHERE p."matchId" = $1
     GROUP BY u."id", u."name"
     ORDER BY "points" DESC, u."name" ASC
     LIMIT 50`,
    [req.params.id]
  );
  return res.json({ leaderboard: rows });
});

app.post('/api/matches/:id/chat', authMiddleware, async (req, res) => {
  const text = String(req.body?.text || '').trim();
  if (!text) return res.status(400).json({ error: 'text is required' });

  const now = Date.now();
  const timestamps = (chatRateMap.get(req.user.id) || []).filter((t) => now - t < 10_000);
  if (timestamps.length >= 5) {
    return res.status(429).json({ error: 'Rate limit exceeded: max 5 messages per 10 seconds' });
  }

  const safe = await moderateChat(text);
  if (!safe) {
    return res.status(422).json({ error: 'Message blocked by AI moderation' });
  }

  timestamps.push(now);
  chatRateMap.set(req.user.id, timestamps);

  const id = `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const { rows } = await pool.query(
    `INSERT INTO "ChatMessage" ("id", "matchId", "userId", "text")
     VALUES ($1,$2,$3,$4)
     RETURNING *`,
    [id, req.params.id, req.user.id, text]
  );
  const msg = { type: 'chat', ...rows[0], userName: req.user.name };
  broadcast(req.params.id, msg);
  return res.status(201).json({ message: msg });
});

app.post('/api/matches/:id/ask', async (req, res) => {
  const question = String(req.body?.question || '').trim();
  if (!question) return res.status(400).json({ error: 'question is required' });

  const { rows: matchRows } = await pool.query(`SELECT * FROM "Match" WHERE "id" = $1`, [req.params.id]);
  if (!matchRows.length) return res.status(404).json({ error: 'Match not found' });
  const m = matchRows[0];

  const { rows: batters } = await pool.query(
    `SELECT "batter", COALESCE(SUM("runs"), 0)::int AS "runs"
     FROM "Ball" WHERE "matchId" = $1
     GROUP BY "batter" ORDER BY "runs" DESC LIMIT 5`,
    [req.params.id]
  );

  const context = {
    match: `${m.teamA} vs ${m.teamB}`,
    innings: m.innings,
    score: `${m.runs}/${m.wickets}`,
    overs: formatOvers(m.legalBalls),
    runRate: formatRunRate(m.runs, m.legalBalls),
    topBatters: batters,
  };

  if (!ai) {
    const q = question.toLowerCase();
    if (q.includes('top') && q.includes('scorer') && batters.length) {
      return res.json({ answer: `${batters[0].batter} is the top scorer with ${batters[0].runs} runs.` });
    }
    if (q.includes('score') || q.includes('run')) {
      return res.json({ answer: `Current score is ${m.runs}/${m.wickets} in ${formatOvers(m.legalBalls)} overs (RR ${formatRunRate(m.runs, m.legalBalls)}).` });
    }
    return res.json({ answer: "I can only answer using stored match stats, and that specific detail isn't in the data yet." });
  }

  try {
    const prompt = `You are a cricket match analyst. Answer STRICTLY from the JSON data below. Never invent any number or fact not present in the data. If the data cannot answer the question, politely refuse and state it is not available in the match data.\nData: ${JSON.stringify(context)}\nQuestion: ${question}`;
    const resp = await ai.models.generateContent({ model: 'gemini-2.5-flash', contents: prompt });
    return res.json({ answer: (resp.text || '').trim() });
  } catch {
    return res.json({ answer: `Current score is ${m.runs}/${m.wickets} in ${formatOvers(m.legalBalls)} overs.` });
  }
});

app.post('/api/matches/:id/simulate', authMiddleware, adminOnly, async (req, res) => {
  const payload = await simulateNextBall(req.params.id);
  if (!payload) return res.status(404).json({ error: 'Match not found' });
  return res.json({ ball: payload });
});

/* ==========================================================================
   WEBSOCKET HUB (/ws?matchId=<id>&since=<seq>)
   ========================================================================== */
wss.on('connection', async (ws, req) => {
  try {
    const url = new URL(req.url, `http://localhost:${PORT}`);
    const matchId = url.searchParams.get('matchId') || 'demo';
    const since = Number(url.searchParams.get('since') || 0);

    if (!clientsByMatch.has(matchId)) clientsByMatch.set(matchId, new Set());
    clientsByMatch.get(matchId).add(ws);

    const { rows: missed } = await pool.query(
      `SELECT * FROM "Ball" WHERE "matchId" = $1 AND "seq" > $2 ORDER BY "seq" ASC`,
      [matchId, Number.isFinite(since) ? since : 0]
    );
    for (const b of missed) {
      if (ws.readyState === 1) {
        ws.send(JSON.stringify({ type: 'ball', seq: b.seq, matchId, innings: b.innings, over: b.over, ballInOver: b.ballInOver, runs: b.runs, extras: b.extras, isWicket: b.isWicket, isLegal: b.isLegal, batter: b.batter, bowler: b.bowler, commentary: b.commentary }));
      }
    }

    ws.on('close', () => {
      const set = clientsByMatch.get(matchId);
      if (set) set.delete(ws);
    });
  } catch {
    ws.close();
  }
});

/* ==========================================================================
   START SERVER & ALWAYS-LIVE DEMO SIMULATOR
   ========================================================================== */
async function start() {
  await ensureDemoMatch();
  server.listen(PORT, () => {
    console.log(`Krikbuzz Live backend running on http://localhost:${PORT}`);
  });
  setInterval(() => {
    simulateNextBall('demo').catch((err) => console.error('Simulator error:', err.message));
  }, 3000);
}

start().catch((err) => {
  console.error('Startup failed:', err);
  process.exit(1);
});