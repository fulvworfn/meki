const { DatabaseSync } = require('node:sqlite');
const path = require('path');
const { randomUUID } = require('crypto');

const DB_PATH = path.join(__dirname, 'meki.sqlite3');
const rawDb = new DatabaseSync(DB_PATH);
rawDb.exec('PRAGMA journal_mode = WAL');
rawDb.exec('PRAGMA foreign_keys = ON');

// Envoltorio con una API compatible a la usada en el resto del archivo/servidor
// (prepare().run/get/all, exec, y un helper "transaction" simple tipo better-sqlite3)
const db = {
  exec: (sql) => rawDb.exec(sql),
  prepare: (sql) => rawDb.prepare(sql),
  transaction: (fn) => (...args) => {
    rawDb.exec('BEGIN');
    try {
      const result = fn(...args);
      rawDb.exec('COMMIT');
      return result;
    } catch (err) {
      rawDb.exec('ROLLBACK');
      throw err;
    }
  },
};

// ---------- ESQUEMA ----------
db.exec(`
CREATE TABLE IF NOT EXISTS craving_logs (
  id TEXT PRIMARY KEY,
  intensity INTEGER NOT NULL,
  level_group TEXT NOT NULL,
  note TEXT,
  trigger_tags TEXT,
  shown_recommendations TEXT,
  used_recommendation_ids TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS recommendations (
  id TEXT PRIMARY KEY,
  level_group TEXT NOT NULL,
  title TEXT NOT NULL,
  detail TEXT,
  is_default INTEGER NOT NULL DEFAULT 0,
  order_index INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS routine_blocks (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  order_index INTEGER NOT NULL DEFAULT 0,
  start_time_hint TEXT
);

CREATE TABLE IF NOT EXISTS routine_activities (
  id TEXT PRIMARY KEY,
  block_id TEXT NOT NULL REFERENCES routine_blocks(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  icon TEXT,
  reminder_enabled INTEGER NOT NULL DEFAULT 0,
  reminder_time TEXT,
  order_index INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS routine_checkins (
  id TEXT PRIMARY KEY,
  activity_id TEXT NOT NULL REFERENCES routine_activities(id) ON DELETE CASCADE,
  date TEXT NOT NULL,
  completed INTEGER NOT NULL DEFAULT 0,
  completed_at TEXT,
  UNIQUE(activity_id, date)
);

CREATE TABLE IF NOT EXISTS tools (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  duration_seconds INTEGER,
  is_favorite INTEGER NOT NULL DEFAULT 0,
  is_default INTEGER NOT NULL DEFAULT 0,
  order_index INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS emergency_contacts (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  phone_number TEXT NOT NULL,
  order_index INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS trigger_tags (
  id TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  is_default INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT
);
`);

function levelGroupFor(intensity) {
  if (intensity <= 2) return 'low';
  if (intensity <= 4) return 'moderate';
  if (intensity <= 6) return 'medium_high';
  if (intensity <= 8) return 'high';
  return 'critical';
}

