import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { useToast } from '../components/Toast.jsx';

export default function Settings({ settings, onUpdate }) {
  const toast = useToast();
  const [contacts, setContacts] = useState([]);
  const [addingContact, setAddingContact] = useState(false);
  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [settingPin, setSettingPin] = useState(false);
  const [pinValue, setPinValue] = useState('');
  const [wipeConfirm, setWipeConfirm] = useState(false);

  const loadContacts = () => api.getContacts().then(setContacts);
  useEffect(loadContacts, []);

  const setTheme = async (theme) => {
    await api.updateSettings({ theme });
    document.documentElement.dataset.theme = theme === 'system' ? '' : theme;
    toast('Tema actualizado');
    onUpdate();
  };

  const addContact = async () => {
    if (!contactName.trim() || !contactPhone.trim()) return;
    await api.createContact({ name: contactName.trim(), phone_number: contactPhone.trim() });
    toast('Contacto guardado');
    setContactName('');
    setContactPhone('');
    setAddingContact(false);
    loadContacts();
  };

  const removeContact = async (id) => {
    await api.deleteContact(id);
    toast('Contacto eliminado');
    loadContacts();
  };

  const savePin = async () => {
    if (pinValue.length !== 4) return;
    await api.setPin(pinValue);
    toast('PIN activado');
    setPinValue('');
    setSettingPin(false);
    onUpdate();
  };

  const disablePin = async () => {
    await api.disablePin();
    toast('PIN desactivado');
    onUpdate();
  };

  const wipeAll = async () => {
    await api.wipeData();
    toast('Datos eliminados');
    setWipeConfirm(false);
  };

  return (
    <div className="screen fade-in">
      <h1 className="display" style={{ fontSize: 22, marginBottom: 18 }}>Ajustes</h1>

      <section className="card">
        <p className="section-title">Privacidad y seguridad</p>
        <div className="row-between" style={{ marginBottom: 10 }}>
          <span>PIN de acceso</span>
          {settings.pin_enabled ? (
            <button className="btn btn-ghost btn-sm" onClick={disablePin}>Desactivar</button>
          ) : (
            <button className="btn btn-secondary btn-sm" onClick={() => setSettingPin(true)}>Activar</button>
          )}
        </div>
        {settingPin && (
          <div className="row">
            <input
              className="input"
              type="password"
              inputMode="numeric"
              maxLength={4}
              placeholder="PIN de 4 dígitos"
              value={pinValue}
              onChange={(e) => setPinValue(e.target.value.replace(/\D/g, '').slice(0, 4))}
            />
            <button className="btn btn-primary btn-sm" onClick={savePin} disabled={pinValue.length !== 4}>Guardar</button>
          </div>
        )}
        <p className="faint">Meki se bloqueará cada vez que vuelvas a abrirla.</p>
      </section>

      <section className="card">
        <p className="section-title">Contactos de emergencia</p>
        <div className="stack">
          {contacts.map((c) => (
            <div className="row-between" key={c.id}>
              <div>
                <p style={{ fontWeight: 600, fontSize: 14 }}>{c.name}</p>
                <p className="faint">{c.phone_number}</p>
              </div>
              <div className="row">
                <a href={`tel:${c.phone_number}`} className="btn btn-secondary btn-sm" style={{ textDecoration: 'none' }}>Llamar</a>
                <button className="btn btn-ghost btn-sm" onClick={() => removeContact(c.id)}>Quitar</button>
              </div>
            </div>
          ))}
        </div>
        {addingContact ? (
          <div className="stack" style={{ marginTop: 10 }}>
            <input className="input" placeholder="Nombre" value={contactName} onChange={(e) => setContactName(e.target.value)} />
            <input className="input" placeholder="Teléfono" value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} />
            <button className="btn btn-primary btn-sm" onClick={addContact}>Guardar contacto</button>
          </div>
        ) : (
          <button className="btn btn-ghost btn-sm" style={{ marginTop: 8 }} onClick={() => setAddingContact(true)}>+ Agregar contacto</button>
        )}
      </section>

      <section className="card">
        <p className="section-title">Rutina y recomendaciones</p>
        <Link to="/rutina" className="row-between" style={{ padding: '8px 0', textDecoration: 'none', color: 'var(--text)' }}>
          <span>Editar mi rutina</span><span>→</span>
        </Link>
        <Link to="/recomendaciones" className="row-between" style={{ padding: '8px 0', textDecoration: 'none', color: 'var(--text)' }}>
          <span>Editar recomendaciones por nivel</span><span>→</span>
        </Link>
      </section>

      <section className="card">
        <p className="section-title">Apariencia</p>
        <div className="row" style={{ gap: 8 }}>
          {['light', 'dark', 'system'].map((t) => (
            <button
              key={t}
              className={settings.theme === t ? 'btn btn-primary btn-sm' : 'btn btn-secondary btn-sm'}
              onClick={() => setTheme(t)}
            >
              {t === 'light' ? 'Claro' : t === 'dark' ? 'Oscuro' : 'Automático'}
            </button>
          ))}
        </div>
      </section>

      <section className="card">
        <p className="section-title">Datos</p>
        <Link to="/resumen" className="row-between" style={{ padding: '8px 0 12px', textDecoration: 'none', color: 'var(--text)' }}>
          <span>Exportar datos mensuales</span><span>→</span>
        </Link>
        {!wipeConfirm ? (
          <button className="btn btn-danger" onClick={() => setWipeConfirm(true)}>Eliminar todos los datos</button>
        ) : (
          <div className="stack">
            <p className="muted">Esto eliminará todos tus registros de forma permanente. No se puede deshacer.</p>
            <div className="row">
              <button className="btn btn-ghost" onClick={() => setWipeConfirm(false)}>Cancelar</button>
              <button className="btn btn-danger" onClick={wipeAll}>Sí, eliminar todo</button>
            </div>
          </div>
        )}
      </section>

      <p className="faint" style={{ textAlign: 'center', marginTop: 10 }}>Meki v1.0 · Todos tus datos viven en este servidor/dispositivo.</p>
    </div>
  );
}
