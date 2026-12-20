import { Clock, Check, AlertCircle, Bookmark, CalendarPlus } from 'lucide-react';

export default function MealCard({
  meal,
  showMacros = true,
  onView,
  onPlan,
  onSave,
  isSaved = false,
  onRemoveSaved,
}) {
  const totalTime = (Number(meal.prepMinutes) || 0) + (Number(meal.cookMinutes) || 0);
  const matchedIngs = (meal.ingredients || []).filter((i) => i.inPantry);
  const missingIngs = (meal.ingredients || []).filter((i) => !i.inPantry);

  return (
    <article className="meal-card">
      <div className="meal-card-body">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <span className="pill">{meal.cuisine}</span>
            <span className="pill">{meal.mealType}</span>
            <span className="pill" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <Clock size={11} /> {totalTime} min
            </span>
          </div>
          {meal.matchPercent !== undefined && (
            <span className="pill pill-green">{meal.matchPercent}% match</span>
          )}
        </div>

        <div>
          <h3 className="meal-title">{meal.title}</h3>
          <p className="meal-subtitle">{meal.subtitle}</p>
        </div>

        {showMacros && (
          <div className="macro-bar">
            <div>
              <div className="macro-val">{Math.round(meal.macros?.calories || 0)}</div>
              <div className="macro-lbl">kcal</div>
            </div>
            <div>
              <div className="macro-val" style={{ color: 'var(--primary)' }}>
                {Math.round(meal.macros?.protein || 0)}g
              </div>
              <div className="macro-lbl">Protein</div>
            </div>
            <div>
              <div className="macro-val">{Math.round(meal.macros?.carbs || 0)}g</div>
              <div className="macro-lbl">Carbs</div>
            </div>
            <div>
              <div className="macro-val">{Math.round(meal.macros?.fat || 0)}g</div>
              <div className="macro-lbl">Fat</div>
            </div>
          </div>
        )}

        <div className="ing-preview">
          {matchedIngs.slice(0, 5).map((ing, idx) => (
            <span
              key={idx}
              className={`pill ${ing.expiring ? 'pill-accent' : 'pill-green'}`}
            >
              <Check size={11} />
              {ing.name}
            </span>
          ))}
          {missingIngs.slice(0, 2).map((ing, idx) => (
            <span key={`m-${idx}`} className="pill pill-warning">
              <AlertCircle size={11} />
              {ing.name}
            </span>
          ))}
        </div>

        {meal.chefNote && (
          <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: 'auto' }}>
            {meal.chefNote}
          </p>
        )}
      </div>

      <div className="meal-card-footer">
        <button className="btn btn-primary btn-sm" onClick={() => onView(meal)}>
          View recipe
        </button>
        <div style={{ display: 'flex', gap: 6 }}>
          {onPlan && (
            <button className="btn btn-secondary btn-sm" onClick={() => onPlan(meal)}>
              <CalendarPlus size={14} />
              Plan
            </button>
          )}
          {onSave && !isSaved && (
            <button className="btn btn-ghost btn-sm" title="Save recipe" onClick={() => onSave(meal)}>
              <Bookmark size={15} />
            </button>
          )}
          {isSaved && onRemoveSaved && (
            <button
              className="btn btn-ghost btn-sm"
              title="Remove saved"
              style={{ color: 'var(--primary)' }}
              onClick={() => onRemoveSaved(meal)}
            >
              <Bookmark size={15} fill="currentColor" />
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
