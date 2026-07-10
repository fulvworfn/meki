import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { api, LEVELS, levelForIntensity } from '../api.js';
import { useToast } from '../components/Toast.jsx';

const stepVariants = {
  initial: { opacity: 0, x: 24 },
  animate: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: -24 },
};

export default function CravingLog() {
  const navigate = useNavigate();
  const toast = useToast();
  const [step, setStep] = useState(1);
  const [intensity, setIntensity] = useState(null);
  const [note, setNote] = useState('');
  const [selectedTags, setSelectedTags] = useState([]);
  const [availableTags, setAvailableTags] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [usedIds, setUsedIds] = useState([]);
  const [logId, setLogId] = useState(null);
  const [contacts, setContacts] = useState([]);

  useEffect(() => {
    api.getTriggerTags().then(setAvailableTags);
    api.getContacts().then(setContacts);
  }, []);

  const level = intensity ? levelForIntensity(intensity) : null;

  const pickIntensity = (n) => {
    setIntensity(n);
    setTimeout(() => setStep(2), 180);
  };

  const toggleTag = (label) => {
    setSelectedTags((prev) => (prev.includes(label) ? prev.filter((t) => t !== label) : [...prev, label]));
  };

  const goToRecommendations = async () => {
    const recs = await api.getRecommendations(level.key);
    setRecommendations(recs);
    const created = await api.createCraving({
      intensity,
      note: note.trim() || null,
      trigger_tags: selectedTags,
      shown_recommendations: recs.map((r) => r.id),
    });
    setLogId(created.id);
    setStep(3);
  };

  const markUsed = async (recId) => {
    if (!logId) return;
    await api.useRecommendation(logId, recId);
    toast('Guardado, ojalá te ayude');
    setUsedIds((prev) => [...prev, recId]);
  };

  return (
    <div className="screen fade-in" style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', paddingBottom: 40 }}>
      <div className="row-between" style={{ marginBottom: 20 }}>
        <button className="icon-btn" onClick={() => (step === 1 ? navigate('/') : setStep(step - 1))}>
          ←
        </button>
        <p className="faint">Paso {step} de 3</p>
        <div style={{ width: 40 }} />
      </div>

      <AnimatePresence mode="wait">
      {step === 1 && (
        <motion.div key="step1" variants={stepVariants} initial="initial" animate="animate" exit="exit" transition={{ duration: 0.2 }} className="stack" style={{ flex: 1 }}>
          <h1 className="display" style={{ fontSize: 22, textAlign: 'center' }}>¿Qué tan intenso es ahora mismo?</h1>
          <div className="scale-picker" style={{ marginTop: 24 }}>
            {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => {
              const lvl = levelForIntensity(n);
              const selected = intensity === n;
              return (
                <button
                  key={n}
                  className={`scale-cell${selected ? ' selected' : ''}`}
                  style={{ background: selected ? lvl.color : 'var(--surface)', color: selected ? 'white' : lvl.color, borderColor: lvl.color }}
                  onClick={() => pickIntensity(n)}
                >
                  {n}
                </button>
              );
            })}
          </div>
          <div className="row-between" style={{ marginTop: 16 }}>
            {LEVELS.map((l) => (
              <div key={l.key} style={{ textAlign: 'center', flex: 1 }}>
                <div style={{ width: 8, height: 8, borderRadius: '50%', background: l.color, margin: '0 auto 4px' }} />
                <p className="faint" style={{ fontSize: 10 }}>{l.label}</p>
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {step === 2 && (
        <motion.div key="step2" variants={stepVariants} initial="initial" animate="animate" exit="exit" transition={{ duration: 0.2 }} className="stack" style={{ flex: 1 }}>
          <h1 className="display" style={{ fontSize: 22 }}>¿Quieres contar qué está pasando?</h1>
          <p className="muted">Es opcional</p>
          <textarea
            className="input"
            rows={3}
            placeholder="Escribe brevemente si quieres..."
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
          <div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>
            {availableTags.map((t) => (
              <span
                key={t.id}
                className={`chip${selectedTags.includes(t.label) ? ' selected' : ''}`}
                onClick={() => toggleTag(t.label)}
              >
                {t.label}
              </span>
            ))}
          </div>
          <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: 10 }}>
            <button className="btn btn-primary" onClick={goToRecommendations}>Continuar</button>
            <button className="btn btn-ghost" onClick={goToRecommendations}>Omitir</button>
          </div>
        </motion.div>
      )}

      {step === 3 && (
        <motion.div key="step3" variants={stepVariants} initial="initial" animate="animate" exit="exit" transition={{ duration: 0.2 }} className="stack" style={{ flex: 1 }}>
          <h1 className="display" style={{ fontSize: 22 }}>Esto puede ayudarte ahora:</h1>

          {level.key === 'critical' && (
            <div className="card bg-level-critical" style={{ border: 'none' }}>
              <p style={{ fontWeight: 600, color: 'var(--critical)' }}>Esto va a pasar. No tienes que estar solo/a con esto.</p>
              {contacts[0] && (
                <a
                  href={`tel:${contacts[0].phone_number}`}
                  className="btn btn-danger"
                  style={{ marginTop: 10, textDecoration: 'none' }}
                >
                  Llamar a {contacts[0].name}
                </a>
              )}
            </div>
          )}

          <div className="stack">
            {recommendations.map((r) => (
              <div key={r.id} className={`card bg-level-${level.key}`} style={{ border: 'none' }}>
                <p style={{ fontWeight: 600 }}>{r.title}</p>
                {r.detail && <p className="muted" style={{ marginTop: 4 }}>{r.detail}</p>}
                <button
                  className="btn btn-ghost btn-sm"
                  style={{ marginTop: 8, opacity: usedIds.includes(r.id) ? 0.5 : 1 }}
                  onClick={() => markUsed(r.id)}
                  disabled={usedIds.includes(r.id)}
                >
                  {usedIds.includes(r.id) ? 'Marcada como usada ✓' : 'Marcar como usada'}
                </button>
              </div>
            ))}
          </div>

          <button className="btn btn-primary" style={{ marginTop: 'auto' }} onClick={() => navigate('/')}>
            Listo
          </button>
        </motion.div>
      )}
      </AnimatePresence>
    </div>
  );
}
