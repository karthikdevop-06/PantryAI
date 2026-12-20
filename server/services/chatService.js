const { generateMealRecommendations, getDaysUntilExpiry, ingredientsMatch } = require('./aiMealService');
const store = require('./storeService');

const CATEGORY_GUESS = [
  { cat: 'Protein', words: ['egg', 'eggs', 'chicken', 'fish', 'mutton', 'beef', 'tofu', 'turkey', 'prawn', 'shrimp'] },
  { cat: 'Dairy', words: ['milk', 'paneer', 'yogurt', 'curd', 'dahi', 'cheese', 'butter', 'ghee', 'cream'] },
  { cat: 'Grains', words: ['rice', 'oat', 'oats', 'bread', 'flour', 'atta', 'wheat', 'pasta', 'noodle', 'roti', 'poha', 'rava', 'sooji'] },
  { cat: 'Legumes', words: ['dal', 'lentil', 'chickpea', 'chana', 'bean', 'rajma', 'pea'] },
  { cat: 'Produce', words: ['spinach', 'palak', 'tomato', 'onion', 'garlic', 'ginger', 'pepper', 'broccoli', 'carrot', 'potato', 'aloo', 'banana', 'apple', 'lemon', 'lime', 'cucumber', 'coriander', 'mint', 'chilli'] },
  { cat: 'Nuts & Seeds', words: ['almond', 'peanut', 'walnut', 'cashew', 'chia', 'flax', 'seed'] },
  { cat: 'Spices & Sauces', words: ['oil', 'soy', 'sauce', 'masala', 'cumin', 'jeera', 'turmeric', 'salt', 'chilli'] },
];

const KNOWN_INGREDIENTS = [
  'chicken', 'eggs', 'egg', 'paneer', 'curd', 'dahi', 'milk', 'rice', 'poha',
  'rava', 'sooji', 'suji', 'atta', 'roti', 'bread', 'toor dal', 'dal', 'lentils',
  'spinach', 'palak', 'potato', 'potatoes', 'aloo', 'tomato', 'tomatoes',
  'onion', 'onions', 'garlic', 'ginger', 'green chilli', 'chilli', 'peanuts',
  'peanut', 'banana', 'lemon', 'oats', 'jeera', 'cumin', 'mustard', 'turmeric',
  'garam masala', 'chickpeas', 'chana', 'broccoli', 'bell pepper', 'capsicum',
];

function guessCategory(name) {
  const lower = String(name || '').toLowerCase();
  for (const g of CATEGORY_GUESS) {
    if (g.words.some((w) => lower.includes(w))) return g.cat;
  }
  return 'Other';
}

function defaultExpiryFor(cat) {
  const days = cat === 'Produce' ? 4 : cat === 'Dairy' || cat === 'Protein' ? 5 : 90;
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
}

