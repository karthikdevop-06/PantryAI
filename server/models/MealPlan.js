const mongoose = require('mongoose');

const mealSnapshotSchema = new mongoose.Schema(
  {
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
    ingredients: [
      {
        name: String,
        amount: String,
        inPantry: { type: Boolean, default: false },
        expiring: { type: Boolean, default: false },
      },
    ],
    instructions: { type: [String], default: [] },
    chefNote: { type: String, default: '' },
    substitutions: { type: [String], default: [] },
    matchPercent: { type: Number, default: 0 },
    wasteSavedGrams: { type: Number, default: 0 },
    colorAccent: { type: String, default: '#2D6A4F' },
    source: { type: String, default: 'smart-local' },
  },
  { _id: false }
);

const mealPlanSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, index: true },
    date: { type: String, required: true },
    slot: { type: String, enum: ['Breakfast', 'Lunch', 'Dinner', 'Snack'], required: true },
    meal: { type: mealSnapshotSchema, required: true },
    status: { type: String, enum: ['planned', 'cooked'], default: 'planned' },
    cookedAt: { type: String, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('MealPlan', mealPlanSchema);
