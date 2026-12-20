import { useState, useMemo } from 'react';
import { X, Dumbbell } from 'lucide-react';
import { calculateFitnessTargets, ACTIVITY_OPTIONS } from '../utils/nutrition';
import { FITNESS_GOALS, DIETARY_OPTIONS } from '../utils/helpers';

export default function FitnessSetupModal({ profile, onClose, onSave }) {
  const [weightKg, setWeightKg] = useState(profile?.weightKg || 70);
  const [heightCm, setHeightCm] = useState(profile?.heightCm || 172);
  const [age, setAge] = useState(profile?.age || 24);
  const [gender, setGender] = useState(profile?.gender || 'male');
  const [activityLevel, setActivityLevel] = useState(profile?.activityLevel || 'moderate');
  const [fitnessGoal, setFitnessGoal] = useState(profile?.fitnessGoal || 'Muscle Gain');
  const [dietaryPreference, setDietaryPreference] = useState(profile?.dietaryPreference || 'None');
  const [saving, setSaving] = useState(false);

  const preview = useMemo(
    () =>
      calculateFitnessTargets({
        weightKg,
        heightCm,
        age,
        gender,
        activityLevel,
        fitnessGoal,
      }),
    [weightKg, heightCm, age, gender, activityLevel, fitnessGoal]
  );

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave({
        trackGoals: true,
        fitnessSetupDone: true,
        weightKg: Number(weightKg) || 70,
        heightCm: Number(heightCm) || 172,
        age: Number(age) || 24,
        gender,
        activityLevel,
        fitnessGoal,
        dietaryPreference,
        dailyCalories: preview.dailyCalories,
        dailyProtein: preview.dailyProtein,
        dailyCarbs: preview.dailyCarbs,
        dailyFat: preview.dailyFat,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 560 }}>
        <div
          style={{
            padding: '22px 26px',
            borderBottom: '1px solid var(--border)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div className="fitness-icon-badge">
              <Dumbbell size={18} />
            </div>
            <div>
              <h2 style={{ fontSize: '1.35rem', fontWeight: 600 }}>Set up Fitness Mode</h2>
              <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                Enter your height and weight so we calculate your real daily targets.
              </p>
            </div>
          </div>
          <button className="btn btn-ghost btn-icon" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <form className="modal-body" onSubmit={handleSubmit}>
          <div className="form-grid" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
            <div className="field">
              <label>Weight (kg)</label>
              <input
                type="number"
                min="30"
                max="220"
                step="0.5"
                className="input"
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                required
              />
            </div>
            <div className="field">
              <label>Height (cm)</label>
              <input
                type="number"
                min="120"
                max="230"
                className="input"
                value={heightCm}
                onChange={(e) => setHeightCm(e.target.value)}
                required
              />
            </div>
            <div className="field">
              <label>Age</label>
              <input
                type="number"
                min="14"
                max="95"
                className="input"
                value={age}
                onChange={(e) => setAge(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="form-grid">
            <div className="field">
              <label>Gender</label>
              <select className="select" value={gender} onChange={(e) => setGender(e.target.value)}>
                <option value="male">Male</option>
                <option value="female">Female</option>
              </select>
            </div>
            <div className="field">
              <label>Activity Level</label>
              <select
                className="select"
                value={activityLevel}
                onChange={(e) => setActivityLevel(e.target.value)}
              >
                {ACTIVITY_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-grid">
            <div className="field">
              <label>Your Goal</label>
              <select
                className="select"
                value={fitnessGoal}
                onChange={(e) => setFitnessGoal(e.target.value)}
              >
                {FITNESS_GOALS.map((g) => (
                  <option key={g} value={g}>{g}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Diet Preference</label>
              <select
                className="select"
                value={dietaryPreference}
                onChange={(e) => setDietaryPreference(e.target.value)}
              >
                {DIETARY_OPTIONS.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Live Calculated Targets Preview */}
          <div className="fitness-preview-box">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <span style={{ fontSize: '0.82rem', fontWeight: 600 }}>Your calculated daily plan</span>
              <span className="pill pill-green">
                BMI {preview.bmi} · {preview.bmiCategory}
              </span>
            </div>
            <div className="macro-bar" style={{ background: '#fff' }}>
              <div>
                <div className="macro-val">{preview.dailyCalories}</div>
                <div className="macro-lbl">kcal/day</div>
              </div>
              <div>
                <div className="macro-val" style={{ color: 'var(--primary)' }}>
                  {preview.dailyProtein}g
                </div>
                <div className="macro-lbl">Protein</div>
              </div>
              <div>
                <div className="macro-val">{preview.dailyCarbs}g</div>
                <div className="macro-lbl">Carbs</div>
              </div>
              <div>
                <div className="macro-val">{preview.dailyFat}g</div>
                <div className="macro-lbl">Fat</div>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              <Dumbbell size={15} />
              {saving ? 'Saving...' : 'Switch to Fitness Mode'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
