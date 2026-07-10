import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { api, levelByKey } from '../api.js';
import BreathingRing from '../components/BreathingRing.jsx';

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Buenos días. Este es tu espacio hoy.';
  if (h < 19) return 'Buenas tardes. ¿Cómo va tu día?';
  return 'Buenas noches. Un paso a la vez.';
}

const listVariants = {
  animate: { transition: { staggerChildren: 0.06 } },
};
const itemVariants = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
};

export default function Dashboard() {
  const navigate = useNavigate();
  const [latest, setLatest] = useState(undefined);
  const [blocks, setBlocks] = useState([]);
  const [checkins, setCheckins] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    Promise.all([
      api.getLatestCraving().then(setLatest),
      api.getRoutineBlocks().then(setBlocks),
      api.getCheckins(new Date().toISOString().slice(0, 10)).then(setCheckins),
      api.getMonthlySummary().then(setSummary),
    ]).finally(() => setLoading(false));
  };

  useEffect(load, []);

  const isToday = latest && new Date(latest.created_at).toDateString() === new Date().toDateString();
  const level = isToday ? levelByKey(latest.level_group) : { label: 'Sin registros hoy', color: 'var(--neutral)' };
  const intensityValue = isToday ? latest.intensity : null;

  const totalActivities = blocks.reduce((s, b) => s + b.activities.length, 0);
  const completedToday = checkins.filter((c) => c.completed).length;

  return (
    <motion.div className="screen" style={{ position: 'relative' }} variants={listVariants} initial="initial" animate="animate">
      <div className="dash-decor" />

      <div className="page-topbar" style={{ position: 'relative', zIndex: 1 }}>
        <p className="muted">{greeting()}</p>
        <button
          type="button"
          className="icon-btn"
          aria-label="Ir a ajustes"
          onClick={() => navigate('/ajustes')}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1 1.56V21a2 2 0 1 1-4 0v-.09a1.7 1.7 0 0 0-1-1.56 1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.7 1.7 0 0 0 .34-1.87 1.7 1.7 0 0 0-1.56-1H3a2 2 0 1 1 0-4h.09a1.7 1.7 0 0 0 1.56-1 1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.7 1.7 0 0 0 1.87.34H9a1.7 1.7 0 0 0 1-1.56V3a2 2 0 1 1 4 0v.09a1.7 1.7 0 0 0 1 1.56 1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.7 1.7 0 0 0-.34 1.87V9a1.7 1.7 0 0 0 1.56 1H21a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.56 1Z" />
          </svg>
        </button>
      </div>

      <motion.div variants={itemVariants}>
        <BreathingRing intensity={intensityValue} label={level.label} color={level.color} />
      </motion.div>

      <div style={{ height: 8 }} />

      <motion.div variants={itemVariants}>
        <Link to="/registrar" className="btn btn-primary" style={{ textDecoration: 'none' }}>
          Registrar un momento
        </Link>
      </motion.div>

      <motion.div variants={itemVariants} className="card clickable" style={{ marginTop: 22 }}>
        <div className="row-between">
          <div>
            <p className="section-title" style={{ marginBottom: 4 }}>Mi rutina — hoy</p>
            {loading ? (
              <div className="skeleton" style={{ width: 140, height: 16 }} />
            ) : (
              <p style={{ fontSize: 15 }}>
                {totalActivities === 0 ? 'Aún no armaste actividades' : `${completedToday} de ${totalActivities} completadas`}
              </p>
            )}
          </div>
          <Link to="/rutina" className="btn btn-secondary btn-sm" style={{ textDecoration: 'none' }}>Ver rutina</Link>
        </div>
      </motion.div>

      {summary && (
        <motion.div variants={itemVariants} className="card">
          <p className="section-title">Resumen del mes</p>
          <div className="row-between">
            <StatBlock value={summary.total_cravings} label="Momentos" />
            <StatBlock value={summary.average_intensity || '–'} label="Intensidad prom." />
            <StatBlock value={summary.routine_compliance_pct !== null ? `${summary.routine_compliance_pct}%` : '–'} label="Rutina" />
          </div>
          <Link to="/resumen" className="btn btn-ghost btn-sm" style={{ marginTop: 6, textDecoration: 'none' }}>Ver resumen completo →</Link>
        </motion.div>
      )}

      <motion.div variants={itemVariants} className="row" style={{ marginTop: 14, gap: 12 }}>
        <Link to="/herramientas" className="card" style={{ flex: 1, textAlign: 'center', textDecoration: 'none' }}>
          <p style={{ fontWeight: 600, fontSize: 14 }}>Herramientas</p>
          <p className="faint">Técnicas rápidas</p>
        </Link>
        <Link to="/historial" className="card" style={{ flex: 1, textAlign: 'center', textDecoration: 'none' }}>
          <p style={{ fontWeight: 600, fontSize: 14 }}>Historial</p>
          <p className="faint">Registros pasados</p>
        </Link>
      </motion.div>
    </motion.div>
  );
}

function StatBlock({ value, label }) {
  return (
    <div style={{ textAlign: 'center', flex: 1 }}>
      <p className="mono" style={{ fontSize: 22, fontWeight: 500 }}>{value}</p>
      <p className="faint">{label}</p>
    </div>
  );
}
