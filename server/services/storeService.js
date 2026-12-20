const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { getDbMode } = require('../config/db');
const User = require('../models/User');
const PantryItem = require('../models/PantryItem');
const UserProfile = require('../models/UserProfile');
const MealPlan = require('../models/MealPlan');
const SavedMeal = require('../models/SavedMeal');
const CookedLog = require('../models/CookedLog');
const {
  createSeedProfile,
  createSeedPantry,
  createSeedMealPlans,
  createSeedSavedMeals,
  createSeedCookedLogs,
} = require('../data/seedData');

const os = require('os');
const STORE_FILE = process.env.VERCEL
  ? path.join(os.tmpdir(), 'pantryai-store.json')
  : path.join(__dirname, '..', 'data', 'store.json');
const DEMO_EMAIL = 'demo@pantryai.app';
let memoryStoreCache = null;

function genId() {
  return crypto.randomBytes(8).toString('hex');
}

function nowIso() {
  return new Date().toISOString();
}

function normalizeDoc(doc) {
  if (!doc) return null;
  const plain = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
  plain.id = plain._id ? String(plain._id) : plain.id;
  delete plain._id;
  delete plain.__v;
  return plain;
}

function sanitizeUser(user) {
  if (!user) return null;
  const plain = normalizeDoc(user);
  return {
    id: plain.id,
    name: plain.name,
    email: plain.email,
    isDemo: Boolean(plain.isDemo),
    onboardingCompleted: Boolean(plain.onboardingCompleted),
    createdAt: plain.createdAt,
  };
}

function createEmptyJsonStore() {
  return {
    users: [],
    profiles: [],
    pantry: [],
    mealPlans: [],
    savedMeals: [],
    cookedLogs: [],
  };
}

function readJsonStore() {
  if (memoryStoreCache) return memoryStoreCache;
  if (!fs.existsSync(STORE_FILE)) {
    const initial = createEmptyJsonStore();
    memoryStoreCache = initial;
    try {
      fs.mkdirSync(path.dirname(STORE_FILE), { recursive: true });
      fs.writeFileSync(STORE_FILE, JSON.stringify(initial, null, 2), 'utf-8');
    } catch {
      // safe read-only fallback — stay in memory
    }
    return initial;
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(STORE_FILE, 'utf-8'));
    if (!Array.isArray(parsed.users) || !Array.isArray(parsed.profiles)) {
      const migrated = createEmptyJsonStore();
      memoryStoreCache = migrated;
      writeJsonStore(migrated);
      return migrated;
    }
    memoryStoreCache = parsed;
    return parsed;
  } catch {
    const initial = createEmptyJsonStore();
    memoryStoreCache = initial;
    return initial;
  }
}

function writeJsonStore(data) {
  memoryStoreCache = data;
  try {
    fs.mkdirSync(path.dirname(STORE_FILE), { recursive: true });
    fs.writeFileSync(STORE_FILE, JSON.stringify(data, null, 2), 'utf-8');
  } catch {
    // safe read-only fallback — keep updated memoryStoreCache
  }
}

// -------- Users & Auth --------
async function findUserByEmail(email) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (getDbMode() === 'mongodb') {
    const doc = await User.findOne({ email: cleanEmail });
    return normalizeDoc(doc);
  }
  return readJsonStore().users.find((u) => u.email === cleanEmail) || null;
}

async function findUserById(id) {
  if (getDbMode() === 'mongodb') {
    const doc = await User.findById(id).catch(() => null);
    return normalizeDoc(doc);
  }
  return readJsonStore().users.find((u) => u.id === id) || null;
}

async function createUser({ name, email, passwordHash, isDemo = false, onboardingCompleted = false }) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  const payload = {
    name: String(name || 'Chef').trim(),
    email: cleanEmail,
    passwordHash,
    isDemo,
    onboardingCompleted,
  };

  if (getDbMode() === 'mongodb') {
    const doc = await User.create(payload);
    return normalizeDoc(doc);
  }
  const store = readJsonStore();
  const created = { id: genId(), ...payload, createdAt: nowIso(), updatedAt: nowIso() };
  store.users.push(created);
  writeJsonStore(store);
  return created;
}

