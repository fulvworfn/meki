const express = require('express');
const cors = require('cors');
const crypto = require('crypto');
const { db, levelGroupFor, randomUUID } = require('./db');

const app = express();
app.use(cors());
app.use(express.json());

const now = () => new Date().toISOString();
const todayStr = () => new Date().toISOString().slice(0, 10);

function monthRange(monthStr) {
  // monthStr = "YYYY-MM"
  const [y, m] = monthStr.split('-').map(Number);
  const start = new Date(Date.UTC(y, m - 1, 1)).toISOString();
  const end = new Date(Date.UTC(y, m, 1)).toISOString();
  return { start, end };
}

// ------------------- CRAVING LOGS -------------------
app.get('/api/cravings', (req, res) => {
  const { from, to, level_group } = req.query;
  let query = 'SELECT * FROM craving_logs WHERE 1=1';
  const params = [];
  if (from) { query += ' AND created_at >= ?'; params.push(from); }
  if (to) { query += ' AND created_at <= ?'; params.push(to); }
  if (level_group) { query += ' AND level_group = ?'; params.push(level_group); }
  query += ' ORDER BY created_at DESC';
  const rows = db.prepare(query).all(...params);
  res.json(rows.map(deserializeCraving));
});

app.get('/api/cravings/latest', (req, res) => {
  const row = db.prepare('SELECT * FROM craving_logs ORDER BY created_at DESC LIMIT 1').get();
  res.json(row ? deserializeCraving(row) : null);
});

app.post('/api/cravings', (req, res) => {
  const { intensity, note, trigger_tags = [], shown_recommendations = [] } = req.body;
  if (!Number.isInteger(intensity) || intensity < 1 || intensity > 10) {
    return res.status(400).json({ error: 'intensity debe ser un entero entre 1 y 10' });
  }
  const id = randomUUID();
  const level_group = levelGroupFor(intensity);
  db.prepare(`INSERT INTO craving_logs
    (id, intensity, level_group, note, trigger_tags, shown_recommendations, used_recommendation_ids, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)`).run(
    id, intensity, level_group, note || null,
    JSON.stringify(trigger_tags), JSON.stringify(shown_recommendations), JSON.stringify([]), now()
  );
  const row = db.prepare('SELECT * FROM craving_logs WHERE id = ?').get(id);
  res.status(201).json(deserializeCraving(row));
});

