const ACTIVITY_MULTIPLIERS = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
};

export const ACTIVITY_OPTIONS = [
  { value: 'sedentary', label: 'Mostly sitting' },
  { value: 'light', label: 'Lightly active (1–3 days/wk)' },
  { value: 'moderate', label: 'Moderately active (3–5 days/wk)' },
  { value: 'active', label: 'Very active (6–7 days/wk)' },
];

export function calculateFitnessTargets({
  weightKg = 70,
  heightCm = 172,
  age = 24,
  gender = 'male',
  activityLevel = 'moderate',
  fitnessGoal = 'Muscle Gain',
}) {
  const w = Math.max(30, Number(weightKg) || 70);
  const h = Math.max(120, Number(heightCm) || 172);
  const a = Math.max(14, Number(age) || 24);

  const heightM = h / 100;
  const bmi = Math.round((w / (heightM * heightM)) * 10) / 10;
  let bmiCategory = 'Healthy';
  if (bmi < 18.5) bmiCategory = 'Underweight';
  else if (bmi >= 25 && bmi < 30) bmiCategory = 'Overweight';
  else if (bmi >= 30) bmiCategory = 'Obese';

  const bmr =
    gender === 'female'
      ? 10 * w + 6.25 * h - 5 * a - 161
      : 10 * w + 6.25 * h - 5 * a + 5;

  const mult = ACTIVITY_MULTIPLIERS[activityLevel] || 1.55;
  const tdee = Math.round(bmr * mult);

  let targetCalories = tdee;
  let proteinPerKg = 1.6;
  if (fitnessGoal === 'Weight Loss') {
    targetCalories = Math.max(1200, tdee - 450);
    proteinPerKg = 1.8;
  } else if (fitnessGoal === 'Muscle Gain') {
    targetCalories = tdee + 300;
    proteinPerKg = 2.0;
  } else if (fitnessGoal === 'Athletic Energy') {
    targetCalories = tdee + 200;
    proteinPerKg = 1.7;
  }

  const dailyCalories = Math.round(targetCalories / 10) * 10;
  const dailyProtein = Math.round(w * proteinPerKg);
  const dailyFat = Math.round((dailyCalories * 0.25) / 9);
  const remainingCals = Math.max(0, dailyCalories - dailyProtein * 4 - dailyFat * 9);
  const dailyCarbs = Math.round(remainingCals / 4);

  return {
    bmi,
    bmiCategory,
    tdee,
    dailyCalories,
    dailyProtein,
    dailyCarbs,
    dailyFat,
  };
}
