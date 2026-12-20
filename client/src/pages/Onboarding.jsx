import { useState } from 'react';
import { ArrowRight, ArrowLeft, Check, Sparkles, UtensilsCrossed } from 'lucide-react';
import { FITNESS_GOALS, DIETARY_OPTIONS, CUISINES } from '../utils/helpers';

const PRESETS = {
  'Muscle Gain': { dailyCalories: 2400, dailyProtein: 155, dailyCarbs: 265, dailyFat: 75 },
  'Weight Loss': { dailyCalories: 1750, dailyProtein: 130, dailyCarbs: 170, dailyFat: 55 },
  Maintenance: { dailyCalories: 2100, dailyProtein: 120, dailyCarbs: 235, dailyFat: 70 },
  'Athletic Energy': { dailyCalories: 2700, dailyProtein: 150, dailyCarbs: 340, dailyFat: 78 },
  'General Wellness': { dailyCalories: 2000, dailyProtein: 105, dailyCarbs: 235, dailyFat: 67 },
};

export default function Onboarding({ user, onComplete }) {
  const [step, setStep] = useState(1);
  const [fitnessGoal, setFitnessGoal] = useState('Muscle Gain');
  const [dietaryPreference, setDietaryPreference] = useState('None');
  const [dailyCalories, setDailyCalories] = useState(PRESETS['Muscle Gain'].dailyCalories);
  const [dailyProtein, setDailyProtein] = useState(PRESETS['Muscle Gain'].dailyProtein);
  const [dailyCarbs, setDailyCarbs] = useState(PRESETS['Muscle Gain'].dailyCarbs);
  const [dailyFat, setDailyFat] = useState(PRESETS['Muscle Gain'].dailyFat);
  const [preferredCuisines, setPreferredCuisines] = useState(['Indian', 'Mediterranean', 'Asian']);
  const [saving, setSaving] = useState(false);

  function selectGoal(goal) {
    setFitnessGoal(goal);
    const p = PRESETS[goal];
    if (p) {
      setDailyCalories(p.dailyCalories);
      setDailyProtein(p.dailyProtein);
      setDailyCarbs(p.dailyCarbs);
      setDailyFat(p.dailyFat);
    }
  }

  function toggleCuisine(c) {
    setPreferredCuisines((prev) =>
      prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c]
    );
  }

  async function finish() {
    setSaving(true);
    try {
      await onComplete({
        name: user?.name || 'Chef',
        fitnessGoal,
        dietaryPreference,
        dailyCalories: Number(dailyCalories) || 2100,
        dailyProtein: Number(dailyProtein) || 120,
        dailyCarbs: Number(dailyCarbs) || 230,
        dailyFat: Number(dailyFat) || 70,
        preferredCuisines: preferredCuisines.length ? preferredCuisines : ['Indian'],
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="onboarding-shell">
      <div className="onboarding-card">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
          <div className="brand" style={{ padding: 0 }}>
            <div className="brand-mark" style={{ width: 36, height: 36 }}>
              <UtensilsCrossed size={18} />
            </div>
            <div>
              <div className="brand-title" style={{ fontSize: '1.1rem' }}>PantryAI</div>
            </div>
          </div>
          <span className="pill pill-green">Step {step} of 3</span>
        </div>

        <div className="progress-track" style={{ marginBottom: 24 }}>
          <div className="progress-fill" style={{ width: `${(step / 3) * 100}%` }} />
        </div>

        {step === 1 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div>
              <h1 className="page-title" style={{ fontSize: '1.7rem' }}>
                Hi {user?.name || 'there'}! What's your main goal?
              </h1>
              <p className="page-subtitle">We'll tailor your calories, protein, and recipes around this.</p>
            </div>

            <div>
              <div className="onb-label">Fitness Goal</div>
              <div className="chip-group">
                {FITNESS_GOALS.map((g) => (
                  <button
                    key={g}
                    type="button"
                    className={`chip onb-chip ${fitnessGoal === g ? 'selected' : ''}`}
                    onClick={() => selectGoal(g)}
                  >
                    {fitnessGoal === g && <Check size={14} />}
                    {g}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="onb-label">Dietary Preference</div>
              <div className="chip-group">
                {DIETARY_OPTIONS.map((d) => (
                  <button
                    key={d}
                    type="button"
                    className={`chip onb-chip ${dietaryPreference === d ? 'selected' : ''}`}
                    onClick={() => setDietaryPreference(d)}
                  >
                    {dietaryPreference === d && <Check size={14} />}
                    {d}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div>
              <h1 className="page-title" style={{ fontSize: '1.7rem' }}>
                Confirm your daily targets
              </h1>
              <p className="page-subtitle">
                Auto-suggested for <strong>{fitnessGoal}</strong>. Adjust anything you like — you can change these anytime.
              </p>
            </div>

            <div className="form-grid">
              <div className="field">
                <label>Daily Calories (kcal)</label>
                <input
                  type="number"
                  className="input"
                  value={dailyCalories}
                  onChange={(e) => setDailyCalories(e.target.value)}
                />
              </div>
              <div className="field">
                <label>Daily Protein (g)</label>
                <input
                  type="number"
                  className="input"
                  value={dailyProtein}
                  onChange={(e) => setDailyProtein(e.target.value)}
                />
              </div>
              <div className="field">
                <label>Daily Carbs (g)</label>
                <input
                  type="number"
                  className="input"
                  value={dailyCarbs}
                  onChange={(e) => setDailyCarbs(e.target.value)}
                />
              </div>
              <div className="field">
                <label>Daily Healthy Fats (g)</label>
                <input
                  type="number"
                  className="input"
                  value={dailyFat}
                  onChange={(e) => setDailyFat(e.target.value)}
                />
              </div>
            </div>
          </div>
        )}

        {step === 3 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div>
              <h1 className="page-title" style={{ fontSize: '1.7rem' }}>
                Pick your favorite cuisines
              </h1>
              <p className="page-subtitle">
                We added a few starter staples to your kitchen so you can generate your first meal right away.
              </p>
            </div>

            <div className="chip-group">
              {CUISINES.filter((c) => c !== 'Any').map((c) => (
                <button
                  key={c}
                  type="button"
                  className={`chip onb-chip ${preferredCuisines.includes(c) ? 'selected' : ''}`}
                  onClick={() => toggleCuisine(c)}
                >
                  {preferredCuisines.includes(c) && <Check size={14} />}
                  {c}
                </button>
              ))}
            </div>
          </div>
        )}

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginTop: 30,
            paddingTop: 18,
            borderTop: '1px solid var(--border)',
          }}
        >
          {step > 1 ? (
            <button type="button" className="btn btn-ghost" onClick={() => setStep(step - 1)}>
              <ArrowLeft size={16} /> Back
            </button>
          ) : (
            <button type="button" className="btn btn-ghost" onClick={finish} disabled={saving}>
              Skip setup
            </button>
          )}

          {step < 3 ? (
            <button type="button" className="btn btn-primary" onClick={() => setStep(step + 1)}>
              Next <ArrowRight size={16} />
            </button>
          ) : (
            <button type="button" className="btn btn-accent" onClick={finish} disabled={saving}>
              {saving ? <span className="spinner" /> : <Sparkles size={16} />}
              Enter My Kitchen
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
