import { useState, useEffect, useCallback } from 'react';
import { api, getStoredToken, setStoredToken } from './api/client';
import { getTodayIso } from './utils/helpers';
import Layout from './components/Layout';
import MealModal from './components/MealModal';
import FitnessSetupModal from './components/FitnessSetupModal';
import ToastContainer from './components/Toast';
import AuthPage from './pages/AuthPage';
import Dashboard from './pages/Dashboard';
import Pantry from './pages/Pantry';
import Saved from './pages/Saved';
import Profile from './pages/Profile';

const LANG_KEY = 'pantryai_lang';

export default function App() {
  const [authChecking, setAuthChecking] = useState(true);
  const [user, setUser] = useState(null);
  const [language, setLanguage] = useState(() => {
    try {
      return localStorage.getItem(LANG_KEY) || 'en';
    } catch {
      return 'en';
    }
  });

  const [activeTab, setActiveTab] = useState('home');
  const [dashboard, setDashboard] = useState(null);
  const [profile, setProfile] = useState(null);
  const [pantry, setPantry] = useState([]);
  const [savedMeals, setSavedMeals] = useState([]);
  const [modalMeal, setModalMeal] = useState(null);
  const [fitnessModalOpen, setFitnessModalOpen] = useState(false);
  const [toasts, setToasts] = useState([]);

  const toast = useCallback((message, type = 'info') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2800);
  }, []);

  // Shift subtle visual theme when user is in Fitness Mode!
  useEffect(() => {
    if (profile?.trackGoals) {
      document.body.classList.add('fitness-mode');
    } else {
      document.body.classList.remove('fitness-mode');
    }
    return () => document.body.classList.remove('fitness-mode');
  }, [profile?.trackGoals]);

  const handleLanguageChange = useCallback(async (nextLang) => {
    setLanguage(nextLang);
    try {
      localStorage.setItem(LANG_KEY, nextLang);
    } catch {
      // ignore
    }
    if (getStoredToken()) {
      api.updateProfile({ language: nextLang }).catch(() => {});
    }
  }, []);

  const handleLogout = useCallback((msg) => {
    setStoredToken('');
    setUser(null);
    setDashboard(null);
    setProfile(null);
    setPantry([]);
    setSavedMeals([]);
    setActiveTab('home');
    document.body.classList.remove('fitness-mode');
    if (msg) toast(msg, 'info');
  }, [toast]);

  const refreshAll = useCallback(async () => {
    try {
      const today = getTodayIso();
      const [dash, prof, pant, sv] = await Promise.all([
        api.getDashboard(today),
        api.getProfile(),
        api.getPantry(),
        api.getSaved(),
      ]);
      setDashboard(dash);
      setProfile(prof);
      setPantry(pant);
      setSavedMeals(sv);
    } catch (err) {
      if (err.status === 401) {
        handleLogout('Please sign in again.');
      } else {
        toast(err.message, 'error');
      }
    }
  }, [toast, handleLogout]);

  useEffect(() => {
    async function checkAuth() {
      if (!getStoredToken()) {
        setAuthChecking(false);
        return;
      }
      try {
        const res = await api.getMe();
        setUser(res.user);
      } catch {
        setStoredToken('');
        setUser(null);
      } finally {
        setAuthChecking(false);
      }
    }
    checkAuth();
  }, []);

  useEffect(() => {
    if (user) refreshAll();
  }, [user, refreshAll]);

  function handleAuthSuccess(token, nextUser) {
    setStoredToken(token);
    setUser(nextUser);
    setActiveTab('home');
  }

  async function handleSaveProfile(updated) {
    try {
      await api.updateProfile(updated);
      await refreshAll();
      toast('Saved', 'success');
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  async function handleSaveProfilePatch(patch) {
    try {
      await api.updateProfile(patch);
      await refreshAll();
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  async function handleEnableFitness(payload) {
    try {
      await api.updateProfile(payload);
      await refreshAll();
      toast('Fitness Mode enabled — targets calculated!', 'success');
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  async function handleDisableFitness() {
    await handleSaveProfilePatch({ trackGoals: false });
    toast('Switched back to Everyday Mode', 'info');
  }

  async function handleAddPantry(item) {
    try {
      await api.addPantryItem(item);
      await refreshAll();
      toast(`Added ${item.name}`, 'success');
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  async function handleUpdatePantry(id, patch) {
    try {
      await api.updatePantryItem(id, patch);
      await refreshAll();
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  async function handleDeletePantry(id) {
    try {
      await api.deletePantryItem(id);
      await refreshAll();
      toast('Removed', 'info');
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  async function handleSaveMeal(meal) {
    try {
      await api.saveMeal(meal);
      await refreshAll();
      toast('Recipe saved', 'success');
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  async function handleRemoveSaved(id) {
    try {
      await api.deleteSaved(id);
      await refreshAll();
      toast('Removed', 'info');
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  async function handleCookMeal(meal, deductPantry = true) {
    try {
      const log = await api.cookMeal({
        meal,
        date: getTodayIso(),
        deductPantry,
      });
      await refreshAll();
      const extra = profile?.trackGoals
        ? ` (+${log.protein}g protein, ${log.calories} kcal)`
        : '';
      toast(`Logged "${meal.title}"${extra}`, 'success');
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  if (authChecking) {
    return (
      <div className="empty-state" style={{ minHeight: '100vh', justifyContent: 'center' }}>
        <div className="spinner dark" />
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <AuthPage
          language={language}
          onLanguageChange={handleLanguageChange}
          onAuthSuccess={handleAuthSuccess}
        />
        <ToastContainer toasts={toasts} />
      </>
    );
  }

  const expiringCount = pantry.filter((i) => i.daysLeft <= 3 && Number(i.quantity) > 0).length;

  return (
    <Layout
      activeTab={activeTab}
      onTabChange={setActiveTab}
      expiringCount={expiringCount}
      user={user}
      language={language}
      onLanguageChange={handleLanguageChange}
      onLogout={() => handleLogout('Signed out')}
    >
      {activeTab === 'home' && (
        <Dashboard
          data={dashboard}
          profile={profile}
          language={language}
          onNavigate={setActiveTab}
          onViewMeal={setModalMeal}
          onSaveMeal={handleSaveMeal}
          onCookMeal={handleCookMeal}
          onOpenFitnessSetup={() => setFitnessModalOpen(true)}
          onDisableFitnessMode={handleDisableFitness}
          onSaveProfilePatch={handleSaveProfilePatch}
          onRefresh={refreshAll}
          onToast={toast}
        />
      )}

      {activeTab === 'kitchen' && (
        <Pantry
          items={pantry}
          region={profile?.region || 'India'}
          language={language}
          onAdd={handleAddPantry}
          onUpdate={handleUpdatePantry}
          onDelete={handleDeletePantry}
        />
      )}

      {activeTab === 'saved' && (
        <Saved
          savedMeals={savedMeals}
          recentLogs={dashboard?.recentLogs || []}
          language={language}
          trackGoals={Boolean(profile?.trackGoals)}
          onViewMeal={setModalMeal}
          onRemoveSaved={handleRemoveSaved}
          onGoHome={() => setActiveTab('home')}
        />
      )}

      {activeTab === 'settings' && (
        <Profile
          profile={profile}
          language={language}
          onSave={handleSaveProfile}
        />
      )}

      {modalMeal && (
        <MealModal
          meal={modalMeal}
          trackGoals={Boolean(profile?.trackGoals)}
          onClose={() => setModalMeal(null)}
          onCook={handleCookMeal}
          onSave={handleSaveMeal}
        />
      )}

      {fitnessModalOpen && (
        <FitnessSetupModal
          profile={profile}
          onClose={() => setFitnessModalOpen(false)}
          onSave={handleEnableFitness}
        />
      )}

      <ToastContainer toasts={toasts} />
    </Layout>
  );
}
