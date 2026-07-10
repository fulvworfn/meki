import { useEffect, useState } from 'react';
import { api, LEVELS } from '../api.js';

function shiftMonth(month, delta) {
  const [y, m] = month.split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

function monthLabel(month) {
  const [y, m] = month.split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 1, 1));
  return d.toLocaleDateString('es-ES', { month: 'long', year: 'numeric', timeZone: 'UTC' });
}

export default function MonthlySummary() {
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState(false);

  const load = () => {
    setError(false);
    api.getMonthlySummary(month).then(setSummary).catch(() => setError(true));
  };

  useEffect(load, [month]);

  const downloadExport = async () => {
    const blob = await api.exportCsv(month);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `meki-export-${month}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const maxDist = summary ? Math.max(1, ...Object.values(summary.distribution)) : 1;

  return (
    <div className="screen fade-in">
      <div className="row-between" style={{ marginBottom: 14 }}>
        <button className="icon-btn" onClick={() => setMonth(shiftMonth(month, -1))}>←</button>
        <h1 className="display" style={{ fontSize: 18, textTransform: 'capitalize' }}>{monthLabel(month)}</h1>
        <button className="icon-btn" onClick={() => setMonth(shiftMonth(month, 1))}>→</button>
      </div>

      {error && (
        <div className="card" style={{ textAlign: 'center' }}>
          <p className="muted">No pudimos cargar el resumen de este mes.</p>
          <button className="btn btn-secondary btn-sm" style={{ marginTop: 8 }} onClick={load}>Reintentar</button>
        </div>
      )}

      {!summary && !error && (
        <div className="stack">
          <div className="skeleton" style={{ height: 90 }} />
          <div className="skeleton" style={{ height: 160 }} />
        </div>
      )}

      {summary && (
        <>
          <div className="card">
            <div className="row-between">
              <Stat value={summary.total_cravings} label="Momentos registrados" />
              <Stat value={summary.average_intensity || '–'} label="Intensidad promedio" />
              <Stat value={summary.routine_compliance_pct !== null ? `${summary.routine_compliance_pct}%` : '–'} label="Cumplimiento rutina" />
            </div>
          </div>

          <div className="card">
            <p className="section-title">Distribución por nivel</p>
            <div className="stack" style={{ gap: 10 }}>
              {LEVELS.map((l) => {
                const value = summary.distribution[l.key] || 0;
                return (
                  <div key={l.key}>
                    <div className="row-between"><span className="faint">{l.label}</span><span className="faint">{value}</span></div>
                    <div className="progress-track">
                      <div className="progress-fill" style={{ width: `${(value / maxDist) * 100}%`, background: l.color }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="card">
            <p className="muted">
              {summary.previous_month.diff === 0
                ? `Igual cantidad de momentos que ${monthLabel(summary.previous_month.month)}.`
                : summary.previous_month.diff > 0
                  ? `${summary.previous_month.diff} momentos más que ${monthLabel(summary.previous_month.month)}.`
                  : `${Math.abs(summary.previous_month.diff)} momentos menos que ${monthLabel(summary.previous_month.month)}.`}
            </p>
          </div>

          <button className="btn btn-secondary" onClick={downloadExport}>Exportar este mes (CSV)</button>
        </>
      )}
    </div>
  );
}

function Stat({ value, label }) {
  return (
    <div style={{ textAlign: 'center', flex: 1 }}>
      <p className="mono" style={{ fontSize: 22 }}>{value}</p>
      <p className="faint">{label}</p>
    </div>
  );
}