async function markOnboardingComplete(userId, completed = true) {
  if (getDbMode() === 'mongodb') {
    const doc = await User.findByIdAndUpdate(
      userId,
      { $set: { onboardingCompleted: completed } },
      { new: true }
    );
    return normalizeDoc(doc);
  }
  const store = readJsonStore();
  const idx = store.users.findIndex((u) => u.id === userId);
  if (idx === -1) return null;
  store.users[idx] = { ...store.users[idx], onboardingCompleted: completed, updatedAt: nowIso() };
  writeJsonStore(store);
  return store.users[idx];
}

async function seedUserStarterData(userId, name, includeFullDemo = false) {
  if (getDbMode() === 'mongodb') {
    const existingProfile = await UserProfile.findOne({ userId });
    if (!existingProfile) {
      await UserProfile.create(createSeedProfile(userId, name, includeFullDemo));
    }
    const pantryCount = await PantryItem.countDocuments({ userId });
    if (pantryCount === 0) {
      const items = includeFullDemo ? createSeedPantry(userId) : createSeedPantry(userId).slice(0, 10);
      await PantryItem.insertMany(items);
    }
    if (includeFullDemo) {
      if ((await SavedMeal.countDocuments({ userId })) === 0) {
        await SavedMeal.insertMany(createSeedSavedMeals(userId));
      }
      if ((await MealPlan.countDocuments({ userId })) === 0) {
        await MealPlan.insertMany(createSeedMealPlans(userId));
      }
      if ((await CookedLog.countDocuments({ userId })) === 0) {
        await CookedLog.insertMany(createSeedCookedLogs(userId));
      }
    }
  } else {
    const store = readJsonStore();
    const ts = nowIso();
    if (!store.profiles.some((p) => p.userId === userId)) {
      store.profiles.push({ id: genId(), ...createSeedProfile(userId, name, includeFullDemo), createdAt: ts, updatedAt: ts });
    }
    if (!store.pantry.some((p) => p.userId === userId)) {
      const items = includeFullDemo ? createSeedPantry(userId) : createSeedPantry(userId).slice(0, 10);
      for (const item of items) {
        store.pantry.push({ id: genId(), ...item, createdAt: ts, updatedAt: ts });
      }
    }
    if (includeFullDemo) {
      if (!store.savedMeals.some((m) => m.userId === userId)) {
        for (const m of createSeedSavedMeals(userId)) {
          store.savedMeals.push({ id: genId(), ...m, createdAt: ts, updatedAt: ts });
        }
      }
      if (!store.mealPlans.some((p) => p.userId === userId)) {
        for (const p of createSeedMealPlans(userId)) {
          store.mealPlans.push({ id: genId(), ...p, createdAt: ts, updatedAt: ts });
        }
      }
      if (!store.cookedLogs.some((l) => l.userId === userId)) {
        for (const l of createSeedCookedLogs(userId)) {
          store.cookedLogs.push({ id: genId(), ...l, createdAt: ts, updatedAt: ts });
        }
      }
    }
    writeJsonStore(store);
  }
}

async function getOrCreateDemoUser() {
  let demo = await findUserByEmail(DEMO_EMAIL);
  if (!demo) {
    const passwordHash = await bcrypt.hash('demo1234', 10);
    demo = await createUser({
      name: 'Demo Chef',
      email: DEMO_EMAIL,
      passwordHash,
      isDemo: true,
      onboardingCompleted: true,
    });
  }
  await seedUserStarterData(demo.id, demo.name, true);
  return demo;
}

// Ensure demo account exists on server boot
async function seedIfEmpty() {
  await getOrCreateDemoUser();
}