app.patch('/api/cravings/:id/use-recommendation', (req, res) => {
  const { recommendation_id } = req.body;
  const row = db.prepare('SELECT * FROM craving_logs WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'no encontrado' });
  const used = JSON.parse(row.used_recommendation_ids || '[]');
  if (!used.includes(recommendation_id)) used.push(recommendation_id);
  db.prepare('UPDATE craving_logs SET used_recommendation_ids = ? WHERE id = ?').run(JSON.stringify(used), row.id);
  res.json(deserializeCraving(db.prepare('SELECT * FROM craving_logs WHERE id = ?').get(row.id)));
});

app.delete('/api/cravings/:id', (req, res) => {
  db.prepare('DELETE FROM craving_logs WHERE id = ?').run(req.params.id);
  res.status(204).end();
});

function deserializeCraving(row) {
  if (!row) return null;
  return {
    ...row,
    trigger_tags: JSON.parse(row.trigger_tags || '[]'),
    shown_recommendations: JSON.parse(row.shown_recommendations || '[]'),
    used_recommendation_ids: JSON.parse(row.used_recommendation_ids || '[]'),
  };
}

// ------------------- RECOMMENDATIONS -------------------
app.get('/api/recommendations', (req, res) => {
  const { level_group } = req.query;
  let query = 'SELECT * FROM recommendations';
  const params = [];
  if (level_group) { query += ' WHERE level_group = ?'; params.push(level_group); }
  query += ' ORDER BY level_group, order_index';
  res.json(db.prepare(query).all(...params));
});

app.post('/api/recommendations', (req, res) => {
  const { level_group, title, detail } = req.body;
  if (!level_group || !title) return res.status(400).json({ error: 'level_group y title son requeridos' });
  const id = randomUUID();
  const maxOrder = db.prepare('SELECT COALESCE(MAX(order_index), -1) as m FROM recommendations WHERE level_group = ?').get(level_group).m;
  db.prepare(`INSERT INTO recommendations (id, level_group, title, detail, is_default, order_index, created_at, updated_at)
    VALUES (?, ?, ?, ?, 0, ?, ?, ?)`).run(id, level_group, title, detail || null, maxOrder + 1, now(), now());
  res.status(201).json(db.prepare('SELECT * FROM recommendations WHERE id = ?').get(id));
});

app.put('/api/recommendations/:id', (req, res) => {
  const { title, detail } = req.body;
  const existing = db.prepare('SELECT * FROM recommendations WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'no encontrada' });
  db.prepare('UPDATE recommendations SET title = ?, detail = ?, updated_at = ? WHERE id = ?')
    .run(title ?? existing.title, detail ?? existing.detail, now(), req.params.id);
  res.json(db.prepare('SELECT * FROM recommendations WHERE id = ?').get(req.params.id));
});

app.delete('/api/recommendations/:id', (req, res) => {
  db.prepare('DELETE FROM recommendations WHERE id = ?').run(req.params.id);
  res.status(204).end();
});

// ------------------- TRIGGER TAGS -------------------
app.get('/api/trigger-tags', (req, res) => {
  res.json(db.prepare('SELECT * FROM trigger_tags ORDER BY label').all());
});
app.post('/api/trigger-tags', (req, res) => {
  const { label } = req.body;
  if (!label) return res.status(400).json({ error: 'label requerido' });
  const id = randomUUID();
  db.prepare('INSERT INTO trigger_tags (id, label, is_default) VALUES (?, ?, 0)').run(id, label);
  res.status(201).json(db.prepare('SELECT * FROM trigger_tags WHERE id = ?').get(id));
});
app.delete('/api/trigger-tags/:id', (req, res) => {
  db.prepare('DELETE FROM trigger_tags WHERE id = ?').run(req.params.id);
  res.status(204).end();
});

// ------------------- ROUTINE: BLOCKS -------------------
app.get('/api/routine/blocks', (req, res) => {
  const blocks = db.prepare('SELECT * FROM routine_blocks ORDER BY order_index').all();
  const activities = db.prepare('SELECT * FROM routine_activities WHERE is_active = 1 ORDER BY order_index').all();
  const result = blocks.map((b) => ({
    ...b,
    activities: activities.filter((a) => a.block_id === b.id),
  }));
  res.json(result);
});

app.post('/api/routine/blocks', (req, res) => {
  const { name, start_time_hint } = req.body;
  if (!name) return res.status(400).json({ error: 'name requerido' });
  const id = randomUUID();
  const maxOrder = db.prepare('SELECT COALESCE(MAX(order_index), -1) as m FROM routine_blocks').get().m;
  db.prepare('INSERT INTO routine_blocks (id, name, order_index, start_time_hint) VALUES (?, ?, ?, ?)')
    .run(id, name, maxOrder + 1, start_time_hint || null);
  res.status(201).json(db.prepare('SELECT * FROM routine_blocks WHERE id = ?').get(id));
});

app.put('/api/routine/blocks/:id', (req, res) => {
  const { name, start_time_hint, order_index } = req.body;
  const existing = db.prepare('SELECT * FROM routine_blocks WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'no encontrado' });
  db.prepare('UPDATE routine_blocks SET name = ?, start_time_hint = ?, order_index = ? WHERE id = ?')
    .run(name ?? existing.name, start_time_hint ?? existing.start_time_hint, order_index ?? existing.order_index, req.params.id);
  res.json(db.prepare('SELECT * FROM routine_blocks WHERE id = ?').get(req.params.id));
});

app.delete('/api/routine/blocks/:id', (req, res) => {
  db.prepare('DELETE FROM routine_blocks WHERE id = ?').run(req.params.id);
  res.status(204).end();
});

// ------------------- ROUTINE: ACTIVITIES -------------------
app.post('/api/routine/activities', (req, res) => {
  const { block_id, name, icon, reminder_enabled, reminder_time } = req.body;
  if (!block_id || !name) return res.status(400).json({ error: 'block_id y name son requeridos' });
  const id = randomUUID();
  const maxOrder = db.prepare('SELECT COALESCE(MAX(order_index), -1) as m FROM routine_activities WHERE block_id = ?').get(block_id).m;
  db.prepare(`INSERT INTO routine_activities
    (id, block_id, name, icon, reminder_enabled, reminder_time, order_index, is_active)
    VALUES (?, ?, ?, ?, ?, ?, ?, 1)`).run(
    id, block_id, name, icon || null, reminder_enabled ? 1 : 0, reminder_time || null, maxOrder + 1
  );
  res.status(201).json(db.prepare('SELECT * FROM routine_activities WHERE id = ?').get(id));
});

app.put('/api/routine/activities/:id', (req, res) => {
  const existing = db.prepare('SELECT * FROM routine_activities WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'no encontrada' });
  const { name, icon, reminder_enabled, reminder_time, order_index } = req.body;
  db.prepare(`UPDATE routine_activities SET name = ?, icon = ?, reminder_enabled = ?, reminder_time = ?, order_index = ? WHERE id = ?`)
    .run(
      name ?? existing.name,
      icon ?? existing.icon,
      reminder_enabled === undefined ? existing.reminder_enabled : (reminder_enabled ? 1 : 0),
      reminder_time ?? existing.reminder_time,
      order_index ?? existing.order_index,
      req.params.id
    );
  res.json(db.prepare('SELECT * FROM routine_activities WHERE id = ?').get(req.params.id));
});

app.delete('/api/routine/activities/:id', (req, res) => {
  // soft-delete para no romper historial
  db.prepare('UPDATE routine_activities SET is_active = 0 WHERE id = ?').run(req.params.id);
  res.status(204).end();
});

// ------------------- ROUTINE: CHECK-INS -------------------
app.get('/api/routine/checkins', (req, res) => {
  const { date } = req.query;
  const d = date || todayStr();
  const rows = db.prepare('SELECT * FROM routine_checkins WHERE date = ?').all(d);
  res.json(rows);
});

app.post('/api/routine/checkins/toggle', (req, res) => {
  const { activity_id, date } = req.body;
  const d = date || todayStr();
  const existing = db.prepare('SELECT * FROM routine_checkins WHERE activity_id = ? AND date = ?').get(activity_id, d);
  if (existing) {
    const newCompleted = existing.completed ? 0 : 1;
    db.prepare('UPDATE routine_checkins SET completed = ?, completed_at = ? WHERE id = ?')
      .run(newCompleted, newCompleted ? now() : null, existing.id);
    res.json(db.prepare('SELECT * FROM routine_checkins WHERE id = ?').get(existing.id));
  } else {
    const id = randomUUID();
    db.prepare('INSERT INTO routine_checkins (id, activity_id, date, completed, completed_at) VALUES (?, ?, ?, 1, ?)')
      .run(id, activity_id, d, now());
    res.status(201).json(db.prepare('SELECT * FROM routine_checkins WHERE id = ?').get(id));
  }
});

// ------------------- TOOLS -------------------
app.get('/api/tools', (req, res) => {
  res.json(db.prepare('SELECT * FROM tools ORDER BY is_favorite DESC, order_index').all());
});

app.post('/api/tools', (req, res) => {
  const { title, description, duration_seconds } = req.body;
  if (!title) return res.status(400).json({ error: 'title requerido' });
  const id = randomUUID();
  const maxOrder = db.prepare('SELECT COALESCE(MAX(order_index), -1) as m FROM tools').get().m;
  db.prepare(`INSERT INTO tools (id, title, description, duration_seconds, is_favorite, is_default, order_index)
    VALUES (?, ?, ?, ?, 0, 0, ?)`).run(id, title, description || null, duration_seconds || null, maxOrder + 1);
  res.status(201).json(db.prepare('SELECT * FROM tools WHERE id = ?').get(id));
});

app.put('/api/tools/:id', (req, res) => {
  const existing = db.prepare('SELECT * FROM tools WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'no encontrada' });
  const { title, description, duration_seconds, is_favorite } = req.body;
  db.prepare('UPDATE tools SET title = ?, description = ?, duration_seconds = ?, is_favorite = ? WHERE id = ?')
    .run(
      title ?? existing.title,
      description ?? existing.description,
      duration_seconds === undefined ? existing.duration_seconds : duration_seconds,
      is_favorite === undefined ? existing.is_favorite : (is_favorite ? 1 : 0),
      req.params.id
    );
  res.json(db.prepare('SELECT * FROM tools WHERE id = ?').get(req.params.id));
});

app.delete('/api/tools/:id', (req, res) => {
  db.prepare('DELETE FROM tools WHERE id = ?').run(req.params.id);
  res.status(204).end();
});

// ------------------- EMERGENCY CONTACTS -------------------
app.get('/api/emergency-contacts', (req, res) => {
  res.json(db.prepare('SELECT * FROM emergency_contacts ORDER BY order_index').all());
});

app.post('/api/emergency-contacts', (req, res) => {
  const { name, phone_number } = req.body;
  if (!name || !phone_number) return res.status(400).json({ error: 'name y phone_number son requeridos' });
  const id = randomUUID();
  const maxOrder = db.prepare('SELECT COALESCE(MAX(order_index), -1) as m FROM emergency_contacts').get().m;
  db.prepare('INSERT INTO emergency_contacts (id, name, phone_number, order_index) VALUES (?, ?, ?, ?)')
    .run(id, name, phone_number, maxOrder + 1);
  res.status(201).json(db.prepare('SELECT * FROM emergency_contacts WHERE id = ?').get(id));
});

app.put('/api/emergency-contacts/:id', (req, res) => {
  const existing = db.prepare('SELECT * FROM emergency_contacts WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'no encontrado' });
  const { name, phone_number } = req.body;
  db.prepare('UPDATE emergency_contacts SET name = ?, phone_number = ? WHERE id = ?')
    .run(name ?? existing.name, phone_number ?? existing.phone_number, req.params.id);
  res.json(db.prepare('SELECT * FROM emergency_contacts WHERE id = ?').get(req.params.id));
});

app.delete('/api/emergency-contacts/:id', (req, res) => {
  db.prepare('DELETE FROM emergency_contacts WHERE id = ?').run(req.params.id);
  res.status(204).end();
});

// ------------------- SETTINGS -------------------
app.get('/api/settings', (req, res) => {
  const rows = db.prepare('SELECT * FROM settings').all();
  const obj = {};
  rows.forEach((r) => { obj[r.key] = r.value; });
  obj.pin_enabled = obj.pin_enabled === 'true';
  obj.onboarding_completed = obj.onboarding_completed === 'true';
  delete obj.pin_hash; // nunca exponer el hash
  res.json(obj);
});

app.put('/api/settings', (req, res) => {
  const upsert = db.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value');
  const tx = db.transaction((entries) => {
    for (const [k, v] of entries) upsert.run(k, String(v));
  });
  tx(Object.entries(req.body));
  res.json({ ok: true });
});

app.post('/api/settings/pin', (req, res) => {
  const { pin } = req.body;
  if (!pin || pin.length < 4) return res.status(400).json({ error: 'PIN debe tener al menos 4 dígitos' });
  const hash = crypto.createHash('sha256').update(pin).digest('hex');
  db.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value').run('pin_hash', hash);
  db.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value').run('pin_enabled', 'true');
  res.json({ ok: true });
});

app.post('/api/settings/pin/verify', (req, res) => {
  const { pin } = req.body;
  const stored = db.prepare("SELECT value FROM settings WHERE key = 'pin_hash'").get();
  if (!stored || !stored.value) return res.json({ valid: false });
  const hash = crypto.createHash('sha256').update(pin || '').digest('hex');
  res.json({ valid: hash === stored.value });
});

app.post('/api/settings/pin/disable', (req, res) => {
  db.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value').run('pin_enabled', 'false');
  res.json({ ok: true });
});

// ------------------- HISTORY -------------------
// (usa /api/cravings con filtros from/to/level_group, y checkins por rango)
app.get('/api/history/checkins', (req, res) => {
  const { from, to } = req.query;
  let query = `SELECT rc.*, ra.name as activity_name, rb.name as block_name
    FROM routine_checkins rc
    JOIN routine_activities ra ON ra.id = rc.activity_id
    JOIN routine_blocks rb ON rb.id = ra.block_id
    WHERE 1=1`;
  const params = [];
  if (from) { query += ' AND rc.date >= ?'; params.push(from); }
  if (to) { query += ' AND rc.date <= ?'; params.push(to); }
  query += ' ORDER BY rc.date DESC';
  res.json(db.prepare(query).all(...params));
});

// ------------------- MONTHLY SUMMARY -------------------
app.get('/api/summary/monthly', (req, res) => {
  const month = req.query.month || todayStr().slice(0, 7); // YYYY-MM
  const { start, end } = monthRange(month);

  const cravings = db.prepare('SELECT * FROM craving_logs WHERE created_at >= ? AND created_at < ?').all(start, end);
  const total = cravings.length;
  const avgIntensity = total ? (cravings.reduce((s, c) => s + c.intensity, 0) / total) : 0;

  const distribution = { low: 0, moderate: 0, medium_high: 0, high: 0, critical: 0 };
  cravings.forEach((c) => { distribution[c.level_group] = (distribution[c.level_group] || 0) + 1; });

  const monthStartDate = start.slice(0, 10);
  const monthEndDate = end.slice(0, 10);
  const checkins = db.prepare('SELECT * FROM routine_checkins WHERE date >= ? AND date < ?').all(monthStartDate, monthEndDate);
  const totalCheckins = checkins.length;
  const completedCheckins = checkins.filter((c) => c.completed).length;
  const routineCompliance = totalCheckins ? Math.round((completedCheckins / totalCheckins) * 100) : null;

  // mes anterior para comparación
  const [y, m] = month.split('-').map(Number);
  const prevDate = new Date(Date.UTC(y, m - 2, 1));
  const prevMonth = `${prevDate.getUTCFullYear()}-${String(prevDate.getUTCMonth() + 1).padStart(2, '0')}`;
  const { start: prevStart, end: prevEnd } = monthRange(prevMonth);
  const prevTotal = db.prepare('SELECT COUNT(*) as c FROM craving_logs WHERE created_at >= ? AND created_at < ?').get(prevStart, prevEnd).c;

  res.json({
    month,
    total_cravings: total,
    average_intensity: Math.round(avgIntensity * 10) / 10,
    distribution,
    routine_compliance_pct: routineCompliance,
    previous_month: { month: prevMonth, total_cravings: prevTotal, diff: total - prevTotal },
  });
});

// ------------------- EXPORT (CSV) -------------------
app.get('/api/export', (req, res) => {
  const month = req.query.month; // opcional YYYY-MM; si no viene, exporta todo
  let cravings;
  if (month) {
    const { start, end } = monthRange(month);
    cravings = db.prepare('SELECT * FROM craving_logs WHERE created_at >= ? AND created_at < ? ORDER BY created_at').all(start, end);
  } else {
    cravings = db.prepare('SELECT * FROM craving_logs ORDER BY created_at').all();
  }
  const header = 'fecha_hora,intensidad,nivel,nota,triggers\n';
  const rows = cravings.map((c) => {
    const tags = JSON.parse(c.trigger_tags || '[]').join('|');
    const note = (c.note || '').replace(/"/g, "'").replace(/\n/g, ' ');
    return `${c.created_at},${c.intensity},${c.level_group},"${note}","${tags}"`;
  });
  const csv = header + rows.join('\n');
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="meki-export-${month || 'completo'}.csv"`);
  res.send(csv);
});

// ------------------- DELETE ALL DATA -------------------
app.post('/api/data/wipe', (req, res) => {
  const tx = db.transaction(() => {
    db.prepare('DELETE FROM craving_logs').run();
    db.prepare('DELETE FROM routine_checkins').run();
  });
  tx();
  res.json({ ok: true });
});

app.get('/api/health', (req, res) => res.json({ ok: true, service: 'meki-backend' }));

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`Meki backend escuchando en http://localhost:${PORT}`);
});