// ---------- SEED (solo si está vacío) ----------
function seedIfEmpty() {
  const recCount = db.prepare('SELECT COUNT(*) as c FROM recommendations').get().c;
  if (recCount === 0) {
    const now = new Date().toISOString();
    const defaults = {
      low: [
        ['Bebe un vaso de agua despacio y con atención plena.', null],
        ['Cambia de actividad por 5 minutos (levántate, camina por la casa).', null],
        ['Pon música que te guste y escucha una canción completa.', null],
        ['Anota brevemente qué disparó la sensación, sin darle más vueltas.', null],
        ['Estira el cuerpo 1 minuto (cuello, hombros, espalda).', null],
      ],
      moderate: [
        ['Haz respiración 4-7-8 durante 3 ciclos.', 'Inhala 4s, sostén 7s, exhala 8s.'],
        ['Sal a caminar 5-10 minutos, idealmente al aire libre.', null],
        ['Llama o escríbele a alguien solo para charlar de otra cosa.', null],
        ['Grounding 5-4-3-2-1.', '5 cosas que ves, 4 que tocas, 3 que oyes, 2 que hueles, 1 que saboreas.'],
        ['Ordena o limpia un espacio pequeño como distracción con propósito.', null],
      ],
      medium_high: [
        ['Aléjate físicamente del lugar o situación asociada al craving.', null],
        ['Haz ejercicio breve pero intenso (20 sentadillas o 3 min de cardio).', null],
        ['Ducha de agua fría o tibia, enfocándote en la sensación física.', null],
        ['Escribe 3-5 minutos exactamente qué sientes, sin filtrar.', null],
        ['Revisa tus razones personales para sostener el cambio.', null],
        ['Contacta a alguien de tu red de apoyo, aunque sea un mensaje corto.', null],
      ],
      high: [
        ['Llama de inmediato a alguien de confianza.', null],
        ['Cambia completamente de entorno físico.', 'Sal de la habitación, o de la casa si es seguro hacerlo.'],
        ['Respiración prolongada, mínimo 5 minutos.', 'Box breathing: 4-4-4-4.'],
        ['Aplica tu plan de crisis personal si lo tienes preparado.', null],
        ['Evita quedarte a solas con tus pensamientos.', 'Busca compañía, aunque sea virtual.'],
      ],
      critical: [
        ['Llama ahora a tu contacto de emergencia.', null],
        ['Esto va a pasar. No estás solo/a en esto.', null],
        ['Contacta una línea de ayuda o crisis local si la tienes cargada.', null],
        ['Ve a un lugar seguro, con otras personas presentes si es posible.', null],
        ['Evita el acceso fácil a la sustancia o conducta.', 'Pide ayuda a alguien de confianza para resguardarlo.'],
      ],
    };
    const insert = db.prepare(`INSERT INTO recommendations
      (id, level_group, title, detail, is_default, order_index, created_at, updated_at)
      VALUES (?, ?, ?, ?, 1, ?, ?, ?)`);
    const tx = db.transaction(() => {
      for (const [level, items] of Object.entries(defaults)) {
        items.forEach(([title, detail], idx) => {
          insert.run(randomUUID(), level, title, detail, idx, now, now);
        });
      }
    });
    tx();
  }

  const toolCount = db.prepare('SELECT COUNT(*) as c FROM tools').get().c;
  if (toolCount === 0) {
    const insert = db.prepare(`INSERT INTO tools
      (id, title, description, duration_seconds, is_favorite, is_default, order_index)
      VALUES (?, ?, ?, ?, 0, 1, ?)`);
    const defaults = [
      ['Respiración 4-7-8', 'Inhala 4s, sostén 7s, exhala 8s. Repite 4 ciclos.', 60],
      ['Grounding 5-4-3-2-1', 'Identifica 5 cosas que ves, 4 que tocas, 3 que oyes, 2 que hueles, 1 que saboreas.', null],
      ['Caminar 5 minutos', 'Sal, cambia de aire, mueve el cuerpo a paso suave.', 300],
      ['Beber un vaso de agua despacio', 'Presta atención a la temperatura y la sensación de tragar.', null],
      ['Llamar a alguien de confianza', 'No hace falta hablar del craving, solo conectar.', null],
      ['Escribir lo que sientes', 'Dos minutos sin filtro, sin releer.', 120],
      ['Ducha de agua fría o tibia', 'Enfócate en la sensación física del agua.', null],
      ['Estiramiento breve', 'Cuello, hombros y espalda, sin prisa.', 90],
    ];
    const tx = db.transaction(() => {
      defaults.forEach(([title, description, duration], idx) => {
        insert.run(randomUUID(), title, description, duration, idx);
      });
    });
    tx();
  }

  const tagCount = db.prepare('SELECT COUNT(*) as c FROM trigger_tags').get().c;
  if (tagCount === 0) {
    const insert = db.prepare('INSERT INTO trigger_tags (id, label, is_default) VALUES (?, ?, 1)');
    const tx = db.transaction(() => {
      ['Estrés', 'Ansiedad', 'Aburrimiento', 'Situación social', 'Cansancio', 'Soledad'].forEach((label) => {
        insert.run(randomUUID(), label);
      });
    });
    tx();
  }

  const blockCount = db.prepare('SELECT COUNT(*) as c FROM routine_blocks').get().c;
  if (blockCount === 0) {
    const insertBlock = db.prepare('INSERT INTO routine_blocks (id, name, order_index, start_time_hint) VALUES (?, ?, ?, ?)');
    const insertActivity = db.prepare(`INSERT INTO routine_activities
      (id, block_id, name, icon, reminder_enabled, reminder_time, order_index, is_active)
      VALUES (?, ?, ?, ?, 0, NULL, ?, 1)`);
    const blocks = [
      ['Mañana', '08:00', ['Beber un vaso de agua al despertar', 'Escribir una intención breve para el día']],
      ['Mediodía', '13:00', ['Comer sin pantallas']],
      ['Tarde', '18:00', ['Caminar 10 minutos']],
      ['Noche', '21:30', ['Reflexión breve del día', 'Preparar el espacio para dormir']],
    ];
    const tx = db.transaction(() => {
      blocks.forEach(([name, hint, activities], bIdx) => {
        const blockId = randomUUID();
        insertBlock.run(blockId, name, bIdx, hint);
        activities.forEach((act, aIdx) => {
          insertActivity.run(randomUUID(), blockId, act, null, aIdx);
        });
      });
    });
    tx();
  }

  const settingsDefaults = {
    theme: 'system',
    onboarding_completed: 'false',
    pin_hash: '',
    pin_enabled: 'false',
    crisis_line_number: '',
  };
  const upsert = db.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)');
  const tx = db.transaction(() => {
    for (const [k, v] of Object.entries(settingsDefaults)) upsert.run(k, v);
  });
  tx();
}

seedIfEmpty();

module.exports = { db, levelGroupFor, randomUUID };
