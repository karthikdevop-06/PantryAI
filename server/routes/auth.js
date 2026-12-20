const express = require('express');
const bcrypt = require('bcryptjs');
const router = express.Router();
const store = require('../services/storeService');
const { signToken, requireAuth } = require('../middleware/auth');

router.post('/register', async (req, res, next) => {
  try {
    const { name, email, password } = req.body || {};
    if (!name || !String(name).trim()) {
      return res.status(400).json({ error: 'Please enter your name.' });
    }
    if (!email || !String(email).includes('@')) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    if (!password || String(password).length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }

    const existing = await store.findUserByEmail(email);
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists. Please sign in.' });
    }

    const passwordHash = await bcrypt.hash(String(password), 10);
    const user = await store.createUser({
      name: String(name).trim(),
      email,
      passwordHash,
      isDemo: false,
      onboardingCompleted: true,
    });

    // Give new users a gentle starter pantry so they can test AI meals immediately
    await store.seedUserStarterData(user.id, user.name, false);

    const safeUser = store.sanitizeUser(user);
    const token = signToken(safeUser);
    res.status(201).json({ token, user: safeUser });
  } catch (err) {
    next(err);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const user = await store.findUserByEmail(email);
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const ok = await bcrypt.compare(String(password), user.passwordHash);
    if (!ok) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const safeUser = store.sanitizeUser(user);
    const token = signToken(safeUser);
    res.json({ token, user: safeUser });
  } catch (err) {
    next(err);
  }
});

// 1-click Demo Account for evaluators & visitors
router.post('/demo', async (req, res, next) => {
  try {
    const demoUser = await store.getOrCreateDemoUser();
    const safeUser = store.sanitizeUser(demoUser);
    const token = signToken(safeUser);
    res.json({ token, user: safeUser });
  } catch (err) {
    next(err);
  }
});

router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const user = await store.findUserById(req.user.id);
    if (!user) {
      return res.status(401).json({ error: 'Account not found.' });
    }
    res.json({ user: store.sanitizeUser(user) });
  } catch (err) {
    next(err);
  }
});

router.post('/onboarding', requireAuth, async (req, res, next) => {
  try {
    const profileUpdate = req.body || {};
    const profile = await store.updateProfile(req.user.id, profileUpdate);
    const user = await store.markOnboardingComplete(req.user.id, true);
    res.json({ user: store.sanitizeUser(user), profile });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
