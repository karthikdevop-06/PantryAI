import { useState, useRef, useEffect } from 'react';
import {
  Send,
  ArrowRight,
  MessageSquare,
  MapPin,
  Clock,
  Dumbbell,
  Bookmark,
  Check,
  Refrigerator,
} from 'lucide-react';
import { api } from '../api/client';
import { getFreshnessMeta, REGIONS, MEAL_TYPES } from '../utils/helpers';
import { useT } from '../i18n/translations';

function getCurrentMealType() {
  const h = new Date().getHours();
  if (h < 11) return 'Breakfast';
  if (h < 16) return 'Lunch';
  if (h < 19) return 'Snack';
  return 'Dinner';
}

export default function Dashboard({
  data,
  profile,
  language,
  onNavigate,
  onViewMeal,
  onSaveMeal,
  onCookMeal,
  onOpenFitnessSetup,
  onDisableFitnessMode,
  onSaveProfilePatch,
  onRefresh,
  onToast,
}) {
  const t = useT(language);
  const [selectedMealType, setSelectedMealType] = useState(getCurrentMealType);
  const [picks, setPicks] = useState([]);
  const [picksLoading, setPicksLoading] = useState(true);

  const [messages, setMessages] = useState([
    { role: 'bot', text: t('chatWelcome'), meals: [] },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const endRef = useRef(null);

  const trackGoals = Boolean(profile?.trackGoals);
  const region = profile?.region || 'India';

  // Auto-populate Home with real meal suggestions so it NEVER looks empty!
  useEffect(() => {
    if (!profile) return;
    let active = true;
    async function loadPicks() {
      setPicksLoading(true);
      try {
        const res = await api.generateMeals({
          mealType: selectedMealType,
          cuisine: 'Any',
          count: 3,
          prioritizeExpiring: true,
        });
        if (active) setPicks(res.meals || []);
      } catch {
        if (active) setPicks([]);
      } finally {
        if (active) setPicksLoading(false);
      }
    }
    loadPicks();
    return () => {
      active = false;
    };
  }, [selectedMealType, region, trackGoals, profile?.fitnessGoal, profile?.dietaryPreference, profile?.dailyProtein]);

  useEffect(() => {
    setMessages((prev) =>
      prev.length === 1 && prev[0].role === 'bot'
        ? [{ role: 'bot', text: t('chatWelcome'), meals: [] }]
        : prev
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages, sending]);

  if (!data || !profile) {
    return (
      <div className="empty-state">
        <div className="spinner dark" />
      </div>
    );
  }

  const { consumed, expiringSoon, pantryCount, savedCount } = data;
  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? t('greetingMorning') : hour < 17 ? t('greetingAfternoon') : t('greetingEvening');

  const calTarget = Math.max(1, Number(profile.dailyCalories || 2100));
  const proTarget = Math.max(1, Number(profile.dailyProtein || 120));
  const calLeft = Math.max(0, Math.round(calTarget - (consumed.calories || 0)));
  const proLeft = Math.max(0, Math.round(proTarget - (consumed.protein || 0)));
  const calPct = Math.min(100, Math.round(((consumed.calories || 0) / calTarget) * 100));
  const proPct = Math.min(100, Math.round(((consumed.protein || 0) / proTarget) * 100));

  async function sendMessage(textOverride) {
    const text = (textOverride ?? input).trim();
    if (!text || sending) return;
    setMessages((prev) => [...prev, { role: 'user', text }]);
    if (!textOverride) setInput('');
    setSending(true);
    try {
      const shownTitles = [
        ...picks.map((m) => m.title),
        ...messages.flatMap((m) => (m.meals || []).map((x) => x.title)),
      ];
      const res = await api.sendChat(text, language, shownTitles);
      setMessages((prev) => [
        ...prev,
        { role: 'bot', text: res.reply, meals: res.meals || [] },
      ]);
      if (res.pantryUpdated) {
        await onRefresh?.();
        onToast?.('Added to your kitchen', 'success');
      }
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { role: 'bot', text: err.message || 'Could not respond right now.', meals: [] },
      ]);
    } finally {
      setSending(false);
    }
  }

  async function handleRegionChange(nextRegion) {
    await onSaveProfilePatch({ region: nextRegion });
    onToast?.(`Food style updated to ${nextRegion}`, 'success');
  }

  return (
    <div style={{ maxWidth: 1080, margin: '0 auto' }}>
      {/* ========== HEADER ========== */}
      <div className="page-header" style={{ marginBottom: 18 }}>
        <div>
          <h1 className="page-title">
            {greeting}, {profile.name}
          </h1>
          <p className="page-subtitle">
            {trackGoals
              ? `${profile.fitnessGoal} mode · ${profile.weightKg || 70} kg · ${profile.heightCm || 172} cm · ${profile.dietaryPreference === 'None' ? 'Flexible diet' : profile.dietaryPreference}`
              : `Fresh ${selectedMealType.toLowerCase()} ideas using what you already have at home`}
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <div className="lang-select-wrap" title="Food & lifestyle style">
            <MapPin size={14} color="var(--primary)" />
            <select
              aria-label="Food style"
              className="lang-select"
              value={region}
              onChange={(e) => handleRegionChange(e.target.value)}
            >
              {REGIONS.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </select>
          </div>

          {!trackGoals ? (
            <button
              className="btn btn-secondary btn-sm"
              onClick={onOpenFitnessSetup}
            >
              <Dumbbell size={14} /> Fitness Mode
            </button>
          ) : (
            <button
              className="btn btn-secondary btn-sm"
              onClick={onOpenFitnessSetup}
            >
              Update stats
            </button>
          )}
        </div>
      </div>

      {/* ========== FITNESS MODE DASHBOARD (Complete Experience Shift!) ========== */}
      {trackGoals && (
        <section className="fitness-banner" style={{ marginBottom: 22 }}>
          <div className="fitness-banner-top">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div className="fitness-banner-icon">
                <Dumbbell size={18} />
              </div>
              <div>
                <div style={{ fontWeight: 700, fontSize: '1rem' }}>
                  Fitness Mode · {profile.fitnessGoal}
                </div>
                <div style={{ fontSize: '0.8rem', opacity: 0.82 }}>
                  BMI {profile.bmi || '23.7'} ({profile.bmiCategory || 'Healthy'}) · Daily target {calTarget} kcal & {proTarget}g protein
                </div>
              </div>
            </div>
            <button
              className="btn btn-sm"
              style={{ background: 'rgba(255,255,255,0.14)', color: '#fff', borderColor: 'rgba(255,255,255,0.2)' }}
              onClick={onDisableFitnessMode}
            >
              Switch to Everyday
            </button>
          </div>

          <div className="fitness-stats-grid">
            <div className="fitness-stat-tile">
              <div className="fitness-stat-top">
                <span>Protein</span>
                <strong>{Math.round(consumed.protein || 0)} / {proTarget}g</strong>
              </div>
              <div className="fitness-track">
                <div className="fitness-fill protein" style={{ width: `${proPct}%` }} />
              </div>
              <div className="fitness-stat-sub">{proLeft}g remaining today</div>
            </div>

            <div className="fitness-stat-tile">
              <div className="fitness-stat-top">
                <span>Calories</span>
                <strong>{Math.round(consumed.calories || 0)} / {calTarget}</strong>
              </div>
              <div className="fitness-track">
                <div className="fitness-fill cal" style={{ width: `${calPct}%` }} />
              </div>
              <div className="fitness-stat-sub">{calLeft} kcal remaining</div>
            </div>

            <div className="fitness-stat-tile compact">
              <div className="fitness-stat-big">{profile.weightKg || 70} <small>kg</small></div>
              <div className="fitness-stat-sub">{profile.heightCm || 172} cm · BMI {profile.bmi || '23.7'}</div>
            </div>

            <div className="fitness-stat-tile compact">
              <div className="fitness-stat-big">{profile.dailyCarbs || 220}g <small>C</small> · {profile.dailyFat || 65}g <small>F</small></div>
              <div className="fitness-stat-sub">Daily carb & fat targets</div>
            </div>
          </div>
        </section>
      )}

      {/* ========== EVERYDAY COMPACT SNAPSHOT STRIP (only when NOT in fitness mode) ========== */}
      {!trackGoals && (
        <div className="everyday-strip" style={{ marginBottom: 20 }}>
          <button className="strip-item" onClick={() => onNavigate('kitchen')}>
            <Refrigerator size={16} color="var(--primary)" />
            <span><strong>{pantryCount}</strong> items in kitchen</span>
          </button>
          <div className="strip-divider" />
          <button className="strip-item" onClick={() => onNavigate('kitchen')}>
            <Clock size={16} color={expiringSoon.length ? 'var(--accent)' : 'var(--text-muted)'} />
            <span><strong>{expiringSoon.length}</strong> use soon</span>
          </button>
          <div className="strip-divider" />
          <button className="strip-item" onClick={() => onNavigate('saved')}>
            <Bookmark size={16} color="var(--primary)" />
            <span><strong>{savedCount}</strong> saved recipes</span>
          </button>
          <button
            className="btn btn-ghost btn-sm"
            style={{ marginLeft: 'auto', color: 'var(--primary)' }}
            onClick={onOpenFitnessSetup}
          >
            <Dumbbell size={14} /> Track height, weight & protein →
          </button>
        </div>
      )}

      {/* ========== AUTO-LOADED MEAL PICKS (Home is NEVER empty!) ========== */}
      <section style={{ marginBottom: 24 }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            marginBottom: 14,
            flexWrap: 'wrap',
          }}
        >
          <h2 className="card-title" style={{ fontSize: '1.28rem' }}>
            {trackGoals
              ? `High-protein ${selectedMealType.toLowerCase()} for you`
              : `${selectedMealType} ideas for today`}
          </h2>
          <div className="chip-group">
            {MEAL_TYPES.map((type) => (
              <button
                key={type}
                type="button"
                className={`chip ${selectedMealType === type ? 'selected' : ''}`}
                style={{ padding: '6px 13px', fontSize: '0.82rem' }}
                onClick={() => setSelectedMealType(type)}
              >
                {type}
              </button>
            ))}
          </div>
        </div>

        {picksLoading ? (
          <div className="grid-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="skeleton" style={{ height: 220 }} />
            ))}
          </div>
        ) : (
          <div className="grid-3">
            {picks.map((meal, idx) => {
              const totalMins = (meal.prepMinutes || 0) + (meal.cookMinutes || 0);
              const proteinShare = Math.round(((meal.macros?.protein || 0) / proTarget) * 100);
              return (
                <article key={`${meal.title}-${idx}`} className={`meal-card ${trackGoals ? 'fitness-meal-card' : ''}`}>
                  <div className="meal-card-body" style={{ padding: 18 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                      <span className="pill">
                        <Clock size={11} /> {totalMins} min
                      </span>
                      <span className="pill pill-green">{meal.matchPercent}% at home</span>
                    </div>

                    <div>
                      <h3 className="meal-title" style={{ fontSize: '1.12rem' }}>{meal.title}</h3>
                      <p className="meal-subtitle" style={{ fontSize: '0.82rem' }}>{meal.subtitle}</p>
                    </div>

                    {trackGoals ? (
                      <div className="fitness-meal-macros">
                        <div className="fm-pill main">
                          <strong>{meal.macros?.protein || 0}g</strong> protein
                          <span style={{ opacity: 0.75, marginLeft: 4 }}>({proteinShare}%)</span>
                        </div>
                        <div className="fm-pill">
                          <strong>{meal.macros?.calories || 0}</strong> kcal
                        </div>
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginTop: 'auto' }}>
                        {(meal.ingredients || []).filter((i) => i.inPantry).slice(0, 4).map((ing, ii) => (
                          <span key={ii} className="pill" style={{ fontSize: '0.7rem' }}>
                            <Check size={10} color="var(--primary)" /> {ing.name}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="meal-card-footer" style={{ padding: '11px 16px' }}>
                    <button className="btn btn-primary btn-sm" onClick={() => onViewMeal(meal)}>
                      {t('viewRecipe')}
                    </button>
                    <div style={{ display: 'flex', gap: 5 }}>
                      {trackGoals && (
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => onCookMeal(meal, true)}
                        >
                          Log
                        </button>
                      )}
                      <button
                        className="btn btn-ghost btn-icon"
                        style={{ width: 30, height: 30 }}
                        title="Save recipe"
                        onClick={() => onSaveMeal(meal)}
                      >
                        <Bookmark size={14} />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* ========== KITCHEN ASSISTANT + USE SOON ========== */}
      <div className="home-layout">
        <section className="card chat-card" style={{ minHeight: 330 }}>
          <div className="chat-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div className="chat-icon-box">
                <MessageSquare size={16} />
              </div>
              <div>
                <h2 className="card-title" style={{ fontSize: '1.02rem' }}>{t('chatTitle')}</h2>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{t('chatSub')}</p>
              </div>
            </div>
          </div>

          <div className="chat-messages" style={{ maxHeight: 240 }}>
            {messages.map((msg, idx) => (
              <div key={idx} className={`chat-bubble-row ${msg.role}`}>
                <div className={`chat-bubble ${msg.role}`}>
                  <p>{msg.text}</p>
                  {msg.meals?.length > 0 && (
                    <div className="chat-meal-list">
                      {msg.meals.map((m, mi) => (
                        <button
                          key={mi}
                          type="button"
                          className="chat-meal-item"
                          onClick={() => onViewMeal(m)}
                        >
                          <div style={{ textAlign: 'left' }}>
                            <div style={{ fontWeight: 600, fontSize: '0.86rem', color: 'var(--text)' }}>
                              {m.title}
                            </div>
                            <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)', marginTop: 2 }}>
                              {(m.prepMinutes || 0) + (m.cookMinutes || 0)} min · {m.matchPercent}% match
                              {trackGoals && ` · ${m.macros?.protein || 0}g protein`}
                            </div>
                          </div>
                          <ArrowRight size={14} color="var(--primary)" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {sending && (
              <div className="chat-bubble-row bot">
                <div className="chat-bubble bot" style={{ color: 'var(--text-muted)' }}>
                  Thinking...
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>

          <div className="chat-quick-row">
            {[
              'Surprise me',
              'Something quick & light',
              'Something spicy',
              trackGoals ? 'High protein idea' : 'Something comforting',
              'What is expiring soon?',
            ].map((chip) => (
              <button
                key={chip}
                type="button"
                className="chat-chip"
                onClick={() => sendMessage(chip)}
              >
                {chip}
              </button>
            ))}
          </div>

          <form
            className="chat-input-bar"
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
          >
            <input
              type="text"
              className="input"
              placeholder={t('chatPlaceholder')}
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
            <button type="submit" className="btn btn-primary" disabled={sending || !input.trim()}>
              <Send size={15} />
              <span className="hide-xs">{t('send')}</span>
            </button>
          </form>
        </section>

        <div className="card">
          <div className="card-header" style={{ marginBottom: 10 }}>
            <h2 className="card-title" style={{ fontSize: '1.02rem' }}>{t('useSoon')}</h2>
            <button className="btn btn-ghost btn-sm" onClick={() => onNavigate('kitchen')}>
              {t('navPantry')}
            </button>
          </div>
          {expiringSoon.length === 0 ? (
            <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>{t('noExpiring')}</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {expiringSoon.slice(0, 5).map((item) => {
                const meta = getFreshnessMeta(item.daysLeft);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => sendMessage(`What can I make with ${item.name}?`)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 8,
                      padding: '9px 11px',
                      borderRadius: 10,
                      background: 'var(--bg)',
                      border: '1px solid var(--border)',
                      fontSize: '0.86rem',
                      cursor: 'pointer',
                      width: '100%',
                      textAlign: 'left',
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 600, color: 'var(--text)' }}>{item.name}</div>
                      <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
                        {item.quantity} {item.unit}
                      </div>
                    </div>
                    <span className={`pill ${meta.tone === 'danger' ? 'pill-danger' : 'pill-warning'}`}>
                      {meta.label}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
