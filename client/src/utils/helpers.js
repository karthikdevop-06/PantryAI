export function getTodayIso() {
  return new Date().toISOString().split('T')[0];
}

export function getFreshnessMeta(daysLeft) {
  if (daysLeft === undefined || daysLeft === null || daysLeft > 100) {
    return { label: '', tone: 'neutral' };
  }
  if (daysLeft < 0) return { label: 'Expired', tone: 'danger' };
  if (daysLeft === 0) return { label: 'Today', tone: 'danger' };
  if (daysLeft === 1) return { label: '1d left', tone: 'warning' };
  if (daysLeft <= 3) return { label: `${daysLeft}d left`, tone: 'warning' };
  return { label: '', tone: 'good' };
}

export function extractMinutes(stepText) {
  const match = String(stepText || '').match(/(\d+)\s*(?:–|-|to)?\s*\d*\s*(?:min|minute|minutes)\b/i);
  if (!match) return null;
  const num = Number(match[1]);
  return num > 0 && num <= 60 ? num : null;
}

export const REGIONS = [
  { value: 'India', label: 'India (All)' },
  { value: 'South India', label: 'South India' },
  { value: 'North India', label: 'North India' },
  { value: 'Global', label: 'Global / Western' },
];

export const MEAL_TYPES = ['Breakfast', 'Lunch', 'Dinner', 'Snack'];

export const FITNESS_GOALS = [
  'Muscle Gain',
  'Weight Loss',
  'Maintenance',
  'Athletic Energy',
  'General Wellness',
];

export const DIETARY_OPTIONS = [
  'None',
  'Vegetarian',
  'Vegan',
  'Eggetarian',
  'Keto',
  'Low-Carb',
  'Gluten-Free',
  'Dairy-Free',
];

export const QUICK_STAPLES_BY_REGION = {
  India: [
    { name: 'Rice', quantity: 500, unit: 'g', category: 'Grains', days: 180 },
    { name: 'Atta (Wheat Flour)', quantity: 500, unit: 'g', category: 'Grains', days: 120 },
    { name: 'Toor Dal', quantity: 500, unit: 'g', category: 'Legumes', days: 150 },
    { name: 'Poha', quantity: 300, unit: 'g', category: 'Grains', days: 90 },
    { name: 'Rava (Sooji)', quantity: 300, unit: 'g', category: 'Grains', days: 90 },
    { name: 'Eggs', quantity: 6, unit: 'pcs', category: 'Protein', days: 8 },
    { name: 'Chicken', quantity: 500, unit: 'g', category: 'Protein', days: 3 },
    { name: 'Paneer', quantity: 200, unit: 'g', category: 'Dairy', days: 4 },
    { name: 'Curd (Dahi)', quantity: 400, unit: 'g', category: 'Dairy', days: 4 },
    { name: 'Milk', quantity: 500, unit: 'ml', category: 'Dairy', days: 3 },
    { name: 'Onions', quantity: 4, unit: 'pcs', category: 'Produce', days: 14 },
    { name: 'Tomatoes', quantity: 4, unit: 'pcs', category: 'Produce', days: 5 },
    { name: 'Potatoes', quantity: 4, unit: 'pcs', category: 'Produce', days: 15 },
    { name: 'Spinach (Palak)', quantity: 200, unit: 'g', category: 'Produce', days: 2 },
    { name: 'Green Chilli', quantity: 8, unit: 'pcs', category: 'Produce', days: 6 },
    { name: 'Peanuts', quantity: 150, unit: 'g', category: 'Nuts & Seeds', days: 120 },
    { name: 'Banana', quantity: 4, unit: 'pcs', category: 'Produce', days: 3 },
    { name: 'Bread', quantity: 6, unit: 'slices', category: 'Grains', days: 4 },
  ],
  Global: [
    { name: 'Eggs', quantity: 6, unit: 'pcs', category: 'Protein', days: 10 },
    { name: 'Chicken', quantity: 500, unit: 'g', category: 'Protein', days: 3 },
    { name: 'Rice', quantity: 500, unit: 'g', category: 'Grains', days: 180 },
    { name: 'Oats', quantity: 500, unit: 'g', category: 'Grains', days: 120 },
    { name: 'Bread', quantity: 8, unit: 'slices', category: 'Grains', days: 5 },
    { name: 'Milk', quantity: 1000, unit: 'ml', category: 'Dairy', days: 5 },
    { name: 'Tomatoes', quantity: 4, unit: 'pcs', category: 'Produce', days: 5 },
    { name: 'Onions', quantity: 3, unit: 'pcs', category: 'Produce', days: 14 },
    { name: 'Potatoes', quantity: 4, unit: 'pcs', category: 'Produce', days: 15 },
    { name: 'Spinach (Palak)', quantity: 200, unit: 'g', category: 'Produce', days: 3 },
    { name: 'Garlic', quantity: 1, unit: 'bulb', category: 'Produce', days: 20 },
    { name: 'Banana', quantity: 4, unit: 'pcs', category: 'Produce', days: 3 },
  ],
};

export function getQuickStaplesForRegion(region) {
  if (region === 'Global') return QUICK_STAPLES_BY_REGION.Global;
  return QUICK_STAPLES_BY_REGION.India;
}
