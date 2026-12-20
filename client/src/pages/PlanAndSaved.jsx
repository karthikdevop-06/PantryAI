import { useState, useEffect, useMemo } from 'react';
import {
  CheckCircle2,
  Trash2,
  Sparkles,
  ShoppingBasket,
  CalendarDays,
  Bookmark,
  Clock,
  Flame,
} from 'lucide-react';
import { getWeekDates, getTodayIso, MEAL_TYPES } from '../utils/helpers';
import { api } from '../api/client';
import MealCard from '../components/MealCard';

export default function PlanAndSaved({
  plans,
  savedMeals,
  profile,
  onViewMeal,
  onDeletePlan,
  onCookPlan,
  onQuickPlan,
  onRemoveSaved,
  onGenerateForSlot,
  onRefresh,
  onToast,
}) {
  const [subTab, setSubTab] = useState('schedule'); // schedule | saved | shopping
  const weekDays = useMemo(() => getWeekDates(), []);
  const [selectedDate, setSelectedDate] = useState(getTodayIso());
  const [savedFilter, setSavedFilter] = useState('All');
  const [shoppingItems, setShoppingItems] = useState([]);
  const [boughtItems, setBoughtItems] = useState([]);

  useEffect(() => {
    if (subTab === 'shopping') {
      api.getShoppingList().then(setShoppingItems).catch(() => {});
    }
  }, [subTab, plans]);

  const dayPlans = (plans || []).filter((p) => p.date === selectedDate);
  const dayTotals = dayPlans.reduce(
    (acc, p) => ({
      calories: acc.calories + Number(p.meal?.macros?.calories || 0),
      protein: acc.protein + Number(p.meal?.macros?.protein || 0),
    }),
    { calories: 0, protein: 0 }
  );

  const calPct = Math.min(100, Math.round((dayTotals.calories / Math.max(1, profile?.dailyCalories || 2200)) * 100));
  const proPct = Math.min(100, Math.round((dayTotals.protein / Math.max(1, profile?.dailyProtein || 140)) * 100));

  const filteredSaved = (savedMeals || []).filter(
    (m) => savedFilter === 'All' || m.mealType === savedFilter
  );

  async function addMissingToPantry(item) {
    try {
      const d = new Date();
      d.setDate(d.getDate() + 7);
      await api.addPantryItem({
        name: item.name,
        quantity: 200,
        unit: 'g',
        category: 'Other',
        expiryDate: d.toISOString().split('T')[0],
      });
      setBoughtItems((prev) => [...prev, item.name]);
      await onRefresh?.();
      onToast?.(`Added ${item.name} to your pantry!`, 'success');
    } catch (err) {
      onToast?.(err.message, 'error');
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Plan & Saved</h1>
          <p className="page-subtitle">
            Your weekly meal schedule, bookmarked recipes, and missing-ingredient shopping list in one place
          </p>
        </div>

        <div className="segmented-tabs">
          <button
            className={`seg-btn ${subTab === 'schedule' ? 'active' : ''}`}
            onClick={() => setSubTab('schedule')}
          >
            <CalendarDays size={15} /> Weekly Plan
          </button>
          <button
            className={`seg-btn ${subTab === 'saved' ? 'active' : ''}`}
            onClick={() => setSubTab('saved')}
          >
            <Bookmark size={15} /> Saved ({savedMeals.length})
          </button>
          <button
            className={`seg-btn ${subTab === 'shopping' ? 'active' : ''}`}
            onClick={() => setSubTab('shopping')}
          >
            <ShoppingBasket size={15} /> Shopping
          </button>
        </div>
      </div>

      {/* ---------- WEEKLY PLAN ---------- */}
      {subTab === 'schedule' && (
        <>
          <div className="week-strip">
            {weekDays.map((day) => {
              const count = (plans || []).filter((p) => p.date === day.iso).length;
              return (
                <button
                  key={day.iso}
                  className={`day-pill ${selectedDate === day.iso ? 'active' : ''}`}
                  onClick={() => setSelectedDate(day.iso)}
                >
                  <div className="day-pill-name">{day.shortDay}</div>
                  <div className="day-pill-num">{day.dayNum}</div>
                  <div style={{ fontSize: '0.68rem', opacity: 0.78 }}>
                    {count > 0 ? `${count} meal${count > 1 ? 's' : ''}` : day.isToday ? 'Today' : '—'}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="card" style={{ marginBottom: 20 }}>
            <div className="grid-2" style={{ alignItems: 'center' }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', marginBottom: 6 }}>
                  <span style={{ fontWeight: 600 }}>Planned Calories</span>
                  <span>
                    <strong>{Math.round(dayTotals.calories)}</strong> / {profile?.dailyCalories || 2200} kcal ({calPct}%)
                  </span>
                </div>
                <div className="progress-track">
                  <div className="progress-fill" style={{ width: `${calPct}%`, background: 'var(--accent)' }} />
                </div>
              </div>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', marginBottom: 6 }}>
                  <span style={{ fontWeight: 600 }}>Planned Protein</span>
                  <span>
                    <strong>{Math.round(dayTotals.protein)}</strong> / {profile?.dailyProtein || 140} g ({proPct}%)
                  </span>
                </div>
                <div className="progress-track">
                  <div className="progress-fill" style={{ width: `${proPct}%` }} />
                </div>
              </div>
            </div>
          </div>

          <div className="slot-grid">
            {MEAL_TYPES.map((slot) => {
              const slotPlans = dayPlans.filter((p) => p.slot === slot);
              return (
                <div key={slot} className="slot-card">
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <h3 className="card-title">{slot}</h3>
                    <button className="btn btn-secondary btn-sm" onClick={() => onGenerateForSlot(slot)}>
                      <Sparkles size={13} /> Suggest
                    </button>
                  </div>

                  {slotPlans.length === 0 ? (
                    <div
                      style={{
                        border: '1px dashed var(--border-strong)',
                        borderRadius: 12,
                        padding: '18px 14px',
                        textAlign: 'center',
                        color: 'var(--text-muted)',
                        fontSize: '0.86rem',
                      }}
                    >
                      Nothing planned for {slot.toLowerCase()} yet.
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      {slotPlans.map((plan) => (
                        <div
                          key={plan.id}
                          className={`planned-row ${plan.status === 'cooked' ? 'cooked' : ''}`}
                        >
                          <div
                            style={{ flex: 1, cursor: 'pointer' }}
                            onClick={() => onViewMeal(plan.meal, plan.id)}
                          >
                            <div style={{ fontWeight: 600, fontSize: '0.94rem' }}>{plan.meal.title}</div>
                            <div
                              style={{
                                fontSize: '0.77rem',
                                color: 'var(--text-secondary)',
                                display: 'flex',
                                gap: 10,
                                marginTop: 3,
                                flexWrap: 'wrap',
                              }}
                            >
                              <span>{plan.meal.macros?.calories} kcal</span>
                              <span style={{ color: 'var(--primary)', fontWeight: 600 }}>
                                {plan.meal.macros?.protein}g protein
                              </span>
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                                <Clock size={11} /> {(plan.meal.prepMinutes || 0) + (plan.meal.cookMinutes || 0)}m
                              </span>
                            </div>
                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                            {plan.status === 'cooked' ? (
                              <span className="pill pill-green">
                                <CheckCircle2 size={12} /> Cooked
                              </span>
                            ) : (
                              <button className="btn btn-accent btn-sm" onClick={() => onCookPlan(plan)}>
                                <Flame size={13} /> Cook
                              </button>
                            )}
                            <button
                              className="btn btn-ghost btn-icon"
                              style={{ color: 'var(--danger)' }}
                              onClick={() => onDeletePlan(plan.id)}
                              title="Remove from plan"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* ---------- SAVED RECIPES ---------- */}
      {subTab === 'saved' && (
        <div>
          <div className="chip-group" style={{ marginBottom: 18 }}>
            {['All', ...MEAL_TYPES].map((type) => (
              <button
                key={type}
                className={`chip ${savedFilter === type ? 'selected' : ''}`}
                onClick={() => setSavedFilter(type)}
              >
                {type}
              </button>
            ))}
          </div>

          {filteredSaved.length === 0 ? (
            <div className="card empty-state">
              <Bookmark size={28} color="var(--text-muted)" />
              <h3 className="card-title">No saved recipes yet</h3>
              <p>Tap the bookmark icon on any meal in the Cook tab to save it here.</p>
              <button className="btn btn-primary" onClick={() => onGenerateForSlot('Lunch')}>
                <Sparkles size={15} /> Find Recipes
              </button>
            </div>
          ) : (
            <div className="meals-grid">
              {filteredSaved.map((meal) => (
                <MealCard
                  key={meal.id}
                  meal={meal}
                  isSaved
                  onView={(m) => onViewMeal(m)}
                  onPlan={(m) => onQuickPlan(m)}
                  onRemoveSaved={() => onRemoveSaved(meal.id)}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* ---------- SHOPPING LIST ---------- */}
      {subTab === 'shopping' && (
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Smart Shopping List</h2>
              <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                Missing ingredients across all your upcoming planned meals
              </p>
            </div>
            <span className="pill pill-accent">{shoppingItems.length} needed</span>
          </div>

          {shoppingItems.length === 0 ? (
            <div className="empty-state">
              <CheckCircle2 size={32} color="var(--primary)" />
              <h3 className="card-title">Everything is stocked!</h3>
              <p>You already have every ingredient needed for your planned meals.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {shoppingItems.map((item) => {
                const bought = boughtItems.includes(item.name);
                return (
                  <div
                    key={item.name}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 12,
                      padding: '12px 14px',
                      borderRadius: 12,
                      border: '1px solid var(--border)',
                      background: bought ? 'var(--primary-soft)' : 'var(--bg)',
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 600, textDecoration: bought ? 'line-through' : 'none' }}>
                        {item.name}{' '}
                        <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)', fontWeight: 500 }}>
                          ({item.amounts.join(', ')})
                        </span>
                      </div>
                      <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                        For: {item.forMeals.join(', ')}
                      </div>
                    </div>
                    {bought ? (
                      <span className="pill pill-green">
                        <CheckCircle2 size={12} /> Added
                      </span>
                    ) : (
                      <button className="btn btn-primary btn-sm" onClick={() => addMissingToPantry(item)}>
                        Bought → Pantry
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
