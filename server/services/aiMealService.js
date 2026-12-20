const { RECIPE_BANK } = require('../data/recipeBank');

function getAiMode() {
  if (process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim()) return 'gemini';
  if (process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY.trim()) return 'openai';
  return 'smart-local';
}

function getDaysUntilExpiry(expiryDate) {
  if (!expiryDate) return 999;
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const target = new Date(expiryDate + 'T00:00:00');
  if (Number.isNaN(target.getTime())) return 999;
  return Math.ceil((target - now) / (1000 * 60 * 60 * 24));
}

function normalizeToken(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\b(fresh|raw|ripe|baby|organic|extra virgin|low sodium|dry|cooked|canned|unsweetened|whole|plain|ground|powder)\b/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function singularize(word) {
  if (word.endsWith('ies')) return word.slice(0, -3) + 'y';
  if (word.endsWith('oes')) return word.slice(0, -2);
  if (word.endsWith('es') && word.length > 4) return word.slice(0, -2);
  if (word.endsWith('s') && !word.endsWith('ss') && word.length > 3) return word.slice(0, -1);
  return word;
}

const SYNONYMS = {
  chicken: ['chicken breast', 'chicken thigh', 'poultry'],
  egg: ['eggs'],
  yogurt: ['greek yogurt', 'curd', 'dahi', 'curd dahi'],
  lentil: ['red lentils', 'masoor dal', 'toor dal', 'dal', 'lentils', 'moong dal'],
  chickpea: ['chickpeas', 'chana', 'garbanzo'],
  oat: ['rolled oats', 'oats', 'oatmeal'],
  rice: ['basmati rice', 'brown rice', 'jasmine rice', 'white rice', 'rice'],
  bread: ['whole wheat bread', 'toast', 'sourdough', 'bread'],
  pepper: ['bell pepper', 'capsicum', 'peppers'],
  tomato: ['tomatoes', 'cherry tomatoes'],
  onion: ['onions', 'red onion'],
  oil: ['olive oil', 'cooking oil', 'avocado oil', 'ghee'],
  lemon: ['lime', 'lemon juice', 'lime juice'],
  paneer: ['cottage cheese', 'tofu'],
  spinach: ['palak', 'spinach palak'],
  cumin: ['jeera', 'cumin powder', 'jeera cumin'],
  semolina: ['rava', 'sooji', 'rava sooji', 'suji'],
  flour: ['atta', 'wheat flour', 'atta wheat flour'],
  potato: ['potatoes', 'aloo'],
  peanut: ['peanuts', 'groundnut'],
};

function ingredientsMatch(pantryName, recipeIngName) {
  const p = normalizeToken(pantryName);
  const r = normalizeToken(recipeIngName);
  if (!p || !r) return false;
  if (p === r || p.includes(r) || r.includes(p)) return true;

  const pSing = singularize(p);
  const rSing = singularize(r);
  if (pSing === rSing || pSing.includes(rSing) || rSing.includes(pSing)) return true;

  for (const [key, list] of Object.entries(SYNONYMS)) {
    const group = [key, ...list];
    const pHit = group.some((g) => p.includes(g) || g.includes(pSing));
    const rHit = group.some((g) => r.includes(g) || g.includes(rSing));
    if (pHit && rHit) return true;
  }
  return false;
}

function getTargetMacrosForMeal(profile, mealType) {
  const splits = {
    Breakfast: 0.25,
    Lunch: 0.35,
    Dinner: 0.30,
    Snack: 0.12,
  };
  const ratio = splits[mealType] || 0.3;
  return {
    calories: Math.round((profile.dailyCalories || 2200) * ratio),
    protein: Math.round((profile.dailyProtein || 140) * ratio),
    carbs: Math.round((profile.dailyCarbs || 230) * ratio),
    fat: Math.round((profile.dailyFat || 70) * ratio),
  };
}

function hasAllergyConflict(recipe, allergies) {
  if (!Array.isArray(allergies) || allergies.length === 0) return false;
  const hay = recipe.ingredients.map((i) => i.name.toLowerCase()).join(' ') + ' ' + recipe.title.toLowerCase();
  return allergies.some((a) => a && hay.includes(a.toLowerCase().trim()));
}

function meetsDietPreference(recipe, dietPref) {
  if (!dietPref || dietPref === 'None') return true;
  return Array.isArray(recipe.diet) && recipe.diet.includes(dietPref);
}

function getSubstitutionsForMissing(missingIngredients, dietaryPreference) {
  const subMap = {
    paneer: dietaryPreference === 'Vegan' ? 'firm tofu' : 'halloumi or ricotta',
    'chicken breast': 'firm tofu, paneer, or extra chickpeas',
    'greek yogurt': 'plain curd (dahi) or silken coconut yogurt',
    'basmati rice': 'quinoa, brown rice, or cooked millet',
    'bell pepper': 'zucchini, carrots, or green beans',
    broccoli: 'spinach, cauliflower, or green beans',
    spinach: 'kale, arugula, or swiss chard',
    'peanut butter': 'almond butter or tahini',
    'soy sauce': 'tamari or coconut aminos',
    'whole wheat bread': 'tortilla wrap or sourdough slice',
    milk: 'oat milk, almond milk, or soy milk',
  };
  return missingIngredients.slice(0, 3).map((ing) => {
    const lower = ing.name.toLowerCase();
    for (const [k, v] of Object.entries(subMap)) {
      if (lower.includes(k)) return `No ${ing.name}? Try ${v}.`;
    }
    return `Optional ${ing.name} can be skipped or swapped with a similar pantry staple.`;
  });
}

function buildSmartChefNote({ recipe, expiringUsed, missing, targetMacros, profile, matchPercent }) {
  const notes = [];
  if (expiringUsed.length > 0) {
    notes.push(`Uses your ${expiringUsed.join(' & ')} before they spoil.`);
  } else if (matchPercent >= 85) {
    notes.push(`You already have ${matchPercent}% of the ingredients at home.`);
  }

  if (profile.trackGoals) {
    const proteinDiff = recipe.macros.protein - targetMacros.protein;
    if (proteinDiff >= -4) {
      notes.push(`Good fit for ${profile.fitnessGoal.toLowerCase()} with ${recipe.macros.protein}g protein.`);
    } else if (missing.length > 0) {
      notes.push(`Add eggs or yogurt on the side to get closer to ${targetMacros.protein}g protein.`);
    }
  } else {
    notes.push(`Ready in ${recipe.prepMinutes + recipe.cookMinutes} minutes.`);
  }

  return notes.join(' ');
}

function buildDynamicCustomMeal({ pantry, profile, mealType, cuisine, notes }) {
  const available = pantry.filter((p) => Number(p.quantity) > 0);
  const expiring = available.filter((p) => getDaysUntilExpiry(p.expiryDate) <= 3);
  const picked = [...expiring, ...available.filter((a) => !expiring.includes(a))].slice(0, 6);
  const chosenCuisine = cuisine && cuisine !== 'Any' ? cuisine : profile.preferredCuisines?.[0] || 'Fusion';
  const mainProtein = picked.find((p) => p.category === 'Protein' || p.category === 'Dairy' || p.category === 'Legumes');
  const mainVeg = picked.find((p) => p.category === 'Produce');
  const mainGrain = picked.find((p) => p.category === 'Grains');

  const titleParts = [];
  if (chosenCuisine && chosenCuisine !== 'Any') titleParts.push(chosenCuisine);
  if (mainProtein) titleParts.push(mainProtein.name);
  if (mainVeg) titleParts.push(`& ${mainVeg.name}`);
  titleParts.push(mealType === 'Breakfast' ? 'Power Skillet' : 'Harvest Bowl');

  const target = getTargetMacrosForMeal(profile, mealType);
  const wasteSavedGrams = expiring.slice(0, 3).length * 110;

  return {
    title: titleParts.join(' '),
    subtitle: `Custom AI-composed ${chosenCuisine.toLowerCase()} bowl built dynamically around your current pantry`,
    mealType,
    cuisine: chosenCuisine,
    prepMinutes: 8,
    cookMinutes: 14,
    servings: 1,
    difficulty: 'Easy',
    tags: ['Custom Pantry Mix', profile.fitnessGoal, expiring.length ? 'Waste Saver' : 'Quick'],
    macros: {
      calories: target.calories,
      protein: target.protein,
      carbs: target.carbs,
      fat: target.fat,
      fiber: 8,
    },
    ingredients: picked.map((p) => ({
      name: p.name,
      amount: `${p.category === 'Spices & Sauces' ? '1 tsp' : p.unit === 'pcs' ? '1 pc' : '100 g'}`,
      inPantry: true,
      expiring: getDaysUntilExpiry(p.expiryDate) <= 3,
    })),
    instructions: [
      `Prep and chop ${picked.filter((p) => p.category === 'Produce').map((p) => p.name).join(', ') || 'your fresh vegetables'} into even bite-sized pieces.`,
      mainGrain
        ? `Cook a single serving of ${mainGrain.name} according to package directions until fluffy.`
        : 'Warm a heavy skillet over medium-high heat with a teaspoon of cooking oil.',
      mainProtein
        ? `Season ${mainProtein.name} with your favorite ${chosenCuisine} spices and sear 5–7 minutes until cooked through.`
        : 'Sauté aromatics and vegetables over medium heat for 5 minutes until vibrant and tender.',
      'Combine all cooked elements in a warm bowl, taste for salt and acidity (lemon/soy), and serve immediately.',
      notes ? `Chef preference applied: "${notes}"` : 'Garnish with cracked black pepper or any fresh herbs on hand.',
    ],
    chefNote: `Dynamically composed directly from what you already own${expiring.length ? `, rescuing ${expiring.slice(0, 2).map((e) => e.name).join(' and ')}` : ''}.`,
    substitutions: ['Add extra leafy greens for volume with minimal calories.'],
    matchPercent: 100,
    wasteSavedGrams,
    colorAccent: '#2D6A4F',
    source: 'smart-local',
  };
}

function generateWithLocalAI({
  pantry,
  profile,
  mealType,
  cuisine,
  count = 4,
  prioritizeExpiring = true,
  notes = '',
  requiredIngredients = [],
  moods = [],
  excludeTitles = [],
  shuffleTieBreak = false,
}) {
  const availablePantry = pantry.filter((item) => Number(item.quantity) > 0);
  const targetMacros = getTargetMacrosForMeal(profile, mealType === 'Any' ? 'Lunch' : mealType);
  const wantedCuisine = cuisine && cuisine !== 'Any' ? cuisine : null;
  const maxPrep = Number(profile.maxPrepMinutes || 45);
  const quickHint = moods.includes('quick') || /quick|fast|15|20|easy/i.test(notes || '');

  const trackGoals = Boolean(profile.trackGoals);
  const region = profile.region || 'India';
  const matchAnyMealType = !mealType || mealType === 'Any';

  // Filter by region/lifestyle so Indian users get authentic Indian home meals
  let regionalPool = RECIPE_BANK.filter(
    (r) =>
      (matchAnyMealType || r.mealType === mealType) &&
      (!Array.isArray(r.regions) || r.regions.includes(region))
  );
  if (regionalPool.length === 0) {
    regionalPool = RECIPE_BANK.filter((r) => matchAnyMealType || r.mealType === mealType);
  }

  // If user asked for "something else" / "surprise me", prefer recipes not already shown
  if (Array.isArray(excludeTitles) && excludeTitles.length > 0) {
    const excludedSet = new Set(excludeTitles.map((t) => String(t).toLowerCase()));
    const fresh = regionalPool.filter((r) => !excludedSet.has(r.title.toLowerCase()));
    if (fresh.length >= 2) regionalPool = fresh;
  }

  // Filter strictly by dietary preference and allergies only when user tracks goals (or explicitly overrides)
  let candidates = regionalPool.filter(
    (r) =>
      (!trackGoals || meetsDietPreference(r, profile.dietaryPreference)) &&
      !hasAllergyConflict(r, profile.allergies)
  );

  if (candidates.length === 0) {
    candidates = regionalPool.filter((r) => !hasAllergyConflict(r, profile.allergies));
  }

  const scored = candidates.map((recipe) => {
    const annotatedIngredients = recipe.ingredients.map((ing) => {
      const matched = availablePantry.find((p) => ingredientsMatch(p.name, ing.name));
      const daysLeft = matched ? getDaysUntilExpiry(matched.expiryDate) : 999;
      return {
        name: ing.name,
        amount: ing.amount,
        grams: ing.grams || 60,
        inPantry: Boolean(matched),
        expiring: Boolean(matched && daysLeft <= 3),
        daysLeft,
      };
    });

    const matchedCount = annotatedIngredients.filter((i) => i.inPantry).length;
    const totalCount = Math.max(1, annotatedIngredients.length);
    const matchPercent = Math.round((matchedCount / totalCount) * 100);

    const expiringItems = annotatedIngredients.filter((i) => i.expiring);
    const expiringUsed = expiringItems.map((i) => i.name);
    const wasteSavedGrams = expiringItems.reduce((sum, i) => sum + (i.grams || 80), 0);
    const missing = annotatedIngredients.filter((i) => !i.inPantry);

    // Weighted scoring model
    let score = matchPercent * 0.55;

    if (prioritizeExpiring) {
      score += Math.min(28, expiringUsed.length * 14);
    }

    if (wantedCuisine && recipe.cuisine.toLowerCase() === wantedCuisine.toLowerCase()) {
      score += 22;
    } else if (!wantedCuisine && profile.preferredCuisines?.includes(recipe.cuisine)) {
      score += 10;
    }

    // Macro fitness scoring (only applied if user opted in to tracking goals)
    const calDiffRatio = Math.abs(recipe.macros.calories - targetMacros.calories) / Math.max(1, targetMacros.calories);
    if (profile.trackGoals) {
      score += Math.max(0, 14 - calDiffRatio * 18);

      if (profile.fitnessGoal === 'Muscle Gain' || profile.fitnessGoal === 'Athletic Energy') {
        score += Math.min(14, (recipe.macros.protein / Math.max(1, targetMacros.protein)) * 11);
      } else if (profile.fitnessGoal === 'Weight Loss') {
        if (recipe.macros.calories <= targetMacros.calories + 60) score += 10;
        if (recipe.macros.fiber >= 6) score += 5;
      }
    }

    // Prep time & mood scoring
    const totalMins = recipe.prepMinutes + recipe.cookMinutes;
    if (totalMins <= maxPrep) score += 5;
    if (quickHint && totalMins <= 18) score += 26;
    if (moods.includes('nocook') && recipe.cookMinutes === 0) score += 45;
    if (moods.includes('light') && recipe.macros.calories <= 360) score += 24;
    if (moods.includes('sweet') && /banana|milkshake|oat|sweet/i.test(`${recipe.title} ${recipe.subtitle}`)) score += 42;
    if (moods.includes('spicy')) {
      if (/curd rice|milkshake|banana|oatmeal/i.test(recipe.title)) score -= 40;
      else if (/masala|chilli|curry|bhurji|fried rice|chaat/i.test(`${recipe.title} ${recipe.subtitle}`)) score += 45;
    }
    if (moods.includes('comfort') && /dal|khichdi|curry|curd rice|upma|palak/i.test(`${recipe.title} ${recipe.subtitle}`)) score += 24;
    if (moods.includes('crunchy') && /roasted|peanut|toast|omelette|poha/i.test(`${recipe.title} ${recipe.subtitle}`)) score += 22;
    if (moods.includes('onepot') && /khichdi|pulao|fried rice|omelette|upma|poha/i.test(`${recipe.title} ${recipe.subtitle}`)) score += 26;
    if (moods.includes('protein')) score += Math.min(35, recipe.macros.protein * 0.9);

    // Strong boost when user asks for specific ingredients ("make something with paneer")
    if (Array.isArray(requiredIngredients) && requiredIngredients.length > 0) {
      let matchedReq = 0;
      for (const reqIng of requiredIngredients) {
        if (
          recipe.ingredients.some((ri) => ingredientsMatch(reqIng, ri.name)) ||
          ingredientsMatch(reqIng, recipe.title)
        ) {
          matchedReq += 1;
        }
      }
      score += matchedReq > 0 ? matchedReq * 60 : -40;
    }

    // Gentle randomness for vague / "surprise me" requests so results feel fresh!
    if (shuffleTieBreak) {
      score += Math.random() * 24;
    }

    // Note keyword relevance across title, subtitle, tags, cuisine AND ingredients
    if (notes && notes.trim()) {
      const noteTerms = notes.toLowerCase().split(/[^a-z0-9]+/).filter((t) => t.length > 2);
      const ingText = recipe.ingredients.map((i) => i.name).join(' ');
      const hay = `${recipe.title} ${recipe.subtitle} ${recipe.tags.join(' ')} ${recipe.cuisine} ${ingText}`.toLowerCase();
      for (const term of noteTerms) {
        if (hay.includes(term)) score += 6;
      }
    }

    // Clean macro fit score (0–100)
    const proteinFit = Math.min(1, recipe.macros.protein / Math.max(1, targetMacros.protein));
    const calFit = Math.max(0, 1 - calDiffRatio);
    const macroFitPercent = Math.min(99, Math.max(60, Math.round((proteinFit * 0.55 + calFit * 0.45) * 100)));

    return {
      score,
      meal: {
        title: recipe.title,
        subtitle: recipe.subtitle,
        mealType: recipe.mealType,
        cuisine: recipe.cuisine,
        prepMinutes: recipe.prepMinutes,
        cookMinutes: recipe.cookMinutes,
        servings: 1,
        difficulty: recipe.difficulty,
        tags: [...recipe.tags, ...(expiringUsed.length > 0 ? ['Waste Saver'] : [])].slice(0, 4),
        macros: { ...recipe.macros },
        ingredients: annotatedIngredients.map(({ name, amount, inPantry, expiring }) => ({
          name,
          amount,
          inPantry,
          expiring,
        })),
        instructions: recipe.instructions,
        chefNote: buildSmartChefNote({
          recipe,
          expiringUsed,
          missing,
          targetMacros,
          profile,
          matchPercent,
        }),
        substitutions: getSubstitutionsForMissing(missing, profile.dietaryPreference),
        matchPercent,
        macroFitPercent,
        wasteSavedGrams,
        colorAccent: recipe.colorAccent || '#2D6A4F',
        source: 'smart-local',
      },
    };
  });

  scored.sort((a, b) => b.score - a.score);
  const results = scored.slice(0, Math.max(1, Math.min(6, Number(count) || 4))).map((s) => s.meal);

  if (results.length < 2 && availablePantry.length > 0) {
    results.push(buildDynamicCustomMeal({ pantry: availablePantry, profile, mealType, cuisine, notes }));
  }

  return results;
}

function buildLlmPrompt({ pantry, profile, mealType, cuisine, count, prioritizeExpiring, notes }) {
  const pantryLines = pantry
    .filter((i) => Number(i.quantity) > 0)
    .map((i) => {
      const days = getDaysUntilExpiry(i.expiryDate);
      const expTag = days <= 3 ? ` [EXPIRING in ${Math.max(0, days)}d]` : '';
      return `- ${i.name}: ${i.quantity} ${i.unit}${expTag}`;
    })
    .join('\n');

  const target = getTargetMacrosForMeal(profile, mealType);

  return `You are a registered nutritionist and creative home chef.
Generate exactly ${count} personalized ${mealType} meal recommendations using PRIMARILY the user's available pantry ingredients.

User Profile:
- Fitness Goal: ${profile.fitnessGoal}
- Dietary Preference: ${profile.dietaryPreference}
- Allergies/Avoid: ${profile.allergies?.length ? profile.allergies.join(', ') : 'None'}
- Preferred Cuisine: ${cuisine && cuisine !== 'Any' ? cuisine : profile.preferredCuisines?.join(', ') || 'Any'}
- Target Macros for this ${mealType}: ~${target.calories} kcal, ~${target.protein}g protein, ~${target.carbs}g carbs, ~${target.fat}g fat
- Max Prep+Cook Time: ${profile.maxPrepMinutes || 35} minutes
- Prioritize Expiring Items: ${prioritizeExpiring ? 'Yes' : 'No'}
- Extra User Request: ${notes || 'None'}

Available Pantry Items:
${pantryLines || 'Basic pantry staples'}

Return ONLY valid JSON matching this exact structure (no markdown fences):
{
  "meals": [
    {
      "title": "string",
      "subtitle": "short appetizing 1-line description",
      "mealType": "${mealType}",
      "cuisine": "string",
      "prepMinutes": 10,
      "cookMinutes": 15,
      "servings": 1,
      "difficulty": "Easy",
      "tags": ["High-Protein", "Quick"],
      "macros": { "calories": 500, "protein": 35, "carbs": 45, "fat": 16, "fiber": 7 },
      "ingredients": [{ "name": "string", "amount": "150 g", "inPantry": true, "expiring": false }],
      "instructions": ["step 1", "step 2", "step 3", "step 4"],
      "chefNote": "why this fits the user's goals and reduces food waste",
      "substitutions": ["tip 1"],
      "matchPercent": 92,
      "macroFitPercent": 94,
      "wasteSavedGrams": 180,
      "colorAccent": "#2D6A4F"
    }
  ]
}`;
}

async function callGemini(prompt) {
  const apiKey = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL || 'gemini-2.0-flash';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.7,
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!res.ok) {
    throw new Error(`Gemini API HTTP ${res.status}`);
  }
  const data = await res.json();
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
  const cleaned = text.replace(/```json|```/g, '').trim();
  const parsed = JSON.parse(cleaned);
  return (parsed.meals || []).map((m) => ({ ...m, source: 'gemini' }));
}

