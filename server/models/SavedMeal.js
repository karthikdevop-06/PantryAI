const mongoose = require('mongoose');

const savedMealSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, index: true },
    title: { type: String, required: true },
    subtitle: { type: String, default: '' },
    mealType: { type: String, enum: ['Breakfast', 'Lunch', 'Dinner', 'Snack'], default: 'Lunch' },
    cuisine: { type: String, default: 'Global' },
    prepMinutes: { type: Number, default: 20 },
    cookMinutes: { type: Number, default: 15 },
    servings: { type: Number, default: 1 },
    difficulty: { type: String, default: 'Easy' },
    tags: { type: [String], default: [] },
    macros: {
      calories: { type: Number, default: 0 },
      protein: { type: Number, default: 0 },
      carbs: { type: Number, default: 0 },
      fat: { type: Number, default: 0 },
      fiber: { type: Number, default: 0 },
    },
    ingredients: { type: [mongoose.Schema.Types.Mixed], default: [] },
    instructions: { type: [String], default: [] },
    chefNote: { type: String, default: '' },
    substitutions: { type: [String], default: [] },
    matchPercent: { type: Number, default: 0 },
    wasteSavedGrams: { type: Number, default: 0 },
    colorAccent: { type: String, default: '#2D6A4F' },
    source: { type: String, default: 'smart-local' },
    timesCooked: { type: Number, default: 0 },
  },
  { timestamps: true }
);

module.exports = mongoose.model('SavedMeal', savedMealSchema);
