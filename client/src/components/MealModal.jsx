import { useState, useEffect } from 'react';
import {
  X,
  Clock,
  Check,
  AlertCircle,
  Timer,
  Bookmark,
  Play,
  Pause,
  RotateCcw,
} from 'lucide-react';
import { extractMinutes } from '../utils/helpers';

export default function MealModal({
  meal,
  trackGoals = false,
  onClose,
  onCook,
  onSave,
}) {
  const [completedSteps, setCompletedSteps] = useState([]);
  const [cooking, setCooking] = useState(false);

  const [timerSeconds, setTimerSeconds] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);
  const [activeTimerLabel, setActiveTimerLabel] = useState('');

  useEffect(() => {
    if (!timerRunning || timerSeconds <= 0) {
      if (timerSeconds === 0 && timerRunning) setTimerRunning(false);
      return;
    }
    const id = setInterval(() => {
      setTimerSeconds((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [timerRunning, timerSeconds]);

  if (!meal) return null;

  const steps = meal.instructions || [];
  const totalTime = (Number(meal.prepMinutes) || 0) + (Number(meal.cookMinutes) || 0);

  function toggleStep(idx) {
    setCompletedSteps((prev) =>
      prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]
    );
  }

  function startTimer(minutes, label) {
    setTimerSeconds(minutes * 60);
    setActiveTimerLabel(label);
    setTimerRunning(true);
  }

  function formatTimer(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  async function handleCookClick() {
    setCooking(true);
    try {
      await onCook(meal, true);
      onClose();
    } finally {
      setCooking(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 680 }}>
        <div
          style={{
            padding: '22px 26px',
            borderBottom: '1px solid var(--border)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: 14,
          }}
        >
          <div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 8 }}>
              <span className="pill">{meal.cuisine}</span>
              <span className="pill">{meal.mealType}</span>
              <span className="pill" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <Clock size={11} /> {totalTime} min
              </span>
            </div>
            <h2 style={{ fontSize: '1.55rem', fontWeight: 600, lineHeight: 1.2 }}>{meal.title}</h2>
            <p style={{ color: 'var(--text-secondary)', marginTop: 4, fontSize: '0.9rem' }}>
              {meal.subtitle}
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="btn btn-ghost btn-icon"
          >
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          {/* Show macro bar only when user opted in to tracking goals */}
          {trackGoals && meal.macros && (
            <div className="macro-bar">
              <div>
                <div className="macro-val">{Math.round(meal.macros.calories || 0)}</div>
                <div className="macro-lbl">kcal</div>
              </div>
              <div>
                <div className="macro-val" style={{ color: 'var(--primary)' }}>
                  {Math.round(meal.macros.protein || 0)}g
                </div>
                <div className="macro-lbl">Protein</div>
              </div>
              <div>
                <div className="macro-val">{Math.round(meal.macros.carbs || 0)}g</div>
                <div className="macro-lbl">Carbs</div>
              </div>
              <div>
                <div className="macro-val">{Math.round(meal.macros.fat || 0)}g</div>
                <div className="macro-lbl">Fat</div>
              </div>
            </div>
          )}

          {/* Ingredients */}
          <div>
            <h3 className="card-title" style={{ marginBottom: 10, fontSize: '1.05rem' }}>
              Ingredients
            </h3>
            <div className="grid-2" style={{ gap: 8 }}>
              {(meal.ingredients || []).map((ing, idx) => (
                <div
                  key={idx}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                    padding: '8px 11px',
                    borderRadius: 10,
                    background: ing.inPantry ? 'var(--primary-soft)' : 'var(--bg)',
                    border: `1px solid ${ing.inPantry ? '#cfe5d8' : 'var(--border)'}`,
                    fontSize: '0.85rem',
                  }}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 500 }}>
                    {ing.inPantry ? (
                      <Check size={14} color="var(--primary)" />
                    ) : (
                      <AlertCircle size={14} color="var(--warning)" />
                    )}
                    {ing.name}
                  </span>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                    {ing.amount}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {timerSeconds > 0 && (
            <div
              style={{
                background: 'var(--text)',
                color: '#fff',
                borderRadius: 12,
                padding: '10px 16px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <Timer size={17} color="#f59e0b" />
                <span style={{ fontSize: '0.82rem', opacity: 0.8 }}>{activeTimerLabel}:</span>
                <strong style={{ fontSize: '1.15rem' }}>{formatTimer(timerSeconds)}</strong>
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  className="btn btn-sm"
                  style={{ background: 'rgba(255,255,255,0.16)', color: '#fff' }}
                  onClick={() => setTimerRunning((r) => !r)}
                >
                  {timerRunning ? <Pause size={13} /> : <Play size={13} />}
                </button>
                <button
                  className="btn btn-sm"
                  style={{ background: 'rgba(255,255,255,0.1)', color: '#fff' }}
                  onClick={() => {
                    setTimerRunning(false);
                    setTimerSeconds(0);
                  }}
                >
                  <RotateCcw size={13} />
                </button>
              </div>
            </div>
          )}

          {/* Steps */}
          <div>
            <h3 className="card-title" style={{ marginBottom: 10, fontSize: '1.05rem' }}>
              Steps
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
              {steps.map((step, idx) => {
                const done = completedSteps.includes(idx);
                const mins = extractMinutes(step);
                return (
                  <div key={idx} className={`step-item ${done ? 'done' : ''}`}>
                    <button
                      className="step-check"
                      onClick={() => toggleStep(idx)}
                      aria-label={`Step ${idx + 1}`}
                    >
                      {done ? <Check size={13} /> : idx + 1}
                    </button>
                    <div style={{ flex: 1 }}>
                      <div className="step-text" style={{ fontSize: '0.9rem' }}>{step}</div>
                      {mins && (
                        <button
                          className="btn btn-ghost btn-sm"
                          style={{ marginTop: 5, padding: '3px 8px', color: 'var(--accent)', background: 'var(--accent-soft)', fontSize: '0.75rem' }}
                          onClick={() => startTimer(mins, `Step ${idx + 1}`)}
                        >
                          <Timer size={12} /> {mins}m timer
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div
            style={{
              borderTop: '1px solid var(--border)',
              paddingTop: 14,
              display: 'flex',
              justifyContent: 'flex-end',
              gap: 8,
            }}
          >
            {onSave && (
              <button className="btn btn-secondary" onClick={() => onSave(meal)}>
                <Bookmark size={15} /> Save
              </button>
            )}
            <button className="btn btn-primary" onClick={handleCookClick} disabled={cooking}>
              {cooking ? 'Updating...' : 'I cooked this'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
