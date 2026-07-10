import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { useToast } from '../components/Toast.jsx';

export default function Tools() {
  const toast = useToast();
  const [tools, setTools] = useState([]);
  const [active, setActive] = useState(null);
  const [seconds, setSeconds] = useState(0);
  const [running, setRunning] = useState(false);
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');

  const load = () => api.getTools().then(setTools);
  useEffect(load, []);

  useEffect(() => {
    if (!running) return;
    if (seconds <= 0) { setRunning(false); return; }
    const t = setTimeout(() => setSeconds((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [running, seconds]);

  const toggleFavorite = async (tool) => {
    await api.updateTool(tool.id, { is_favorite: !tool.is_favorite });
    toast(tool.is_favorite ? 'Quitada de favoritas' : 'Marcada como favorita');
    load();
  };

  const remove = async (id) => {
    await api.deleteTool(id);
    toast('Técnica eliminada');
    load();
    if (active?.id === id) setActive(null);
  };

  const open = (tool) => {
    setActive(tool);
    setSeconds(tool.duration_seconds || 0);
    setRunning(false);
  };

  const addTool = async () => {
    if (!title.trim()) return;
    await api.createTool({ title: title.trim(), description: description.trim() || null });
    toast('Técnica agregada');
    setTitle('');
    setDescription('');
    setAdding(false);
    load();
  };

  if (active) {
    const mins = String(Math.floor(seconds / 60)).padStart(2, '0');
    const secs = String(seconds % 60).padStart(2, '0');
    return (
      <div className="screen fade-in" style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
        <button className="icon-btn" onClick={() => setActive(null)}>←</button>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', textAlign: 'center', gap: 16 }}>
          <h1 className="display" style={{ fontSize: 22 }}>{active.title}</h1>
          {active.description && <p className="muted">{active.description}</p>}
          {active.duration_seconds ? (
            <>
              <p className="mono" style={{ fontSize: 48 }}>{mins}:{secs}</p>
              <button className="btn btn-primary" onClick={() => setRunning((r) => !r)}>
                {running ? 'Pausar' : seconds === active.duration_seconds ? 'Comenzar' : 'Continuar'}
              </button>
            </>
          ) : (
            <p className="faint">Tómate el tiempo que necesites.</p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="screen fade-in">
      <h1 className="display" style={{ fontSize: 22, marginBottom: 16 }}>Herramientas</h1>
      <div className="stack">
        {tools.map((tool) => (
          <div className="card row-between" key={tool.id}>
            <div onClick={() => open(tool)} style={{ cursor: 'pointer', flex: 1 }}>
              <p style={{ fontWeight: 600 }}>{tool.title}</p>
              {tool.description && <p className="muted" style={{ fontSize: 13, marginTop: 2 }}>{tool.description}</p>}
            </div>
            <div className="row">
              <span
                onClick={() => toggleFavorite(tool)}
                style={{ cursor: 'pointer', fontSize: 18, color: tool.is_favorite ? 'var(--medium-high)' : 'var(--border)' }}
              >
                ★
              </span>
              {!tool.is_default && (
                <button className="btn btn-ghost btn-sm" onClick={() => remove(tool.id)}>Quitar</button>
              )}
            </div>
          </div>
        ))}
      </div>

      {adding ? (
        <div className="card stack" style={{ marginTop: 14 }}>
          <input className="input" placeholder="Nombre de la técnica" value={title} onChange={(e) => setTitle(e.target.value)} autoFocus />
          <input className="input" placeholder="Descripción breve (opcional)" value={description} onChange={(e) => setDescription(e.target.value)} />
          <button className="btn btn-primary btn-sm" onClick={addTool}>Guardar</button>
        </div>
      ) : (
        <button className="btn btn-secondary" style={{ marginTop: 14 }} onClick={() => setAdding(true)}>
          + Agregar técnica propia
        </button>
      )}
    </div>
  );
}