async function callOpenAI(prompt) {
  const apiKey = process.env.OPENAI_API_KEY;
  const model = process.env.OPENAI_MODEL || 'gpt-4o-mini';

  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: 'You output strictly valid JSON meal recommendation objects.' },
        { role: 'user', content: prompt },
      ],
      response_format: { type: 'json_object' },
      temperature: 0.7,
    }),
  });

  if (!res.ok) {
    throw new Error(`OpenAI API HTTP ${res.status}`);
  }
  const data = await res.json();
  const text = data.choices?.[0]?.message?.content || '';
  const parsed = JSON.parse(text);
  return (parsed.meals || []).map((m) => ({ ...m, source: 'openai' }));
}

async function generateMealRecommendations(options) {
  const mode = getAiMode();

  if (mode === 'gemini' || mode === 'openai') {
    try {
      const prompt = buildLlmPrompt(options);
      const meals = mode === 'gemini' ? await callGemini(prompt) : await callOpenAI(prompt);
      if (Array.isArray(meals) && meals.length > 0) {
        return {
          engine: mode,
          meals,
          targetMacros: getTargetMacrosForMeal(options.profile, options.mealType),
        };
      }
    } catch (err) {
      console.warn(`[AI] ${mode} call failed (${err.message}). Falling back to Smart Culinary Engine.`);
    }
  }

  const meals = generateWithLocalAI(options);
  return {
    engine: 'smart-local',
    meals,
    targetMacros: getTargetMacrosForMeal(options.profile, options.mealType),
  };
}

module.exports = {
  getAiMode,
  getDaysUntilExpiry,
  ingredientsMatch,
  generateMealRecommendations,
  getTargetMacrosForMeal,
};