// -------- Profile (scoped by userId) --------
async function getProfile(userId, fallbackName = 'Chef') {
  if (getDbMode() === 'mongodb') {
    let profile = await UserProfile.findOne({ userId });
    if (!profile) profile = await UserProfile.create(createSeedProfile(userId, fallbackName));
    return normalizeDoc(profile);
  }
  const store = readJsonStore();
  let profile = store.profiles.find((p) => p.userId === userId);
  if (!profile) {
    profile = { id: genId(), ...createSeedProfile(userId, fallbackName), createdAt: nowIso(), updatedAt: nowIso() };
    store.profiles.push(profile);
    writeJsonStore(store);
  }
  return profile;
}

const { calculateFitnessTargets } = require('../utils/nutrition');

async function updateProfile(userId, payload) {
  const allowed = [
    'name',
    'trackGoals',
    'fitnessSetupDone',
    'weightKg',
    'heightCm',
    'age',
    'gender',
    'activityLevel',
    'bmi',
    'bmiCategory',
    'tdee',
    'language',
    'region',
    'fitnessGoal',
    'dailyCalories',
    'dailyProtein',
    'dailyCarbs',
    'dailyFat',
    'dietaryPreference',
    'preferredCuisines',
    'allergies',
    'maxPrepMinutes',
    'skillLevel',
  ];
  const update = {};
  for (const key of allowed) {
    if (payload[key] !== undefined) update[key] = payload[key];
  }

  // Recompute real BMI, TDEE & macros whenever body stats are supplied
  if (
    payload.weightKg !== undefined ||
    payload.heightCm !== undefined ||
    payload.age !== undefined ||
    payload.gender !== undefined ||
    payload.activityLevel !== undefined
  ) {
    const existing = await getProfile(userId);
    const calc = calculateFitnessTargets({
      weightKg: update.weightKg ?? existing.weightKg ?? 70,
      heightCm: update.heightCm ?? existing.heightCm ?? 172,
      age: update.age ?? existing.age ?? 24,
      gender: update.gender ?? existing.gender ?? 'male',
      activityLevel: update.activityLevel ?? existing.activityLevel ?? 'moderate',
      fitnessGoal: update.fitnessGoal ?? existing.fitnessGoal ?? 'Muscle Gain',
    });
    Object.assign(update, {
      bmi: calc.bmi,
      bmiCategory: calc.bmiCategory,
      tdee: calc.tdee,
      dailyCalories: payload.dailyCalories ?? calc.dailyCalories,
      dailyProtein: payload.dailyProtein ?? calc.dailyProtein,
      dailyCarbs: payload.dailyCarbs ?? calc.dailyCarbs,
      dailyFat: payload.dailyFat ?? calc.dailyFat,
    });
  }

  if (getDbMode() === 'mongodb') {
    const doc = await UserProfile.findOneAndUpdate(
      { userId },
      { $set: update, $setOnInsert: { userId } },
      { new: true, upsert: true, runValidators: true }
    );
    if (update.name) {
      await User.findByIdAndUpdate(userId, { $set: { name: update.name } }).catch(() => {});
    }
    return normalizeDoc(doc);
  }

  const store = readJsonStore();
  const idx = store.profiles.findIndex((p) => p.userId === userId);
  if (idx === -1) {
    const created = { id: genId(), ...createSeedProfile(userId, update.name || 'Chef'), ...update, updatedAt: nowIso() };
    store.profiles.push(created);
    writeJsonStore(store);
    return created;
  }
  store.profiles[idx] = { ...store.profiles[idx], ...update, updatedAt: nowIso() };
  if (update.name) {
    const uIdx = store.users.findIndex((u) => u.id === userId);
    if (uIdx !== -1) store.users[uIdx].name = update.name;
  }
  writeJsonStore(store);
  return store.profiles[idx];
}

