const express = require('express');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

// Nutrient database per 100g baseline
const foodDatabase = {
  'chicken breast':  { calories: 165, protein: 31.0, carbs: 0.0,  fat: 3.6  },
  'rice':            { calories: 130, protein: 2.7,  carbs: 28.0, fat: 0.3  },
  'brown rice':      { calories: 216, protein: 5.0,  carbs: 45.0, fat: 1.8  },
  'egg':             { calories: 155, protein: 13.0, carbs: 1.1,  fat: 11.0 },
  'banana':          { calories: 89,  protein: 1.1,  carbs: 23.0, fat: 0.3  },
  'oats':            { calories: 389, protein: 17.0, carbs: 66.0, fat: 7.0  },
  'milk':            { calories: 61,  protein: 3.2,  carbs: 4.8,  fat: 3.3  },
  'bread':           { calories: 265, protein: 9.0,  carbs: 49.0, fat: 3.2  },
  'apple':           { calories: 52,  protein: 0.3,  carbs: 14.0, fat: 0.2  },
  'salmon':          { calories: 208, protein: 20.0, carbs: 0.0,  fat: 13.0 },
  'potato':          { calories: 77,  protein: 2.0,  carbs: 17.0, fat: 0.1  },
  'broccoli':        { calories: 34,  protein: 2.8,  carbs: 7.0,  fat: 0.4  },
  'cheese':          { calories: 402, protein: 25.0, carbs: 1.3,  fat: 33.0 },
  'yogurt':          { calories: 59,  protein: 10.0, carbs: 3.6,  fat: 0.4  },
  'almonds':         { calories: 579, protein: 21.0, carbs: 22.0, fat: 50.0 },
  'pasta':           { calories: 131, protein: 5.0,  carbs: 25.0, fat: 1.1  },
  'tuna':            { calories: 116, protein: 25.5, carbs: 0.0,  fat: 0.5  },
  'avocado':         { calories: 160, protein: 2.0,  carbs: 9.0,  fat: 15.0 },
  'sweet potato':    { calories: 86,  protein: 1.6,  carbs: 20.0, fat: 0.1  },
  'spinach':         { calories: 23,  protein: 2.9,  carbs: 3.6,  fat: 0.4  },
  'peanut butter':   { calories: 588, protein: 25.0, carbs: 20.0, fat: 50.0 },
  'whey protein':    { calories: 400, protein: 80.0, carbs: 8.0,  fat: 7.0  },
  'orange':          { calories: 47,  protein: 0.9,  carbs: 12.0, fat: 0.1  },
  'beef':            { calories: 250, protein: 26.0, carbs: 0.0,  fat: 17.0 },
  'lentils':         { calories: 116, protein: 9.0,  carbs: 20.0, fat: 0.4  },
};

// Goal targets: calorie budget + macro targets per goal
const goalTargets = {
  'Weight Loss':  { calories: 1500, protein: 120, carbs: 150, fat: 50  },
  'Maintenance':  { calories: 2000, protein: 100, carbs: 250, fat: 67  },
  'Muscle Gain':  { calories: 2800, protein: 175, carbs: 350, fat: 78  },
};

// Mock scan presets (simulating AI food photo scanner)
const mockScanPresets = [
  { food: 'chicken breast', weight: 200 },
  { food: 'rice',           weight: 150 },
  { food: 'salmon',         weight: 180 },
  { food: 'oats',           weight: 100 },
  { food: 'banana',         weight: 120 },
  { food: 'egg',            weight: 60  },
  { food: 'sweet potato',   weight: 170 },
];

// GET /api/foods — return all supported food names
app.get('/api/foods', (req, res) => {
  res.json(Object.keys(foodDatabase));
});

// GET /api/goals — return all goal targets
app.get('/api/goals', (req, res) => {
  res.json(goalTargets);
});

// POST /api/calculate — scale nutrients by portion weight
app.post('/api/calculate', (req, res) => {
  const { food, weight } = req.body;

  if (!food || typeof food !== 'string' || food.trim() === '') {
    return res.status(400).json({ error: 'Food name is required.' });
  }
  if (!weight || isNaN(weight) || Number(weight) <= 0) {
    return res.status(400).json({ error: 'Weight must be a positive number.' });
  }

  const key = food.toLowerCase().trim();
  const base = foodDatabase[key];

  if (!base) {
    const suggestions = Object.keys(foodDatabase).slice(0, 6).join(', ');
    return res.status(404).json({
      error: `"${food}" not found. Try: ${suggestions}…`,
    });
  }

  const scale = Number(weight) / 100;

  return res.json({
    calories: Math.round(base.calories * scale * 10) / 10,
    protein:  Math.round(base.protein  * scale * 10) / 10,
    carbs:    Math.round(base.carbs    * scale * 10) / 10,
    fat:      Math.round(base.fat      * scale * 10) / 10,
  });
});

// GET /api/mock-scan — simulate AI image scan with random preset
app.get('/api/mock-scan', (req, res) => {
  const preset = mockScanPresets[Math.floor(Math.random() * mockScanPresets.length)];
  res.json(preset);
});

// POST /api/validate-budget — check totals against a goal threshold
app.post('/api/validate-budget', (req, res) => {
  const { goal, totalCalories } = req.body;
  const target = goalTargets[goal];

  if (!target) {
    return res.status(400).json({ error: 'Invalid goal. Choose Weight Loss, Maintenance, or Muscle Gain.' });
  }

  const exceeded  = Number(totalCalories) > target.calories;
  const remaining = target.calories - Number(totalCalories);
  const percentage = Math.min(Math.round((Number(totalCalories) / target.calories) * 100), 100);

  res.json({ exceeded, remaining, percentage, target });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Calorie Tracker API running on http://localhost:${PORT}`));
