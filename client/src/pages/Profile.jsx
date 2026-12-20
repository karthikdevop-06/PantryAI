import { useState, useEffect } from 'react';
import { Save } from 'lucide-react';
import { FITNESS_GOALS, DIETARY_OPTIONS, REGIONS } from '../utils/helpers';
import { useT } from '../i18n/translations';

export default function Profile({ profile, language, onSave }) {
  const t = useT(language);
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (profile) setForm({ ...profile });
  }, [profile]);

  if (!form) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave({
        ...form,
        trackGoals: Boolean(form.trackGoals),
        dailyCalories: Number(form.dailyCalories) || 2100,
        dailyProtein: Number(form.dailyProtein) || 110,
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div style={{ maxWidth: 640, margin: '0 auto' }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">{t('prefTitle')}</h1>
          <p className="page-subtitle">Pick your food style and choose whether to track protein & calories.</p>
        </div>
      </div>

      <form className="card" onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div className="form-grid">
          <div className="field">
            <label>{t('yourName')}</label>
            <input
              className="input"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
          <div className="field">
            <label>Home food style / region</label>
            <select
              className="select"
              value={form.region || 'India'}
              onChange={(e) => setForm({ ...form, region: e.target.value })}
            >
              {REGIONS.map((r) => (
                <option key={r.value} value={r.value}>{r.label}</option>
              ))}
            </select>
          </div>
        </div>

        <div
          style={{
            padding: '14px 16px',
            borderRadius: 12,
            background: 'var(--bg)',
            border: '1px solid var(--border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
          }}
        >
          <div>
            <div style={{ fontWeight: 600, fontSize: '0.94rem' }}>{t('trackGoalsTitle')}</div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 2 }}>
              {form.trackGoals ? t('trackGoalsOn') : t('trackGoalsOff')}
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={Boolean(form.trackGoals)}
            className={`toggle-switch ${form.trackGoals ? 'on' : ''}`}
            onClick={() => setForm({ ...form, trackGoals: !form.trackGoals })}
          >
            <span className="toggle-knob" />
          </button>
        </div>

        {form.trackGoals && (
          <div className="form-grid">
            <div className="field">
              <label>{t('protein')} (g / day)</label>
              <input
                type="number"
                className="input"
                value={form.dailyProtein}
                onChange={(e) => setForm({ ...form, dailyProtein: e.target.value })}
              />
            </div>
            <div className="field">
              <label>{t('calories')} / day</label>
              <input
                type="number"
                className="input"
                value={form.dailyCalories}
                onChange={(e) => setForm({ ...form, dailyCalories: e.target.value })}
              />
            </div>
            <div className="field">
              <label>Fitness Goal</label>
              <select
                className="select"
                value={form.fitnessGoal}
                onChange={(e) => setForm({ ...form, fitnessGoal: e.target.value })}
              >
                {FITNESS_GOALS.map((g) => (
                  <option key={g} value={g}>{g}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Dietary Preference</label>
              <select
                className="select"
                value={form.dietaryPreference}
                onChange={(e) => setForm({ ...form, dietaryPreference: e.target.value })}
              >
                {DIETARY_OPTIONS.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>
          </div>
        )}

        <div>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            <Save size={15} />
            {saving ? 'Saving...' : t('saveChanges')}
          </button>
        </div>
      </form>
    </div>
  );
}
