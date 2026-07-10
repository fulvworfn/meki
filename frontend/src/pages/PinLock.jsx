import { useState } from 'react';
import { api } from '../api.js';

const PIN_LENGTH = 4;

export default function PinLock({ onUnlock }) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);
  const [checking, setChecking] = useState(false);

  const press = async (digit) => {
    if (checking) return;
    setError(false);
    const newPin = (pin + digit).slice(0, PIN_LENGTH);
    setPin(newPin);
    if (newPin.length === PIN_LENGTH) {
      setChecking(true);
      const { valid } = await api.verifyPin(newPin);
      setChecking(false);
      if (valid) {
        onUnlock();
      } else {
        setError(true);
        setTimeout(() => setPin(''), 400);
      }
    }
  };

  const backspace = () => setPin((p) => p.slice(0, -1));

  return (
    <div className="app-root">
      <div className="app-shell">
        <div className="screen fade-in" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', minHeight: '92vh' }}>
          <h1 className="display" style={{ textAlign: 'center', fontSize: 22 }}>Ingresa tu PIN</h1>
          <p className="muted" style={{ textAlign: 'center', marginTop: 6 }}>
            {error ? 'PIN incorrecto, intenta de nuevo' : 'Meki está protegido'}
          </p>
          <div className="pin-dots">
            {Array.from({ length: PIN_LENGTH }).map((_, i) => (
              <div key={i} className={`pin-dot${i < pin.length ? ' filled' : ''}`} />
            ))}
          </div>
          <div className="keypad" style={{ marginTop: 20 }}>
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
              <button key={n} onClick={() => press(String(n))}>{n}</button>
            ))}
            <div />
            <button onClick={() => press('0')}>0</button>
            <button onClick={backspace}>⌫</button>
          </div>
        </div>
      </div>
    </div>
  );
}