// -------- Pantry (scoped by userId) --------
async function listPantry(userId) {
  if (getDbMode() === 'mongodb') {
    const docs = await PantryItem.find({ userId }).sort({ expiryDate: 1, name: 1 });
    return docs.map(normalizeDoc);
  }
  return readJsonStore()
    .pantry.filter((i) => i.userId === userId)
    .sort((a, b) => {
      const ea = a.expiryDate || '9999-12-31';
      const eb = b.expiryDate || '9999-12-31';
      if (ea !== eb) return ea.localeCompare(eb);
      return a.name.localeCompare(b.name);
    });
}

async function addPantryItem(userId, payload) {
  const item = {
    userId,
    name: String(payload.name || '').trim(),
    quantity: Number(payload.quantity) >= 0 ? Number(payload.quantity) : 1,
    unit: String(payload.unit || 'pcs').trim(),
    category: payload.category || 'Other',
    expiryDate: payload.expiryDate || '',
    notes: String(payload.notes || '').trim(),
  };

  if (getDbMode() === 'mongodb') {
    const doc = await PantryItem.create(item);
    return normalizeDoc(doc);
  }
  const store = readJsonStore();
  const created = { id: genId(), ...item, createdAt: nowIso(), updatedAt: nowIso() };
  store.pantry.push(created);
  writeJsonStore(store);
  return created;
}

async function updatePantryItem(userId, id, payload) {
  const allowed = ['name', 'quantity', 'unit', 'category', 'expiryDate', 'notes'];
  const update = {};
  for (const key of allowed) {
    if (payload[key] !== undefined) update[key] = payload[key];
  }

  if (getDbMode() === 'mongodb') {
    const doc = await PantryItem.findOneAndUpdate({ _id: id, userId }, { $set: update }, { new: true });
    return normalizeDoc(doc);
  }
  const store = readJsonStore();
  const idx = store.pantry.findIndex((i) => i.id === id && i.userId === userId);
  if (idx === -1) return null;
  store.pantry[idx] = { ...store.pantry[idx], ...update, updatedAt: nowIso() };
  writeJsonStore(store);
  return store.pantry[idx];
}

async function deletePantryItem(userId, id) {
  if (getDbMode() === 'mongodb') {
    const res = await PantryItem.findOneAndDelete({ _id: id, userId });
    return Boolean(res);
  }
  const store = readJsonStore();
  const before = store.pantry.length;
  store.pantry = store.pantry.filter((i) => !(i.id === id && i.userId === userId));
  if (store.pantry.length === before) return false;
  writeJsonStore(store);
  return true;
}

async function resetDemoData(userId, name) {
  if (getDbMode() === 'mongodb') {
    await Promise.all([
      PantryItem.deleteMany({ userId }),
      MealPlan.deleteMany({ userId }),
      SavedMeal.deleteMany({ userId }),
      CookedLog.deleteMany({ userId }),
    ]);
    await seedUserStarterData(userId, name, true);
  } else {
    const store = readJsonStore();
    store.pantry = store.pantry.filter((i) => i.userId !== userId);
    store.mealPlans = store.mealPlans.filter((p) => p.userId !== userId);
    store.savedMeals = store.savedMeals.filter((m) => m.userId !== userId);
    store.cookedLogs = store.cookedLogs.filter((l) => l.userId !== userId);
    writeJsonStore(store);
    await seedUserStarterData(userId, name, true);
  }
  return {
    pantry: await listPantry(userId),
  };
}

// -------- Meal Plans (scoped by userId) --------
async function listMealPlans(userId, dateFilter) {
  if (getDbMode() === 'mongodb') {
    const query = dateFilter ? { userId, date: dateFilter } : { userId };
    const docs = await MealPlan.find(query).sort({ date: 1, slot: 1 });
    return docs.map(normalizeDoc);
  }
  const plans = readJsonStore().mealPlans.filter((p) => p.userId === userId);
  return dateFilter ? plans.filter((p) => p.date === dateFilter) : plans;
}

