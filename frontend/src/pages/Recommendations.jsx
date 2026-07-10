import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, LEVELS } from '../api.js';
import { useToast } from '../components/Toast.jsx';

export default function Recommendations() {
  const navigate = useNavigate();
  const toast = useToast();
  const [all, setAll] = useState([]);
  const [openLevel, setOpenLevel] = useState(LEVELS[0].key);
  const [addingFor, setAddingFor] = useState(null);
  const [title, setTitle] = useState('');
  const [detail, setDetail] = useState('');

  const [loadError, setLoadError] = useState(false);
  const load = () => { setLoadError(false); api.getRecommendations().then(setAll).catch(() => setLoadError(true)); };
  useEffect(load, []);

  const add = async (level) => {
    if (!title.trim()) return;
    await api.createRecommendation({ level_group: level, title: title.trim(), detail: detail.trim() || null });
    toast('Recomendación agregada');
    setTitle('');
    setDetail('');
    setAddingFor(null);
    load();
  };

  const remove = async (id) => {
    await api.deleteRecommendation(id);
    toast('Recomendación eliminada');
    load();
  };

  return (
    <div className="screen fade-in">
      <div className="row" style={{ marginBottom: 10 }}>
        <button className="icon-btn" onClick={() => navigate(-1)}>←</button>
        <h1 className="display" style={{ fontSize: 20 }}>Recomendaciones por nivel</h1>
      </div>
      <p className="muted" style={{ marginBottom: 16 }}>
        Estas son las que verás al registrar un momento en cada nivel. Puedes personalizarlas.
      </p>

      {loadError && (
        <div className="card" style={{ textAlign: 'center', marginBottom: 14 }}>
          <p className="muted">No pudimos cargar las recomendaciones.</p>
          <button className="btn btn-secondary btn-sm" style={{ marginTop: 8 }} onClick={load}>Reintentar</button>
        </div>
      )}

      {LEVELS.map((level) => {
        const items = all.filter((r) => r.level_group === level.key);
        const isOpen = openLevel === level.key;
        return (
          <div className="card" key={level.key}>
            <div className="row-between" style={{ cursor: 'pointer' }} onClick={() => setOpenLevel(isOpen ? null : level.key)}>
              <div className="row">
                <div style={{ width: 10, height: 10, borderRadius: '50%', background: level.color }} />
                <p style={{ fontWeight: 600 }}>{level.label}</p>
              </div>
              <span className="faint">{items.length} {isOpen ? '▲' : '▼'}</span>
            </div>

            {isOpen && (
              <div style={{ marginTop: 12 }}>
                {items.map((r) => (
                  <div key={r.id} className="row-between" style={{ padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                    <div>
                      <p style={{ fontSize: 14 }}>{r.title}</p>
                      {r.detail && <p className="faint">{r.detail}</p>}
                    </div>
                    <button className="btn btn-ghost btn-sm" onClick={() => remove(r.id)}>Eliminar</button>
                  </div>
                ))}

                {addingFor === level.key ? (
                  <div className="stack" style={{ marginTop: 10 }}>
                    <input className="input" placeholder="Título" value={title} onChange={(e) => setTitle(e.target.value)} autoFocus />
                    <input className="input" placeholder="Detalle (opcional)" value={detail} onChange={(e) => setDetail(e.target.value)} />
                    <button className="btn btn-primary btn-sm" onClick={() => add(level.key)}>Guardar</button>
                  </div>
                ) : (
                  <button className="btn btn-ghost btn-sm" style={{ marginTop: 8 }} onClick={() => setAddingFor(level.key)}>
                    + Agregar recomendación
                  </button>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
