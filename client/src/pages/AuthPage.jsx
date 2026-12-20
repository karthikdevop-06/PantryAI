import { useState } from 'react';
import { UtensilsCrossed, Globe } from 'lucide-react';
import { api } from '../api/client';
import { LANGUAGES, useT } from '../i18n/translations';

export default function AuthPage({ language, onLanguageChange, onAuthSuccess }) {
  const t = useT(language);
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res =
        mode === 'login'
          ? await api.login({ email, password })
          : await api.register({ name, email, password });
      onAuthSuccess(res.token, res.user);
    } catch (err) {
      setError(err.message || 'Could not sign in. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  async function handleDemo() {
    setError('');
    setDemoLoading(true);
    try {
      const res = await api.demoLogin();
      onAuthSuccess(res.token, res.user);
    } catch (err) {
      setError(err.message || 'Could not open demo account.');
    } finally {
      setDemoLoading(false);
    }
  }

  return (
    <div className="auth-clean-shell">
      <header className="auth-topbar">
        <div className="brand" style={{ padding: 0 }}>
          <div className="brand-mark-clean">
            <UtensilsCrossed size={17} />
          </div>
          <span className="brand-title" style={{ fontSize: '1.15rem' }}>PantryAI</span>
        </div>

        <div className="lang-select-wrap">
          <Globe size={14} color="var(--text-muted)" />
          <select
            aria-label="Language"
            className="lang-select"
            value={language}
            onChange={(e) => onLanguageChange(e.target.value)}
          >
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>
                {l.label}
              </option>
            ))}
          </select>
        </div>
      </header>

      <div className="auth-clean-grid">
        <div className="auth-intro">
          <h1 className="auth-clean-title">{t('authHeadline')}</h1>
          <p className="auth-clean-sub">{t('authSub')}</p>
          <ul className="auth-plain-list">
            <li>Save the ingredients you already have at home</li>
            <li>Optional protein & calorie tracking — only if you want it</li>
            <li>Ask the built-in kitchen assistant in plain language</li>
            <li>Simple step-by-step instructions with cooking timers</li>
          </ul>
        </div>

        <div className="auth-card">
          <div className="auth-tabs">
            <button
              type="button"
              className={`auth-tab ${mode === 'login' ? 'active' : ''}`}
              onClick={() => {
                setMode('login');
                setError('');
              }}
            >
              {t('signIn')}
            </button>
            <button
              type="button"
              className={`auth-tab ${mode === 'register' ? 'active' : ''}`}
              onClick={() => {
                setMode('register');
                setError('');
              }}
            >
              {t('createAccount')}
            </button>
          </div>

          <h2 className="page-title" style={{ fontSize: '1.5rem' }}>
            {mode === 'login' ? t('welcomeBack') : t('createAccount')}
          </h2>
          <p className="page-subtitle" style={{ fontSize: '0.88rem', marginBottom: 18 }}>
            {mode === 'login' ? t('signInSub') : t('createSub')}
          </p>

          {error && <div className="auth-error">{error}</div>}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
            {mode === 'register' && (
              <div className="field">
                <label>{t('yourName')}</label>
                <input
                  type="text"
                  className="input"
                  placeholder="Karthik"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  autoFocus
                />
              </div>
            )}

            <div className="field">
              <label>{t('email')}</label>
              <input
                type="email"
                className="input"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoFocus={mode === 'login'}
              />
            </div>

            <div className="field">
              <label>{t('password')}</label>
              <input
                type="password"
                className="input"
                placeholder={mode === 'register' ? 'At least 6 characters' : 'Your password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={mode === 'register' ? 6 : 1}
                required
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: '100%', padding: '11px 16px', marginTop: 4 }}
              disabled={loading || demoLoading}
            >
              {loading ? <span className="spinner" /> : mode === 'login' ? t('signIn') : t('createAccount')}
            </button>
          </form>

          <div className="auth-divider">
            <span>{t('orWord')}</span>
          </div>

          <button
            type="button"
            className="btn btn-secondary"
            style={{ width: '100%', padding: '10px 16px' }}
            onClick={handleDemo}
            disabled={loading || demoLoading}
          >
            {demoLoading ? <span className="spinner dark" /> : t('demoBtn')}
          </button>
        </div>
      </div>
    </div>
  );
}
