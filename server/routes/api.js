const express = require('express');
const router = express.Router();
const { getDbMode } = require('../config/db');
const store = require('../services/storeService');
const { requireAuth } = require('../middleware/auth');
const { getAiMode, getDaysUntilExpiry, generateMealRecommendations } = require('../services/aiMealService');
const { handleKitchenChat } = require('../services/chatService');

// Public health & engine status
router.get('/status', (req, res) => {
  res.json({
    ok: true,
    dbMode: getDbMode(),
    aiMode: getAiMode(),
    timestamp: new Date().toISOString(),
  });
});

// Protect all user-specific routes below
router.use(requireAuth);

// Aggregated dashboard summary
router.get('/dashboard', async (req, res, next) => {
  try {
    const userId = req.user.id;
    const today = req.query.date || new Date().toISOString().split('T')[0];
    const [profile, pantry, todayPlans, allPlans, logs, savedMeals] = await Promise.all([
      store.getProfile(userId, req.user.name),
      store.listPantry(userId),
      store.listMealPlans(userId, today),
      store.listMealPlans(userId),
      store.listCookedLogs(userId),
      store.listSavedMeals(userId),
    ]);

    const todayLogs = logs.filter((l) => l.date === today);
    const consumed = todayLogs.reduce(
      (acc, l) => ({
        calories: acc.calories + Number(l.calories || 0),
        protein: acc.protein + Number(l.protein || 0),
        carbs: acc.carbs + Number(l.carbs || 0),
        fat: acc.fat + Number(l.fat || 0),
      }),
      { calories: 0, protein: 0, carbs: 0, fat: 0 }
    );

    const plannedTotals = todayPlans.reduce(
      (acc, p) => ({
        calories: acc.calories + Number(p.meal?.macros?.calories || 0),
        protein: acc.protein + Number(p.meal?.macros?.protein || 0),
      }),
      { calories: 0, protein: 0 }
    );

    const expiringSoon = pantry
      .filter((item) => Number(item.quantity) > 0)
      .map((item) => ({ ...item, daysLeft: getDaysUntilExpiry(item.expiryDate) }))
      .filter((item) => item.daysLeft <= 3)
      .sort((a, b) => a.daysLeft - b.daysLeft);

    const totalWasteSavedGrams = logs.reduce((sum, l) => sum + Number(l.wasteSavedGrams || 0), 0);

    res.json({
      date: today,
      profile,
      consumed,
      plannedTotals,
      expiringSoon,
      todayPlans,
      pantryCount: pantry.filter((i) => Number(i.quantity) > 0).length,
      savedCount: savedMeals.length,
      totalPlannedCount: allPlans.filter((p) => p.status === 'planned').length,
      totalWasteSavedGrams,
      recentLogs: logs.slice(0, 5),
      dbMode: getDbMode(),
      aiMode: getAiMode(),
    });
  } catch (err) {
    next(err);
  }
});

// Profile & Goals
router.get('/profile', async (req, res, next) => {
  try {
    res.json(await store.getProfile(req.user.id, req.user.name));
  } catch (err) {
    next(err);
  }
});

router.put('/profile', async (req, res, next) => {
  try {
    res.json(await store.updateProfile(req.user.id, req.body || {}));
  } catch (err) {
    next(err);
  }
});

// Pantry CRUD
router.get('/pantry', async (req, res, next) => {
  try {
    const items = await store.listPantry(req.user.id);
    res.json(items.map((i) => ({ ...i, daysLeft: getDaysUntilExpiry(i.expiryDate) })));
  } catch (err) {
    next(err);
  }
});

router.post('/pantry', async (req, res, next) => {
  try {
    if (!req.body?.name || !String(req.body.name).trim()) {
      return res.status(400).json({ error: 'Ingredient name is required.' });
    }
    const created = await store.addPantryItem(req.user.id, req.body);
    res.status(201).json({ ...created, daysLeft: getDaysUntilExpiry(created.expiryDate) });
  } catch (err) {
    next(err);
  }
});

router.put('/pantry/:id', async (req, res, next) => {
  try {
    const updated = await store.updatePantryItem(req.user.id, req.params.id, req.body || {});
    if (!updated) return res.status(404).json({ error: 'Pantry item not found.' });
    res.json({ ...updated, daysLeft: getDaysUntilExpiry(updated.expiryDate) });
  } catch (err) {
    next(err);
  }
});