async function addMealPlan(userId, { date, slot, meal }) {
  const payload = { userId, date, slot, meal, status: 'planned', cookedAt: '' };
  if (getDbMode() === 'mongodb') {
    const doc = await MealPlan.create(payload);
    return normalizeDoc(doc);
  }
  const store = readJsonStore();
  const created = { id: genId(), ...payload, createdAt: nowIso(), updatedAt: nowIso() };
  store.mealPlans.push(created);
  writeJsonStore(store);
  return created;
}

async function updateMealPlanStatus(userId, id, status) {
  const cookedAt = status === 'cooked' ? nowIso() : '';
  if (getDbMode() === 'mongodb') {
    const doc = await MealPlan.findOneAndUpdate(
      { _id: id, userId },
      { $set: { status, cookedAt } },
      { new: true }
    );
    return normalizeDoc(doc);
  }
  const store = readJsonStore();
  const idx = store.mealPlans.findIndex((p) => p.id === id && p.userId === userId);
  if (idx === -1) return null;
  store.mealPlans[idx] = { ...store.mealPlans[idx], status, cookedAt, updatedAt: nowIso() };
  writeJsonStore(store);
  return store.mealPlans[idx];
}

async function deleteMealPlan(userId, id) {
  if (getDbMode() === 'mongodb') {
    const res = await MealPlan.findOneAndDelete({ _id: id, userId });
    return Boolean(res);
  }
  const store = readJsonStore();
  const before = store.mealPlans.length;
  store.mealPlans = store.mealPlans.filter((p) => !(p.id === id && p.userId === userId));
  if (store.mealPlans.length === before) return false;
  writeJsonStore(store);
  return true;
}

// -------- Saved Meals (scoped by userId) --------
async function listSavedMeals(userId) {
  if (getDbMode() === 'mongodb') {
    const docs = await SavedMeal.find({ userId }).sort({ createdAt: -1 });
    return docs.map(normalizeDoc);
  }
  return readJsonStore()
    .savedMeals.filter((m) => m.userId === userId)
    .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
}

async function saveMeal(userId, meal) {
  if (getDbMode() === 'mongodb') {
    const existing = await SavedMeal.findOne({ userId, title: meal.title });
    if (existing) return normalizeDoc(existing);
    const doc = await SavedMeal.create({ ...meal, userId, timesCooked: 0 });
    return normalizeDoc(doc);
  }
  const store = readJsonStore();
  const existing = store.savedMeals.find(
    (m) => m.userId === userId && m.title.toLowerCase() === String(meal.title || '').toLowerCase()
  );
  if (existing) return existing;
  const created = { id: genId(), ...meal, userId, timesCooked: 0, createdAt: nowIso(), updatedAt: nowIso() };
  store.savedMeals.unshift(created);
  writeJsonStore(store);
  return created;
}

async function deleteSavedMeal(userId, id) {
  if (getDbMode() === 'mongodb') {
    const res = await SavedMeal.findOneAndDelete({ _id: id, userId });
    return Boolean(res);
  }
  const store = readJsonStore();
  const before = store.savedMeals.length;
  store.savedMeals = store.savedMeals.filter((m) => !(m.id === id && m.userId === userId));
  if (store.savedMeals.length === before) return false;
  writeJsonStore(store);
  return true;
}

// -------- Cooked Logs & Pantry Deduction --------
async function listCookedLogs(userId) {
  if (getDbMode() === 'mongodb') {
    const docs = await CookedLog.find({ userId }).sort({ createdAt: -1 }).limit(100);
    return docs.map(normalizeDoc);
  }
  return readJsonStore()
    .cookedLogs.filter((l) => l.userId === userId)
    .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')))
    .slice(0, 100);
}

function parseAmountToNumber(amountStr) {
  if (!amountStr) return 0;
  const str = String(amountStr).toLowerCase().trim();
  const fracMatch = str.match(/^(\d+)\s*\/\s*(\d+)/);
  if (fracMatch) return Number(fracMatch[1]) / Number(fracMatch[2]);
  const numMatch = str.match(/(\d+(?:\.\d+)?)/);
  return numMatch ? Number(numMatch[1]) : 0;
}

