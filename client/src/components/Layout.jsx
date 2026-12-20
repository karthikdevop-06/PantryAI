import { useState, useRef, useEffect } from 'react';
import {
  Home,
  Refrigerator,
  Bookmark,
  UtensilsCrossed,
  Settings,
  LogOut,
  Globe,
  ChevronDown,
} from 'lucide-react';
import { LANGUAGES, useT } from '../i18n/translations';

export default function Layout({
  activeTab,
  onTabChange,
  expiringCount,
  user,
  language,
  onLanguageChange,
  onLogout,
  children,
}) {
  const t = useT(language);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  // Just 3 crystal-clear tabs so any normal user understands immediately
  const NAV_ITEMS = [
    { id: 'home', label: t('navHome'), icon: Home },
    { id: 'kitchen', label: t('navPantry'), icon: Refrigerator },
    { id: 'saved', label: t('savedRecipes'), icon: Bookmark },
  ];

  useEffect(() => {
    function handleClick(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const initials = (user?.name || 'U')
    .split(' ')
    .map((s) => s[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  return (
    <div className="topnav-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <button className="brand-btn" onClick={() => onTabChange('home')}>
            <div className="brand-mark-clean">
              <UtensilsCrossed size={17} />
            </div>
            <span className="brand-title" style={{ fontSize: '1.12rem' }}>PantryAI</span>
          </button>

          <nav className="desktop-nav">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const showBadge = item.id === 'kitchen' && expiringCount > 0;
              return (
                <button
                  key={item.id}
                  className={`topnav-btn ${activeTab === item.id ? 'active' : ''}`}
                  onClick={() => onTabChange(item.id)}
                >
                  <Icon size={15} />
                  <span>{item.label}</span>
                  {showBadge && <span className="count-dot">{expiringCount}</span>}
                </button>
              );
            })}
          </nav>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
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

            <div className="profile-menu-wrap" ref={menuRef}>
              <button
                className="avatar-trigger"
                onClick={() => setMenuOpen((o) => !o)}
                aria-label="Account menu"
              >
                <span className="avatar-circle">{initials}</span>
                <span className="avatar-name">{user?.name?.split(' ')[0] || 'Account'}</span>
                <ChevronDown size={14} color="var(--text-muted)" />
              </button>

              {menuOpen && (
                <div className="profile-dropdown">
                  <div className="profile-drop-head">
                    <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{user?.name}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      {user?.email}
                    </div>
                  </div>
                  <button
                    className="drop-item"
                    onClick={() => {
                      onTabChange('settings');
                      setMenuOpen(false);
                    }}
                  >
                    <Settings size={15} /> {t('navGoals')}
                  </button>
                  <button
                    className="drop-item danger"
                    onClick={() => {
                      setMenuOpen(false);
                      onLogout();
                    }}
                  >
                    <LogOut size={15} /> {t('signOut')}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="main-area-top">{children}</main>

      <nav className="bottom-nav" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const showBadge = item.id === 'kitchen' && expiringCount > 0;
          return (
            <button
              key={item.id}
              className={`bottom-nav-btn ${activeTab === item.id ? 'active' : ''}`}
              onClick={() => onTabChange(item.id)}
            >
              <span style={{ position: 'relative', display: 'inline-flex' }}>
                <Icon size={19} />
                {showBadge && <span className="bottom-dot" />}
              </span>
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
