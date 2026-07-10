const BASE = `${import.meta.env.VITE_API_URL || '/api'}`;

async function request(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    let msg = `Error ${res.status}`;
    try { const body = await res.json(); msg = body.error || msg; } catch (_) {}
    throw new Error(msg);
  }
  if (res.status === 204) return null;
  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('text/csv')) return res.blob();
  return res.json();
}

export const api = {
  // cravings
  getCravings: (params = {}) => request(`/cravings?${new URLSearchParams(params)}`),
  getLatestCraving: () => request('/cravings/latest'),
  createCraving: (data) => request('/cravings', { method: 'POST', body: JSON.stringify(data) }),
  useRecommendation: (id, recommendation_id) => request(`/cravings/${id}/use-recommendation`, { method: 'PATCH', body: JSON.stringify({ recommendation_id }) }),
  deleteCraving: (id) => request(`/cravings/${id}`, { method: 'DELETE' }),

  // recommendations
  getRecommendations: (level_group) => request(`/recommendations${level_group ? `?level_group=${level_group}` : ''}`),
  createRecommendation: (data) => request('/recommendations', { method: 'POST', body: JSON.stringify(data) }),
  updateRecommendation: (id, data) => request(`/recommendations/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteRecommendation: (id) => request(`/recommendations/${id}`, { method: 'DELETE' }),

  // trigger tags
  getTriggerTags: () => request('/trigger-tags'),
  createTriggerTag: (label) => request('/trigger-tags', { method: 'POST', body: JSON.stringify({ label }) }),
  deleteTriggerTag: (id) => request(`/trigger-tags/${id}`, { method: 'DELETE' }),

  // routine
  getRoutineBlocks: () => request('/routine/blocks'),
  createRoutineBlock: (data) => request('/routine/blocks', { method: 'POST', body: JSON.stringify(data) }),
  updateRoutineBlock: (id, data) => request(`/routine/blocks/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteRoutineBlock: (id) => request(`/routine/blocks/${id}`, { method: 'DELETE' }),
  createRoutineActivity: (data) => request('/routine/activities', { method: 'POST', body: JSON.stringify(data) }),
  updateRoutineActivity: (id, data) => request(`/routine/activities/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteRoutineActivity: (id) => request(`/routine/activities/${id}`, { method: 'DELETE' }),
  getCheckins: (date) => request(`/routine/checkins?date=${date}`),
  toggleCheckin: (activity_id, date) => request('/routine/checkins/toggle', { method: 'POST', body: JSON.stringify({ activity_id, date }) }),

  // tools
  getTools: () => request('/tools'),
  createTool: (data) => request('/tools', { method: 'POST', body: JSON.stringify(data) }),
  updateTool: (id, data) => request(`/tools/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteTool: (id) => request(`/tools/${id}`, { method: 'DELETE' }),

  // emergency contacts
  getContacts: () => request('/emergency-contacts'),
  createContact: (data) => request('/emergency-contacts', { method: 'POST', body: JSON.stringify(data) }),
  updateContact: (id, data) => request(`/emergency-contacts/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteContact: (id) => request(`/emergency-contacts/${id}`, { method: 'DELETE' }),

  // settings
  getSettings: () => request('/settings'),
  updateSettings: (data) => request('/settings', { method: 'PUT', body: JSON.stringify(data) }),
  setPin: (pin) => request('/settings/pin', { method: 'POST', body: JSON.stringify({ pin }) }),
  verifyPin: (pin) => request('/settings/pin/verify', { method: 'POST', body: JSON.stringify({ pin }) }),
  disablePin: () => request('/settings/pin/disable', { method: 'POST' }),

  // history
  getCheckinHistory: (params = {}) => request(`/history/checkins?${new URLSearchParams(params)}`),

  // summary
  getMonthlySummary: (month) => request(`/summary/monthly${month ? `?month=${month}` : ''}`),

  // export
  exportCsv: (month) => request(`/export${month ? `?month=${month}` : ''}`),

  // wipe
  wipeData: () => request('/data/wipe', { method: 'POST' }),
};

export const LEVELS = [
  { key: 'low', label: 'Bajo', range: [1, 2], color: 'var(--low)' },
  { key: 'moderate', label: 'Moderado', range: [3, 4], color: 'var(--moderate)' },
  { key: 'medium_high', label: 'Medio-Alto', range: [5, 6], color: 'var(--medium-high)' },
  { key: 'high', label: 'Alto', range: [7, 8], color: 'var(--high)' },
  { key: 'critical', label: 'Crítico', range: [9, 10], color: 'var(--critical)' },
];

export function levelForIntensity(intensity) {
  if (intensity <= 2) return LEVELS[0];
  if (intensity <= 4) return LEVELS[1];
  if (intensity <= 6) return LEVELS[2];
  if (intensity <= 8) return LEVELS[3];
  return LEVELS[4];
}

export function levelByKey(key) {
  return LEVELS.find((l) => l.key === key) || { key: 'neutral', label: 'Sin registros', color: 'var(--neutral)' };
}
