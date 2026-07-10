import { useState } from 'react';
import { api } from '../api.js';

const STEPS = ['welcome', 'privacy', 'routine', 'contact'];

export default function Onboarding({ onDone }) {
  const [step, setStep] = useState(0);
  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [saving, setSaving] = useState(false);

  const next = () => setStep((s) => Math.min(s + 1, STEPS.length - 1));

  const finish = async () => {
    setSaving(true);
    if (contactName && contactPhone) {
      await api.createContact({ name: contactName, phone_number: contactPhone });
    }
    await api.updateSettings({ onboarding_completed: 'true' });
    setSaving(false);
    onDone();
  };

  const current = STEPS[step];

  return (
    <div className="app-root">
      <div className="app-shell">
      <div className="screen fade-in" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', minHeight: '92vh', paddingBottom: 24 }}>
        {current === 'welcome' && (
          <div className="stack" style={{ textAlign: 'center', gap: 20 }}>
            <div style={{ fontSize: 44 }}>◐</div>
            <h1 className="display" style={{ fontSize: 28 }}>Meki</h1>
            <p className="muted" style={{ fontSize: 16, lineHeight: 1.5 }}>
              Un espacio simple para los momentos difíciles.<br />Sin cuentas. Sin juicios.
            </p>
            <button className="btn btn-primary" onClick={next} style={{ marginTop: 16 }}>Comenzar</button>
          </div>
        )}

        {current === 'privacy' && (
          <div className="stack" style={{ gap: 20 }}>
            <h1 className="display" style={{ fontSize: 24 }}>Tu privacidad primero</h1>
            <p className="muted" style={{ fontSize: 15, lineHeight: 1.6 }}>
              Todo lo que registres queda guardado en este dispositivo. Nada se sube a internet
              a menos que tú decidas exportarlo y compartirlo.
            </p>
            <button className="btn btn-primary" onClick={next}>Entendido</button>
          </div>
        )}

        {current === 'routine' && (
          <div className="stack" style={{ gap: 20 }}>
            <h1 className="display" style={{ fontSize: 24 }}>Tu rutina ya tiene una base</h1>
            <p className="muted" style={{ fontSize: 15, lineHeight: 1.6 }}>
              Preparamos bloques simples de Mañana, Mediodía, Tarde y Noche con un par de actividades.
              Puedes cambiar todo esto cuando quieras desde "Mi Rutina".
            </p>
            <button className="btn btn-primary" onClick={next}>Continuar</button>
          </div>
        )}

        {current === 'contact' && (
          <div className="stack" style={{ gap: 16 }}>
            <h1 className="display" style={{ fontSize: 24 }}>¿Hay alguien a quien puedas llamar?</h1>
            <p className="muted" style={{ fontSize: 15, lineHeight: 1.6 }}>
              Puedes agregar un contacto de confianza para tener acceso rápido en un momento difícil.
              Es opcional, y puedes hacerlo después desde Ajustes.
            </p>
            <input className="input" placeholder="Nombre" value={contactName} onChange={(e) => setContactName(e.target.value)} />
            <input className="input" placeholder="Teléfono" value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} />
            <button className="btn btn-primary" disabled={saving} onClick={finish}>
              {contactName && contactPhone ? 'Guardar y comenzar' : 'Omitir por ahora'}
            </button>
          </div>
        )}
      </div>
      </div>
    </div>
  );
}
