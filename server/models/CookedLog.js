const mongoose = require('mongoose');

const cookedLogSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, index: true },
    date: { type: String, required: true },
    title: { type: String, required: true },
    mealType: { type: String, default: 'Lunch' },
    cuisine: { type: String, default: 'Global' },
    calories: { type: Number, default: 0 },
    protein: { type: Number, default: 0 },
    carbs: { type: Number, default: 0 },
    fat: { type: Number, default: 0 },
    wasteSavedGrams: { type: Number, default: 0 },
    deductedCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

module.exports = mongoose.model('CookedLog', cookedLogSchema);
