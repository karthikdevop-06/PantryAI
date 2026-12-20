function addDaysIso(daysFromNow) {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  return d.toISOString().split('T')[0];
}

function getTodayIso() {
  return new Date().toISOString().split('T')[0];
}

function createSeedProfile(userId, name = 'Chef', trackGoals = false) {
  return {
    userId,
    name,
    trackGoals,
    language: 'en',
    region: 'India',
    fitnessGoal: 'Maintenance',
    dailyCalories: 2100,
    dailyProtein: 110,
    dailyCarbs: 250,
    dailyFat: 65,
    dietaryPreference: 'None',
    preferredCuisines: ['Indian', 'South Indian'],
    allergies: [],
    maxPrepMinutes: 35,
    skillLevel: 'Beginner',
  };
}

function createSeedPantry(userId) {
  const base = [
    { name: 'Rice', quantity: 1000, unit: 'g', category: 'Grains', expiryDate: addDaysIso(180), notes: '' },
    { name: 'Atta (Wheat Flour)', quantity: 1000, unit: 'g', category: 'Grains', expiryDate: addDaysIso(120), notes: '' },
    { name: 'Toor Dal', quantity: 500, unit: 'g', category: 'Legumes', expiryDate: addDaysIso(150), notes: '' },
    { name: 'Poha', quantity: 400, unit: 'g', category: 'Grains', expiryDate: addDaysIso(90), notes: '' },
    { name: 'Rava (Sooji)', quantity: 400, unit: 'g', category: 'Grains', expiryDate: addDaysIso(90), notes: '' },
    { name: 'Eggs', quantity: 10, unit: 'pcs', category: 'Protein', expiryDate: addDaysIso(6), notes: '' },
    { name: 'Chicken', quantity: 500, unit: 'g', category: 'Protein', expiryDate: addDaysIso(2), notes: '' },
    { name: 'Paneer', quantity: 250, unit: 'g', category: 'Dairy', expiryDate: addDaysIso(3), notes: '' },
    { name: 'Curd (Dahi)', quantity: 400, unit: 'g', category: 'Dairy', expiryDate: addDaysIso(3), notes: '' },
    { name: 'Milk', quantity: 1000, unit: 'ml', category: 'Dairy', expiryDate: addDaysIso(2), notes: '' },
    { name: 'Onions', quantity: 6, unit: 'pcs', category: 'Produce', expiryDate: addDaysIso(14), notes: '' },
    { name: 'Tomatoes', quantity: 6, unit: 'pcs', category: 'Produce', expiryDate: addDaysIso(4), notes: '' },
    { name: 'Potatoes', quantity: 5, unit: 'pcs', category: 'Produce', expiryDate: addDaysIso(15), notes: '' },
    { name: 'Spinach (Palak)', quantity: 200, unit: 'g', category: 'Produce', expiryDate: addDaysIso(1), notes: '' },
    { name: 'Green Chilli', quantity: 10, unit: 'pcs', category: 'Produce', expiryDate: addDaysIso(5), notes: '' },
    { name: 'Ginger', quantity: 100, unit: 'g', category: 'Produce', expiryDate: addDaysIso(10), notes: '' },
    { name: 'Garlic', quantity: 1, unit: 'bulb', category: 'Produce', expiryDate: addDaysIso(20), notes: '' },
    { name: 'Banana', quantity: 4, unit: 'pcs', category: 'Produce', expiryDate: addDaysIso(2), notes: '' },
    { name: 'Lemon', quantity: 3, unit: 'pcs', category: 'Produce', expiryDate: addDaysIso(10), notes: '' },
    { name: 'Peanuts', quantity: 200, unit: 'g', category: 'Nuts & Seeds', expiryDate: addDaysIso(120), notes: '' },
    { name: 'Bread', quantity: 8, unit: 'slices', category: 'Grains', expiryDate: addDaysIso(3), notes: '' },
    { name: 'Cooking Oil', quantity: 500, unit: 'ml', category: 'Spices & Sauces', expiryDate: addDaysIso(200), notes: '' },
    { name: 'Turmeric', quantity: 100, unit: 'g', category: 'Spices & Sauces', expiryDate: addDaysIso(240), notes: '' },
    { name: 'Jeera (Cumin)', quantity: 100, unit: 'g', category: 'Spices & Sauces', expiryDate: addDaysIso(240), notes: '' },
    { name: 'Mustard Seeds', quantity: 80, unit: 'g', category: 'Spices & Sauces', expiryDate: addDaysIso(240), notes: '' },
    { name: 'Garam Masala', quantity: 80, unit: 'g', category: 'Spices & Sauces', expiryDate: addDaysIso(240), notes: '' },
  ];
  return base.map((item) => ({ ...item, userId }));
}

