import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { useToast } from '../components/Toast.jsx';

const today = () => new Date().toISOString().slice(0, 10);

export default function Routine() {
  const toast = useToast();
  const [blocks, setBlocks] = useState([]);
  const [checkins, setCheckins] = useState([]);
  const [editMode, setEditMode] = useState(false);
  const [newActivityFor, setNewActivityFor] = useState(null);
  const [newActivityName, setNewActivityName] = useState('');
  const [newBlockName, setNewBlockName] = useState('');
  const [addingBlock, setAddingBlock] = useState(false);

  const load = () => {
    api.getRoutineBlocks().then(setBlocks);
    api.getCheckins(today()).then(setCheckins);
  };
  useEffect(load, []);

  const isDone = (activityId) => checkins.some((c) => c.activity_id === activityId && c.completed);

  const toggle = async (activityId) => {
    await api.toggleCheckin(activityId, today());
    load();
  };

  const addActivity = async (blockId) => {
    if (!newActivityName.trim()) return;
    await api.createRoutineActivity({ block_id: blockId, name: newActivityName.trim() });
    toast('Actividad agregada');
    setNewActivityName('');
    setNewActivityFor(null);
    load();
  };

  const removeActivity = async (id) => {
    await api.deleteRoutineActivity(id);
    toast('Actividad quitada');
    load();
  };

  const addBlock = async () => {
    if (!newBlockName.trim()) return;
    await api.createRoutineBlock({ name: newBlockName.trim() });
    toast('Bloque agregado');
    setNewBlockName('');
    setAddingBlock(false);
    load();
  };

  const removeBlock = async (id) => {
    await api.deleteRoutineBlock(id);
    toast('Bloque eliminado');
    load();
  };

  const total = blocks.reduce((s, b) => s + b.activities.length, 0);
  const done = checkins.filter((c) => c.completed).length;

  return (
    <div className="screen fade-in">
      <div className="row-between" style={{ marginBottom: 6 }}>
        <h1 className="display" style={{ fontSize: 22 }}>Mi rutina</h1>
        <button className="btn btn-secondary btn-sm" onClick={() => setEditMode((e) => !e)}>
          {editMode ? 'Listo' : 'Editar'}
        </button>
      </div>

      {!editMode && (
        <>
          <p className="muted" style={{ marginBottom: 16 }}>
            {total === 0 ? 'Aún no armaste tu rutina.' : `${done} de ${total} completadas hoy`}
          </p>
          <div className="progress-track" style={{ marginBottom: 20 }}>
            <div className="progress-fill" style={{ width: total ? `${(done / total) * 100}%` : '0%' }} />
          </div>
        </>
      )}

      {blocks.length === 0 && (
        <div className="empty-state">
          <p>Aún no armaste tu rutina. Puedes empezar con una sola actividad.</p>
        </div>
      )}

      {blocks.map((block) => (
        <div className="card" key={block.id}>
          <div className="row-between">
            <p className="section-title" style={{ marginBottom: 8 }}>
              {block.name}{block.start_time_hint ? ` · ${block.start_time_hint}` : ''}
            </p>
            {editMode && (
              <button className="btn btn-ghost btn-sm" onClick={() => removeBlock(block.id)}>Eliminar bloque</button>
            )}
          </div>

          {block.activities.map((act) => (
            <div key={act.id} className={`checkbox-row${isDone(act.id) ? ' done' : ''}`}>
              {!editMode ? (
                <>
                  <div className={`checkbox${isDone(act.id) ? ' checked' : ''}`} onClick={() => toggle(act.id)}>
                    {isDone(act.id) && '✓'}
                  </div>
                  <span className="activity-name">{act.name}</span>
                </>
              ) : (
                <div className="row-between" style={{ width: '100%' }}>
                  <span>{act.name}</span>
                  <button className="btn btn-ghost btn-sm" onClick={() => removeActivity(act.id)}>Quitar</button>
                </div>
              )}
            </div>
          ))}

          {editMode && (
            newActivityFor === block.id ? (
              <div className="row" style={{ marginTop: 10 }}>
                <input
                  className="input"
                  placeholder="Nueva actividad"
                  value={newActivityName}
                  onChange={(e) => setNewActivityName(e.target.value)}
                  autoFocus
                />
                <button className="btn btn-primary btn-sm" onClick={() => addActivity(block.id)}>Agregar</button>
              </div>
            ) : (
              <button className="btn btn-ghost btn-sm" style={{ marginTop: 8 }} onClick={() => setNewActivityFor(block.id)}>
                + Agregar actividad
              </button>
            )
          )}
        </div>
      ))}

      {editMode && (
        addingBlock ? (
          <div className="card row">
            <input className="input" placeholder="Nombre del bloque" value={newBlockName} onChange={(e) => setNewBlockName(e.target.value)} autoFocus />
            <button className="btn btn-primary btn-sm" onClick={addBlock}>Agregar</button>
          </div>
        ) : (
          <button className="btn btn-secondary" onClick={() => setAddingBlock(true)}>+ Agregar bloque de tiempo</button>
        )
      )}
    </div>
  );
}