router.delete('/pantry/:id', async (req, res, next) => {
  try {
    const ok = await store.deletePantryItem(req.user.id, req.params.id);
    if (!ok) return res.status(404).json({ error: 'Pantry item not found.' });
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});

router.post('/pantry/reset', async (req, res, next) => {
  try {
    const result = await store.resetDemoData(req.user.id, req.user.name);
    res.json({ reset: true, pantryCount: result.pantry.length });
  } catch (err) {
    next(err);
  }
});

// AI Meal Recommendation Engine
router.post('/meals/generate', async (req, res, next) => {
  try {
    const [pantry, profile] = await Promise.all([
      store.listPantry(req.user.id),
      store.getProfile(req.user.id, req.user.name),
    ]);
    const {
      mealType = 'Lunch',
      cuisine = 'Any',
      count = 4,
      prioritizeExpiring = true,
      fitnessGoal,
      dietaryPreference,
      notes = '',
    } = req.body || {};

    const effectiveProfile = {
      ...profile,
      fitnessGoal: fitnessGoal || profile.fitnessGoal,
      dietaryPreference: dietaryPreference || profile.dietaryPreference,
    };

    const result = await generateMealRecommendations({
      pantry,
      profile: effectiveProfile,
      mealType,
      cuisine,
      count,
      prioritizeExpiring,
      notes,
    });

    res.json(result);
  } catch (err) {
    next(err);
  }
});

// Conversational Kitchen Assistant on Home page
router.post('/chat', async (req, res, next) => {
  try {
    const { message = '', language = 'en', excludeTitles = [] } = req.body || {};
    if (!String(message).trim()) {
      return res.status(400).json({ error: 'Please type a message.' });
    }
    const result = await handleKitchenChat({
      userId: req.user.id,
      userName: req.user.name,
      message,
      language,
      excludeTitles: Array.isArray(excludeTitles) ? excludeTitles : [],
    });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

// Log cooked meal + optionally deduct pantry ingredients
router.post('/meals/cook', async (req, res, next) => {
  try {
    const { meal, date, deductPantry = true, planId = null } = req.body || {};
    if (!meal || !meal.title) {
      return res.status(400).json({ error: 'Meal object with title is required.' });
    }
    const log = await store.logCookedMeal(req.user.id, { meal, date, deductPantry, planId });
    res.status(201).json(log);
  } catch (err) {
    next(err);
  }
});

// Meal Planner
router.get('/plans', async (req, res, next) => {
  try {
    res.json(await store.listMealPlans(req.user.id, req.query.date));
  } catch (err) {
    next(err);
  }
});

router.post('/plans', async (req, res, next) => {
  try {
    const { date, slot, meal } = req.body || {};
    if (!date || !slot || !meal?.title) {
      return res.status(400).json({ error: 'date, slot, and meal are required.' });
    }
    const created = await store.addMealPlan(req.user.id, { date, slot, meal });
    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});

router.patch('/plans/:id', async (req, res, next) => {
  try {
    const updated = await store.updateMealPlanStatus(
      req.user.id,
      req.params.id,
      req.body?.status || 'planned'
    );
    if (!updated) return res.status(404).json({ error: 'Meal plan not found.' });
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

router.delete('/plans/:id', async (req, res, next) => {
  try {
    const ok = await store.deleteMealPlan(req.user.id, req.params.id);
    if (!ok) return res.status(404).json({ error: 'Meal plan not found.' });
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});

// Saved Meals
router.get('/saved', async (req, res, next) => {
  try {
    res.json(await store.listSavedMeals(req.user.id));
  } catch (err) {
    next(err);
  }
});

router.post('/saved', async (req, res, next) => {
  try {
    if (!req.body?.title) {
      return res.status(400).json({ error: 'Meal title is required.' });
    }
    res.status(201).json(await store.saveMeal(req.user.id, req.body));
  } catch (err) {
    next(err);
  }
});

router.delete('/saved/:id', async (req, res, next) => {
  try {
    const ok = await store.deleteSavedMeal(req.user.id, req.params.id);
    if (!ok) return res.status(404).json({ error: 'Saved meal not found.' });
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});

// Logs
router.get('/logs', async (req, res, next) => {
  try {
    res.json(await store.listCookedLogs(req.user.id));
  } catch (err) {
    next(err);
  }
});

// Smart Shopping List from planned meals
router.get('/shopping-list', async (req, res, next) => {
  try {
    const [plans, pantry] = await Promise.all([
      store.listMealPlans(req.user.id),
      store.listPantry(req.user.id),
    ]);
    const pantryNames = new Set(
      pantry.filter((i) => Number(i.quantity) > 0).map((i) => i.name.toLowerCase())
    );
    const missingMap = new Map();

    for (const plan of plans) {
      if (plan.status === 'cooked') continue;
      for (const ing of plan.meal?.ingredients || []) {
        const lower = String(ing.name || '').toLowerCase();
        const inStock =
          pantryNames.has(lower) ||
          Array.from(pantryNames).some((pn) => pn.includes(lower) || lower.includes(pn));
        if (!inStock) {
          if (!missingMap.has(lower)) {
            missingMap.set(lower, {
              name: ing.name,
              amounts: [ing.amount],
              forMeals: [plan.meal.title],
            });
          } else {
            const entry = missingMap.get(lower);
            if (!entry.amounts.includes(ing.amount)) entry.amounts.push(ing.amount);
            if (!entry.forMeals.includes(plan.meal.title)) entry.forMeals.push(plan.meal.title);
          }
        }
      }
    }

    res.json(Array.from(missingMap.values()));
  } catch (err) {
    next(err);
  }
});

module.exports = router;