function deductQuantityForItem(pantryItem, ingredientAmount) {
  const unit = String(pantryItem.unit || '').toLowerCase();
  const amtStr = String(ingredientAmount || '').toLowerCase();
  const parsed = parseAmountToNumber(amtStr);
  if (!parsed) return pantryItem.quantity;

  if ((unit === 'g' || unit === 'ml') && amtStr.includes('tbsp')) {
    return Math.max(0, Math.round((pantryItem.quantity - parsed * 15) * 10) / 10);
  }
  if ((unit === 'g' || unit === 'ml') && amtStr.includes('tsp')) {
    return Math.max(0, Math.round((pantryItem.quantity - parsed * 5) * 10) / 10);
  }
  if (unit === 'bulb' && amtStr.includes('clove')) {
    return Math.max(0, Math.round((pantryItem.quantity - parsed * 0.1) * 10) / 10);
  }
  if (amtStr.includes(unit) || (unit === 'pcs' && amtStr.includes('pc')) || (unit === 'slices' && amtStr.includes('slice'))) {
    return Math.max(0, Math.round((pantryItem.quantity - parsed) * 10) / 10);
  }
  return Math.max(0, Math.round((pantryItem.quantity - Math.min(pantryItem.quantity * 0.15, 1)) * 10) / 10);
}

async function logCookedMeal(userId, { meal, date, deductPantry = true, planId = null }) {
  const today = date || new Date().toISOString().split('T')[0];
  let deductedCount = 0;

  if (deductPantry && Array.isArray(meal.ingredients)) {
    const pantry = await listPantry(userId);
    for (const ing of meal.ingredients) {
      const ingName = String(ing.name || '').toLowerCase();
      const match = pantry.find(
        (p) =>
          p.name.toLowerCase() === ingName ||
          p.name.toLowerCase().includes(ingName) ||
          ingName.includes(p.name.toLowerCase())
      );
      if (match && match.quantity > 0) {
        const nextQty = deductQuantityForItem(match, ing.amount);
        if (nextQty !== match.quantity) {
          await updatePantryItem(userId, match.id, { quantity: nextQty });
          match.quantity = nextQty;
          deductedCount += 1;
        }
      }
    }
  }

  if (planId) {
    await updateMealPlanStatus(userId, planId, 'cooked');
  }

  const logEntry = {
    userId,
    date: today,
    title: meal.title,
    mealType: meal.mealType || 'Lunch',
    cuisine: meal.cuisine || 'Global',
    calories: Number(meal.macros?.calories || 0),
    protein: Number(meal.macros?.protein || 0),
    carbs: Number(meal.macros?.carbs || 0),
    fat: Number(meal.macros?.fat || 0),
    wasteSavedGrams: Number(meal.wasteSavedGrams || 0),
    deductedCount,
  };

  if (getDbMode() === 'mongodb') {
    const doc = await CookedLog.create(logEntry);
    return normalizeDoc(doc);
  }
  const store = readJsonStore();
  const created = { id: genId(), ...logEntry, createdAt: nowIso(), updatedAt: nowIso() };
  store.cookedLogs.unshift(created);
  writeJsonStore(store);
  return created;
}

module.exports = {
  seedIfEmpty,
  sanitizeUser,
  findUserByEmail,
  findUserById,
  createUser,
  markOnboardingComplete,
  seedUserStarterData,
  getOrCreateDemoUser,
  getProfile,
  updateProfile,
  listPantry,
  addPantryItem,
  updatePantryItem,
  deletePantryItem,
  resetDemoData,
  listMealPlans,
  addMealPlan,
  updateMealPlanStatus,
  deleteMealPlan,
  listSavedMeals,
  saveMeal,
  deleteSavedMeal,
  listCookedLogs,
  logCookedMeal,
};