function createSeedMealPlans(userId) {
  return [
    {
      userId,
      date: getTodayIso(),
      slot: 'Breakfast',
      status: 'cooked',
      cookedAt: new Date().toISOString(),
      meal: {
        title: 'Kanda Poha with Peanuts',
        subtitle: 'Light flattened rice tempered with mustard seeds, onion & crunchy peanuts',
        mealType: 'Breakfast',
        cuisine: 'Indian',
        prepMinutes: 5,
        cookMinutes: 10,
        servings: 1,
        difficulty: 'Easy',
        tags: ['Quick', 'Everyday'],
        macros: { calories: 340, protein: 9, carbs: 52, fat: 11, fiber: 4 },
        ingredients: [
          { name: 'Poha', amount: '80 g', inPantry: true, expiring: false },
          { name: 'Onions', amount: '1 pc', inPantry: true, expiring: false },
          { name: 'Peanuts', amount: '25 g', inPantry: true, expiring: false },
          { name: 'Potatoes', amount: '1/2 pc', inPantry: true, expiring: false },
          { name: 'Green Chilli', amount: '1 pc', inPantry: true, expiring: false },
          { name: 'Mustard Seeds', amount: '1/2 tsp', inPantry: true, expiring: false },
          { name: 'Turmeric', amount: '1/4 tsp', inPantry: true, expiring: false },
          { name: 'Lemon', amount: '1/2 pc', inPantry: true, expiring: false },
          { name: 'Cooking Oil', amount: '1 tbsp', inPantry: true, expiring: false },
        ],
        instructions: [
          'Rinse poha in a strainer under water for 30 seconds and keep aside to soften.',
          'Heat oil in a kadai. Fry peanuts for 2 minutes until crunchy and set aside.',
          'Add mustard seeds. Once they pop, add green chilli, chopped onion, and small potato cubes.',
          'Cook for 5 minutes until potatoes turn soft. Sprinkle turmeric and salt.',
          'Mix in softened poha gently, cover for 2 minutes on low flame, then finish with lemon juice and peanuts.',
        ],
        chefNote: 'Uses everyday staples already in your kitchen. Ready in 15 minutes.',
        substitutions: [],
        matchPercent: 100,
        wasteSavedGrams: 0,
        colorAccent: '#b45309',
        source: 'smart-local',
      },
    },
  ];
}

function createSeedSavedMeals(userId) {
  return [
    {
      userId,
      title: 'Dal Tadka & Steamed Rice',
      subtitle: 'Comforting yellow toor dal tempered with jeera, garlic & tomato',
      mealType: 'Lunch',
      cuisine: 'Indian',
      prepMinutes: 6,
      cookMinutes: 20,
      servings: 1,
      difficulty: 'Easy',
      tags: ['Comfort', 'Everyday'],
      macros: { calories: 470, protein: 18, carbs: 76, fat: 10, fiber: 11 },
      ingredients: [
        { name: 'Toor Dal', amount: '90 g', inPantry: true, expiring: false },
        { name: 'Rice', amount: '80 g', inPantry: true, expiring: false },
        { name: 'Tomatoes', amount: '1 pc', inPantry: true, expiring: false },
        { name: 'Onions', amount: '1/2 pc', inPantry: true, expiring: false },
        { name: 'Garlic', amount: '3 cloves', inPantry: true, expiring: false },
        { name: 'Jeera (Cumin)', amount: '1 tsp', inPantry: true, expiring: false },
        { name: 'Turmeric', amount: '1/2 tsp', inPantry: true, expiring: false },
        { name: 'Cooking Oil', amount: '1 tbsp', inPantry: true, expiring: false },
      ],
      instructions: [
        'Wash toor dal and pressure cook with turmeric, salt, and 300 ml water for 3 whistles until soft.',
        'Boil rinsed rice in 200 ml water until fluffy.',
        'Heat oil in a small tadka pan, crackle jeera, then fry sliced garlic until golden.',
        'Add chopped onion and tomato; cook 4 minutes until soft.',
        'Pour the tempering over hot dal, simmer 2 minutes, and serve with steamed rice.',
      ],
      chefNote: 'Everyday home-style meal using ingredients you already have.',
      substitutions: [],
      matchPercent: 100,
      wasteSavedGrams: 0,
      colorAccent: '#ca8a04',
      source: 'smart-local',
      timesCooked: 1,
    },
  ];
}

function createSeedCookedLogs(userId) {
  return [
    {
      userId,
      date: getTodayIso(),
      title: 'Kanda Poha with Peanuts',
      mealType: 'Breakfast',
      cuisine: 'Indian',
      calories: 340,
      protein: 9,
      carbs: 52,
      fat: 11,
      wasteSavedGrams: 0,
      deductedCount: 4,
    },
  ];
}

module.exports = {
  addDaysIso,
  getTodayIso,
  createSeedProfile,
  createSeedPantry,
  createSeedMealPlans,
  createSeedSavedMeals,
  createSeedCookedLogs,
};
