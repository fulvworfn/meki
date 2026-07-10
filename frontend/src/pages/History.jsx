import { useEffect, useState } from 'react';
import { api, levelByKey, LEVELS } from '../api.js';
import { useToast } from '../components/Toast.jsx';

export default function History() {
  const toast = useToast();
  const [logs, setLogs] = useState([]);
  const [levelFilter, setLevelFilter] = useState(null);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [expanded, setExpanded] = useState(null);

  const [loadError, setLoadError] = useState(false);
  const load = () => {
    setLoadError(false);
    const params = {};
    if (levelFilter) params.level_group = levelFilter;
    if (from) params.from = new Date(from).toISOString();
    if (to) params.to = new Date(to + 'T23:59:59').toISOString();
    api.getCravings(params).then(setLogs).catch(() => setLoadError(true));
  };

  useEffect(load, [levelFilter, from, to]);

  const remove = async (id) => {
    await api.deleteCraving(id);
    toast('Registro eliminado');
    load();
  };

  return (
    <div className="screen fade-in">
      <h1 className="display" style={{ fontSize: 22, marginBottom: 14 }}>Tu historial</h1>

      <div className="card">
        <p className="section-title">Filtros</p>
        <div className="row" style={{ flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
          <span className={`chip${!levelFilter ? ' selected' : ''}`} onClick={() => setLevelFilter(null)}>Todos</span>
          {LEVELS.map((l) => (
            <span key={l.key} className={`chip${levelFilter === l.key ? ' selected' : ''}`} onClick={() => setLevelFilter(l.key)}>
              {l.label}
            </span>
          ))}
        </div>
        <div className="row">
          <input className="input" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          <input className="input" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        </div>
      </div>

      {loadError && (
        <div className="card" style={{ textAlign: 'center', marginTop: 14 }}>
          <p className="muted">No pudimos cargar tu historial.</p>
          <button className="btn btn-secondary btn-sm" style={{ marginTop: 8 }} onClick={load}>Reintentar</button>
        </div>
      )}

      {!loadError && logs.length === 0 && (
        <div className="empty-state"><p>No hay registros para este filtro.</p></div>
      )}

      <div className="stack" style={{ marginTop: 14 }}>
        {logs.map((log) => {
          const level = levelByKey(log.level_group);
          const isOpen = expanded === log.id;
          const date = new Date(log.created_at);
          return (
            <div className="card" key={log.id} onClick={() => setExpanded(isOpen ? null : log.id)} style={{ cursor: 'pointer' }}>
              <div className="row-between">
                <div className="row">
                  <span className="badge" style={{ background: `var(--${log.level_group === 'medium_high' ? 'medium-high' : log.level_group}-soft)`, color: level.color }}>
                    {log.intensity}
                  </span>
                  <div>
                    <p style={{ fontWeight: 600, fontSize: 14 }}>{level.label}</p>
                    <p className="faint">{date.toLocaleDateString('es-ES')} · {date.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}</p>
                  </div>
                </div>
              </div>
              {isOpen && (
                <div style={{ marginTop: 10, borderTop: '1px solid var(--border)', paddingTop: 10 }}>
                  {log.note && <p style={{ fontSize: 14, marginBottom: 6 }}>{log.note}</p>}
                  {log.trigger_tags.length > 0 && (
                    <div className="row" style={{ flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
                      {log.trigger_tags.map((t) => <span key={t} className="chip">{t}</span>)}
                    </div>
                  )}
                  <button className="btn btn-ghost btn-sm" onClick={(e) => { e.stopPropagation(); remove(log.id); }}>
                    Eliminar registro
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
