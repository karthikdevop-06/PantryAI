const mongoose = require('mongoose');

const userProfileSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, unique: true, index: true },
    name: { type: String, default: 'Chef' },
    trackGoals: { type: Boolean, default: false },
    fitnessSetupDone: { type: Boolean, default: false },
    weightKg: { type: Number, default: 70 },
    heightCm: { type: Number, default: 172 },
    age: { type: Number, default: 24 },
    gender: { type: String, enum: ['male', 'female'], default: 'male' },
    activityLevel: { type: String, enum: ['sedentary', 'light', 'moderate', 'active'], default: 'moderate' },
    bmi: { type: Number, default: 23.7 },
    bmiCategory: { type: String, default: 'Healthy' },
    tdee: { type: Number, default: 2500 },
    language: { type: String, default: 'en' },
    region: {
      type: String,
      enum: ['India', 'South India', 'North India', 'Global'],
      default: 'India',
    },
    fitnessGoal: {
      type: String,
      enum: ['Muscle Gain', 'Weight Loss', 'Maintenance', 'Athletic Energy', 'General Wellness'],
      default: 'Muscle Gain',
    },
    dailyCalories: { type: Number, default: 2200 },
    dailyProtein: { type: Number, default: 140 },
    dailyCarbs: { type: Number, default: 230 },
    dailyFat: { type: Number, default: 70 },
    dietaryPreference: {
      type: String,
      enum: ['None', 'Vegetarian', 'Vegan', 'Eggetarian', 'Keto', 'Low-Carb', 'Gluten-Free', 'Dairy-Free'],
      default: 'None',
    },
    preferredCuisines: {
      type: [String],
      default: ['Indian', 'Mediterranean', 'Asian'],
    },
    allergies: {
      type: [String],
      default: [],
    },
    maxPrepMinutes: { type: Number, default: 35 },
    skillLevel: {
      type: String,
      enum: ['Beginner', 'Intermediate', 'Home Chef'],
      default: 'Intermediate',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('UserProfile', userProfileSchema);
