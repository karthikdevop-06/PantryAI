import { Bookmark, Clock, Trash2 } from 'lucide-react';
import { useT } from '../i18n/translations';

export default function Saved({ savedMeals, recentLogs, language, trackGoals, onViewMeal, onRemoveSaved, onGoHome }) {
  const t = useT(language);

  return (
    <div style={{ maxWidth: 940, margin: '0 auto' }}>
      <div className="page-header" style={{ marginBottom: 18 }}>
        <div>
          <h1 className="page-title">{t('savedRecipes')}</h1>
          <p className="page-subtitle">Recipes you bookmarked and meals you cooked recently.</p>
        </div>
      </div>

      {savedMeals.length === 0 ? (
        <div className="card empty-state" style={{ marginBottom: 22 }}>
          <Bookmark size={26} color="var(--text-muted)" />
          <p>No saved recipes yet. Tap any meal on the Home page to save it here.</p>
          <button className="btn btn-primary btn-sm" onClick={onGoHome}>
            Go to Home
          </button>
        </div>
      ) : (
        <div className="meals-grid" style={{ marginBottom: 26 }}>
          {savedMeals.map((meal) => (
            <article key={meal.id} className="meal-card">
              <div className="meal-card-body">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <span className="pill">{meal.cuisine}</span>
                    <span className="pill">
                      <Clock size={11} /> {(meal.prepMinutes || 0) + (meal.cookMinutes || 0)} min
                    </span>
                  </div>
                  <button
                    className="btn btn-ghost btn-icon"
                    style={{ color: 'var(--danger)' }}
                    onClick={() => onRemoveSaved(meal.id)}
                    title="Remove"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
                <h3 className="meal-title">{meal.title}</h3>
                <p className="meal-subtitle">{meal.subtitle}</p>
                {trackGoals && meal.macros && (
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                    {meal.macros.calories} kcal · {meal.macros.protein}g protein
                  </div>
                )}
              </div>
              <div className="meal-card-footer">
                <button className="btn btn-primary btn-sm" onClick={() => onViewMeal(meal)}>
                  {t('viewRecipe')}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {recentLogs?.length > 0 && (
        <div className="card">
          <h2 className="card-title" style={{ marginBottom: 12, fontSize: '1.08rem' }}>
            Recently cooked
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {recentLogs.slice(0, 6).map((log) => (
              <div
                key={log.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  fontSize: '0.88rem',
                  padding: '8px 0',
                  borderBottom: '1px solid var(--border)',
                }}
              >
                <div>
                  <div style={{ fontWeight: 600 }}>{log.title}</div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                    {log.date} · {log.mealType}
                  </div>
                </div>
                {trackGoals && (
                  <div style={{ textAlign: 'right', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                    {log.calories} kcal · {log.protein}g protein
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
