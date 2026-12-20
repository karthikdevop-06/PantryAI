const mongoose = require('mongoose');

const pantryItemSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, index: true },
    name: { type: String, required: true, trim: true },
    quantity: { type: Number, required: true, default: 1, min: 0 },
    unit: { type: String, default: 'pcs', trim: true },
    category: {
      type: String,
      enum: ['Produce', 'Protein', 'Dairy', 'Grains', 'Legumes', 'Spices & Sauces', 'Nuts & Seeds', 'Other'],
      default: 'Other',
    },
    expiryDate: { type: String, default: '' },
    notes: { type: String, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('PantryItem', pantryItemSchema);