function cleanName(raw) {
  const cleaned = String(raw || '')
    .replace(/\b(to|in|into|my|the|pantry|kitchen|fridge|list|please|pls)\b/gi, '')
    .replace(/^(some|a|an)\s+/i, '')
    .replace(/[.!?]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return '';
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}

function parseAddItems(text) {
  if (/\?$/.test(text.trim())) return [];
  if (/^(do|does|did|is|are|have|how|what|can|should|could|would|will)\b/i.test(text.trim())) return [];
  const match = text.match(/(?:^|\b)(?:please\s+|pls\s+|can you\s+)?(?:add|bought|got|i bought|put|restock|i have)\s+(.+?)(?:\s+(?:to|in|into)\s+(?:my\s+)?(?:pantry|kitchen|fridge))?[.!]*$/i);
  if (!match) return [];
  // Avoid triggering add when user says "i have eggs, what can i make?"
  if (/what|suggest|make|cook|recipe|idea|can i|should i|em |kya/i.test(text)) return [];

  const rawParts = match[1].split(/\s*(?:,|&|\band\b)\s*/i).filter(Boolean);
  const parsed = [];

  for (const part of rawParts) {
    const trimmed = part.trim();
    const m = trimmed.match(/^(\d+(?:\.\d+)?)\s*(g|gm|gms|kg|ml|l|pcs?|pieces?|slices?|cups?|packs?|bulbs?)?\s+(.+)$/i);
    if (m) {
      let unit = (m[2] || 'pcs').toLowerCase();
      if (['pc', 'piece', 'pieces'].includes(unit)) unit = 'pcs';
      if (['gm', 'gms'].includes(unit)) unit = 'g';
      if (unit === 'slice') unit = 'slices';
      if (unit === 'cup') unit = 'cups';
      if (unit === 'bulbs') unit = 'bulb';
      const name = cleanName(m[3]);
      if (name.length >= 2) parsed.push({ name, quantity: Number(m[1]), unit });
    } else {
      const name = cleanName(trimmed);
      if (name.length >= 2 && name.length <= 32) parsed.push({ name, quantity: 1, unit: 'pcs' });
    }
  }
  return parsed.slice(0, 6);
}

function parseRemoveItem(text) {
  const match = text.match(/(?:^|\b)(?:please\s+)?(?:remove|delete|finished|ran out of|out of|used up)\s+(.+?)(?:\s+from\s+(?:my\s+)?(?:pantry|kitchen|fridge))?[.!?]*$/i);
  if (!match) return null;
  const cleaned = cleanName(match[1]);
  return cleaned.length >= 2 ? cleaned : null;
}

function detectExplicitMealType(lower) {
  if (/breakfast|morning|bfast|nashta|nasta|tiffin|tiffins|desayuno/i.test(lower)) return 'Breakfast';
  if (/lunch|afternoon|midday|dopahar|almuerzo|madhyanam/i.test(lower)) return 'Lunch';
  if (/dinner|night|supper|raat|cena|rathri/i.test(lower)) return 'Dinner';
  if (/snack|evening|tea[- ]?time|chai|bite|pre[- ]?workout|post[- ]?workout|merienda|sayantram/i.test(lower)) return 'Snack';
  return null;
}

function detectMentionedIngredients(lower) {
  const found = [];
  for (const ing of KNOWN_INGREDIENTS) {
    const rx = new RegExp(`\\b${ing.replace(/\s+/g, '\\s+')}\\b`, 'i');
    if (rx.test(lower)) {
      const canonical = ing === 'egg' ? 'eggs' : ing === 'potato' ? 'potatoes' : ing === 'tomato' ? 'tomatoes' : ing === 'onion' ? 'onions' : ing === 'peanut' ? 'peanuts' : ing;
      if (!found.includes(canonical)) found.push(canonical);
    }
  }
  return found;
}

function detectMoodTags(lower) {
  const moods = [];
  if (/quick|fast|easy|simple|busy|lazy|5\s*min|10\s*min|15\s*min|jhatpat|jaldi|tvaraga/i.test(lower)) moods.push('quick');
  if (/no[- ]?cook|without cooking|raw|cold|chilled|drink|shake|smoothie/i.test(lower)) moods.push('nocook');
  if (/light|small|easy to digest|sick|not hungry|diet|low cal/i.test(lower)) moods.push('light');
  if (/spicy|masala|tasty|flavorful|chatpata|karam|hot/i.test(lower)) moods.push('spicy');
  if (/comfort|warm|cozy|homely|heavy|filling|khichdi|dal|soup/i.test(lower)) moods.push('comfort');
  if (/sweet|dessert|banana|sugar|craving sweet/i.test(lower)) moods.push('sweet');
  if (/crunchy|crispy|fried|street/i.test(lower)) moods.push('crunchy');
  if (/protein|gym|muscle|fit|workout|gains|strong/i.test(lower)) moods.push('protein');
  if (/one[- ]?pot|one[- ]?pan|less dishes|minimal/i.test(lower)) moods.push('onepot');
  return moods;
}

function detectDietOverride(lower) {
  if (/\bvegan\b/i.test(lower)) return 'Vegan';
  if (/\bveg\b|\bvegetarian\b|\bpure veg\b/i.test(lower)) return 'Vegetarian';
  if (/\bketo\b/i.test(lower)) return 'Keto';
  if (/low[- ]?carb/i.test(lower)) return 'Low-Carb';
  if (/gluten[- ]?free/i.test(lower)) return 'Gluten-Free';
  if (/dairy[- ]?free/i.test(lower)) return 'Dairy-Free';
  return null;
}

function isVagueAsk(lower) {
  return /something else|another|different|surprise|random|bored|don'?t know|idk|anything|whatever|generate something|suggest something|kuch bhi|edaina|em cheyali|kuch tasty|what should i eat|what can i eat|what to eat|what to cook|hungry/i.test(lower);
}

function formatMealLead(lang, { mealType, ingredients, moods, dietOverride, vague, count }) {
  const parts = [];
  if (ingredients.length > 0) parts.push(`using ${ingredients.join(' & ')}`);
  if (dietOverride) parts.push(dietOverride.toLowerCase());
  if (moods.includes('protein')) parts.push('high-protein');
  if (moods.includes('quick')) parts.push('quick');
  if (moods.includes('light')) parts.push('light');
  if (moods.includes('nocook')) parts.push('no-cook');
  if (moods.includes('spicy')) parts.push('spicy');
  if (moods.includes('comfort')) parts.push('comforting');
  if (moods.includes('sweet')) parts.push('sweet');
  if (moods.includes('onepot')) parts.push('one-pot');

  const label = mealType && mealType !== 'Any' ? mealType.toLowerCase() : 'meal';
  const desc = parts.length ? ` (${parts.join(', ')})` : '';

  if (lang === 'hi') {
    if (vague && !parts.length) return `कुछ समझ नहीं आ रहा? यहाँ ${count} बढ़िया विकल्प हैं जो आप अभी बना सकते हैं।`;
    return `यहाँ आपके लिए ${count} ${label} सुझाव${desc} हैं — किसी पर भी टैप करें।`;
  }
  if (lang === 'te') {
    if (vague && !parts.length) return `ఏం చేయాలో తెలియడం లేదా? మీ ఇంట్లో ఉన్న వాటితో ఇక్కడ ${count} మంచి ఐడియాలు ఉన్నాయి.`;
    return `మీ కోసం ${count} ${label} ఐడియాలు${desc} — వంటకం కోసం కార్డుపై ట్యాప్ చేయండి.`;
  }
  if (lang === 'ta') {
    if (vague && !parts.length) return `என்ன சமைப்பது என குழப்பமா? வீட்டில் உள்ள பொருட்களுடன் ${count} எளிய யோசனைகள் இங்கே.`;
    return `உங்களுக்கான ${count} ${label} யோசனைகள்${desc} — செய்முறைக்கு தட்டவும்.`;
  }
  if (lang === 'es') {
    if (vague && !parts.length) return `¿No sabes qué comer? Aquí tienes ${count} ideas con lo que ya tienes en casa.`;
    return `Aquí tienes ${count} ideas de ${label}${desc}. Toca cualquiera para ver los pasos.`;
  }

  if (vague && !parts.length) {
    return `Not sure what to cook? Here are ${count} fresh ideas from your kitchen — tap one for steps, or say "something else" for more.`;
  }
  if (ingredients.length > 0) {
    return `Found ${count} ${label} ${count === 1 ? 'idea' : 'ideas'} ${parts.join(', ')}. Tap any card to cook it.`;
  }
  return `Here ${count === 1 ? 'is 1' : `are ${count}`} ${label} ${count === 1 ? 'idea' : 'ideas'}${desc} matched to your kitchen.`;
}

async function handleKitchenChat({ userId, userName, message, language = 'en', excludeTitles = [] }) {
  const text = String(message || '').trim();
  const lower = text.toLowerCase();

  const [pantry, profile] = await Promise.all([
    store.listPantry(userId),
    store.getProfile(userId, userName),
  ]);

  // 1. Check if a specific item is available FIRST ("do I have paneer?", "how many eggs?")
  const checkMatch = text.match(/(?:do i have|have we got|is there|how many|how much)\s+([a-zA-Z\s]{2,25})\??/i);
  if (checkMatch) {
    const target = cleanName(checkMatch[1]).replace(/\b(left|in kitchen|in pantry|at home)\b/gi, '').trim();
    const hit = pantry.find((p) => ingredientsMatch(p.name, target) && Number(p.quantity) > 0);
    if (hit) {
      const days = getDaysUntilExpiry(hit.expiryDate);
      const expNote = days <= 3 ? ` (use within ${Math.max(0, days)} day${days === 1 ? '' : 's'})` : '';
      return {
        reply: `Yes! You have ${hit.quantity} ${hit.unit} of ${hit.name}${expNote}.`,
        meals: [],
        pantryUpdated: false,
      };
    }
    return {
      reply: `Looks like you don't have ${target} right now. Say "add ${target}" if you picked some up!`,
      meals: [],
      pantryUpdated: false,
    };
  }

  // 2. Add items to pantry
  const toAdd = parseAddItems(text);
  if (toAdd.length > 0) {
    const addedNames = [];
    for (const item of toAdd) {
      const cat = guessCategory(item.name);
      await store.addPantryItem(userId, {
        name: item.name,
        quantity: item.quantity,
        unit: item.unit,
        category: cat,
        expiryDate: defaultExpiryFor(cat),
      });
      addedNames.push(`${item.quantity} ${item.unit} ${item.name}`);
    }
    return {
      reply: `Added ${addedNames.join(', ')} to your kitchen. Want a meal idea using ${toAdd[0].name}?`,
      meals: [],
      pantryUpdated: true,
    };
  }

  // 3. Remove / finished item from pantry
  const toRemove = parseRemoveItem(text);
  if (toRemove) {
    const hit = pantry.find((p) => ingredientsMatch(p.name, toRemove));
    if (hit) {
      await store.deletePantryItem(userId, hit.id);
      return {
        reply: `Removed ${hit.name} from your kitchen.`,
        meals: [],
        pantryUpdated: true,
      };
    }
    return {
      reply: `I couldn't find "${toRemove}" in your kitchen right now.`,
      meals: [],
      pantryUpdated: false,
    };
  }

  // 4. Expiring soon
  if (/expir|spoil|go bad|use soon|old food|waste|खराब|వెం|காலா|vence/i.test(lower) && !/make|cook|suggest|recipe|meal|idea|breakfast|lunch|dinner/i.test(lower)) {
    const exp = pantry
      .filter((i) => Number(i.quantity) > 0)
      .map((i) => ({ ...i, daysLeft: getDaysUntilExpiry(i.expiryDate) }))
      .filter((i) => i.daysLeft <= 3)
      .sort((a, b) => a.daysLeft - b.daysLeft);

    if (exp.length === 0) {
      return { reply: 'Good news — everything in your kitchen looks fresh for the next 3 days.', meals: [], pantryUpdated: false };
    }
    const list = exp.slice(0, 6).map((i) => `${i.name} (${i.daysLeft <= 0 ? 'today' : `${i.daysLeft}d`})`).join(', ');
    return {
      reply: `Use these soon: ${list}. Ask me "make something with ${exp[0].name}" and I'll give you ideas.`,
      meals: [],
      pantryUpdated: false,
    };
  }

  // 5. List pantry contents
  if (/what('s| is) in my (pantry|kitchen|fridge)|my ingredients|what do i have/i.test(lower)) {
    const active = pantry.filter((i) => Number(i.quantity) > 0);
    if (active.length === 0) {
      return { reply: 'Your kitchen list is empty. Try "add 6 eggs and rice" or add items in My Kitchen.', meals: [], pantryUpdated: false };
    }
    return {
      reply: `You have ${active.length} items right now, including ${active.slice(0, 10).map((i) => i.name).join(', ')}.`,
      meals: [],
      pantryUpdated: false,
    };
  }

  // 6. Simple greetings / help
  if (/^(hi|hello|hey|help|namaste|hola|vanakkam|yo)\b[!.?]*$/i.test(lower)) {
    return {
      reply: 'Hey! Tell me what you feel like eating (even something vague like "something quick", "spicy", "surprise me"), list ingredients you want to use ("make something with paneer"), or say "add 6 eggs" / "remove milk".',
      meals: [],
      pantryUpdated: false,
    };
  }

  // 7. Meal suggestions — handles specific ingredients, moods, vague requests, and "something else"!
  const explicitMealType = detectExplicitMealType(lower);
  const mentionedIngredients = detectMentionedIngredients(lower);
  const moods = detectMoodTags(lower);
  const dietOverride = detectDietOverride(lower);
  const vague = isVagueAsk(lower);
  const wantsAnother = /something else|another|different|more ideas|surprise|random|bored/i.test(lower);

  // Search ACROSS all meal types if user asked by ingredient, mood, or vague prompt without saying breakfast/lunch/dinner
  const effectiveMealType = explicitMealType || (mentionedIngredients.length > 0 || moods.length > 0 || vague ? 'Any' : 'Any');

  const effectiveProfile = {
    ...profile,
    trackGoals: Boolean(profile.trackGoals || dietOverride || moods.includes('protein')),
    dietaryPreference: dietOverride || (profile.trackGoals ? profile.dietaryPreference : 'None'),
    fitnessGoal: moods.includes('protein') ? 'Muscle Gain' : profile.fitnessGoal,
  };

  const result = await generateMealRecommendations({
    pantry,
    profile: effectiveProfile,
    mealType: effectiveMealType,
    cuisine: 'Any',
    count: 3,
    prioritizeExpiring: !wantsAnother,
    notes: text,
    requiredIngredients: mentionedIngredients,
    moods,
    excludeTitles: wantsAnother ? excludeTitles : [],
    shuffleTieBreak: wantsAnother || vague,
  });

  if (result.meals.length === 0) {
    return {
      reply: `I couldn't find an exact match for "${text}". Try "surprise me" or ask using an ingredient you have like Rice, Eggs, Dal, or Paneer.`,
      meals: [],
      pantryUpdated: false,
    };
  }

  return {
    reply: formatMealLead(language, {
      mealType: explicitMealType || 'Any',
      ingredients: mentionedIngredients,
      moods,
      dietOverride,
      vague,
      count: result.meals.length,
    }),
    meals: result.meals,
    pantryUpdated: false,
  };
}

module.exports = { handleKitchenChat };
