
const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');

// Lettura pubblica
router.get('/', async (req, res) => {
  try {
    const Skill = require('../models/Skill');
    const skills = await Skill.find({});
    res.json(skills);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const Skill = require('../models/Skill');
    const skill = await Skill.findById(req.params.id);
    if (!skill) return res.status(404).json({ error: 'Skill non trovata' });
    res.json(skill);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Scrittura protetta
router.post('/', authenticateToken, async (req, res) => {
  try {
    const Skill = require('../models/Skill');
    const skill = new Skill({ ...req.body, user: req.user.id });
    await skill.save();
    res.status(201).json(skill);
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

router.put('/:id', authenticateToken, async (req, res) => {
  try {
    const Skill = require('../models/Skill');
    const skill = await Skill.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!skill) return res.status(404).json({ error: 'Skill non trovata' });
    res.json(skill);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const Skill = require('../models/Skill');
    await Skill.findByIdAndDelete(req.params.id);
    res.json({ message: 'Skill eliminata' });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;
