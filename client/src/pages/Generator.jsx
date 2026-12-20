import { useState, useEffect } from 'react';
import { Search } from 'lucide-react';
import { api } from '../api/client';
import MealCard from '../components/MealCard';
import { CUISINES, MEAL_TYPES, FITNESS_GOALS, DIETARY_OPTIONS } from '../utils/helpers';
import { useT } from '../i18n/translations';

export default function Generator({
  profile,
  language,
  savedMeals,
  initialMealType,
  initialNotes,
  onClearInitial,
  onViewMeal,
  onQuickPlan,
  onSaveMeal,
  onRemoveSaved,
  onToast,
}) {
  const t = useT(language);
  const [mealType, setMealType] = useState(initialMealType || 'Lunch');
  const [cuisine, setCuisine] = useState('Any');
  const [showDietFilter, setShowDietFilter] = useState(Boolean(profile?.trackGoals));
  const [fitnessGoal, setFitnessGoal] = useState(profile?.fitnessGoal || 'Maintenance');
  const [dietaryPreference, setDietaryPreference] = useState(profile?.dietaryPreference || 'None');
  const [count, setCount] = useState(4);
  const [prioritizeExpiring, setPrioritizeExpiring] = useState(true);
  const [notes, setNotes] = useState(initialNotes || '');

  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState([]);

  useEffect(() => {
    if (profile) {
      setShowDietFilter(Boolean(profile.trackGoals));
      setFitnessGoal(profile.fitnessGoal || 'Maintenance');
      setDietaryPreference(profile.dietaryPreference || 'None');
    }
  }, [profile]);

  useEffect(() => {
    if (initialMealType || initialNotes) {
      const m = initialMealType || mealType;
      const n = initialNotes || '';
      setMealType(m);
      setNotes(n);
      runGenerate({ mealType: m, notes: n });
      onClearInitial?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialMealType, initialNotes]);

  async function runGenerate(overrides = {}) {
    setLoading(true);
    try {
      const useDiet = overrides.useDiet ?? showDietFilter;
      const res = await api.generateMeals({
        mealType: overrides.mealType ?? mealType,
        cuisine: overrides.cuisine ?? cuisine,
        fitnessGoal: useDiet ? fitnessGoal : 'General Wellness',
        dietaryPreference: useDiet ? dietaryPreference : 'None',
        count: overrides.count ?? count,
        prioritizeExpiring: overrides.prioritizeExpiring ?? prioritizeExpiring,
        notes: overrides.notes ?? notes,
      });
      setResults(res.meals || []);
    } catch (err) {
      onToast?.(err.message || 'Could not load meal ideas', 'error');
    } finally {
      setLoading(false);
    }
  }

  function isMealSaved(title) {
    return (savedMeals || []).some(
      (s) => s.title.toLowerCase() === String(title || '').toLowerCase()
    );
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">{t('mealsTitle')}</h1>
          <p className="page-subtitle">{t('mealsSub')}</p>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 22 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
            <div className="chip-group">
              {MEAL_TYPES.map((type) => (
                <button
                  key={type}
                  className={`chip ${mealType === type ? 'selected' : ''}`}
                  onClick={() => setMealType(type)}
                >
                  {type}
                </button>
              ))}
            </div>

            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setShowDietFilter((v) => !v)}
            >
              {showDietFilter ? 'Hide diet & protein options' : '+ Add diet / protein filter'}
            </button>
          </div>

          <div className="form-grid" style={{ gridTemplateColumns: showDietFilter ? 'repeat(4, minmax(0, 1fr))' : '1fr 120px 2fr' }}>
            <div className="field">
              <label>{t('cuisine')}</label>
              <select className="select" value={cuisine} onChange={(e) => setCuisine(e.target.value)}>
                {CUISINES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div className="field">
              <label>{t('suggestions')}</label>
              <select
                className="select"
                value={count}
                onChange={(e) => setCount(Number(e.target.value))}
              >
                <option value={2}>2</option>
                <option value={4}>4</option>
                <option value={6}>6</option>
              </select>
            </div>

            {showDietFilter ? (
              <>
                <div className="field">
                  <label>Goal</label>
                  <select className="select" value={fitnessGoal} onChange={(e) => setFitnessGoal(e.target.value)}>
                    {FITNESS_GOALS.map((g) => (
                      <option key={g} value={g}>{g}</option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label>Diet</label>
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
              </>
            ) : (
              <div className="field">
                <label>{t('optionalNote')}</label>
                <input
                  type="text"
                  className="input"
                  placeholder='e.g. "quick", "spicy", "spinach"'
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && runGenerate()}
                />
              </div>
            )}
          </div>

          {showDietFilter && (
            <div className="field">
              <label>{t('optionalNote')}</label>
              <input
                type="text"
                className="input"
                placeholder='e.g. "quick under 15 minutes", "spicy", "paneer"'
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && runGenerate()}
              />
            </div>
          )}

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              flexWrap: 'wrap',
            }}
          >
            <label
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                fontSize: '0.86rem',
                color: 'var(--text-secondary)',
                cursor: 'pointer',
              }}
            >
              <input
                type="checkbox"
                checked={prioritizeExpiring}
                onChange={(e) => setPrioritizeExpiring(e.target.checked)}
              />
              {t('prioritizeExp')}
            </label>

            <button className="btn btn-primary" onClick={() => runGenerate()} disabled={loading}>
              {loading ? <span className="spinner" /> : <Search size={15} />}
              {loading ? 'Searching...' : t('findMeals')}
            </button>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="meals-grid">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="skeleton" style={{ height: 280 }} />
          ))}
        </div>
      ) : results.length > 0 ? (
        <div className="meals-grid">
          {results.map((meal, idx) => {
            const saved = isMealSaved(meal.title);
            const savedRef = savedMeals?.find(
              (s) => s.title.toLowerCase() === meal.title.toLowerCase()
            );
            return (
              <MealCard
                key={`${meal.title}-${idx}`}
                meal={meal}
                showMacros={showDietFilter}
                onView={(m) => onViewMeal(m)}
                onPlan={(m) => onQuickPlan(m)}
                onSave={onSaveMeal}
                isSaved={saved}
                onRemoveSaved={() => savedRef && onRemoveSaved(savedRef.id)}
              />
            );
          })}
        </div>
      ) : (
        <div className="card empty-state" style={{ padding: '44px 20px' }}>
          <p style={{ maxWidth: 420, fontSize: '0.94rem' }}>
            Pick a meal type and tap <strong>{t('findMeals')}</strong> to see recipes matched to your pantry.
          </p>
          <button className="btn btn-primary" onClick={() => runGenerate()}>
            {t('findMeals')}
          </button>
        </div>
      )}
    </div>
  );
}
