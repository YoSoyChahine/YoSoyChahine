const express = require('express');
const Project = require('../models/Project');
const auth = require('../middleware/auth');

const router = express.Router();

function isHttpUrl(s) {
  if (!s) return true;
  try {
    const u = new URL(s);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

// Público: listar proyectos publicados
router.get('/', async (req, res) => {
  try {
    const projects = await Project.find({ published: true })
      .sort({ featured: -1, order: 1, createdAt: -1 })
      .lean();
    res.json(projects);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al obtener proyectos' });
  }
});

// Admin: listar todos
router.get('/admin/all', auth, async (req, res) => {
  try {
    const projects = await Project.find().sort({ order: 1, createdAt: -1 }).lean();
    res.json(projects);
  } catch (err) {
    res.status(500).json({ error: 'Error al obtener proyectos' });
  }
});

// Público: un proyecto por id
router.get('/:id', async (req, res) => {
  try {
    if (!/^[a-fA-F0-9]{24}$/.test(req.params.id)) {
      return res.status(400).json({ error: 'ID inválido' });
    }
    const project = await Project.findOne({ _id: req.params.id, published: true }).lean();
    if (!project) return res.status(404).json({ error: 'Proyecto no encontrado' });
    res.json(project);
  } catch (err) {
    res.status(400).json({ error: 'ID inválido' });
  }
});

router.post('/', auth, async (req, res) => {
  try {
    const data = sanitizeProject(req.body);
    const project = await Project.create(data);
    res.status(201).json(project);
  } catch (err) {
    console.error(err);
    res.status(400).json({ error: err.message || 'Error al crear proyecto' });
  }
});

router.put('/:id', auth, async (req, res) => {
  try {
    if (!/^[a-fA-F0-9]{24}$/.test(req.params.id)) {
      return res.status(400).json({ error: 'ID inválido' });
    }
    const data = sanitizeProject(req.body);
    const project = await Project.findByIdAndUpdate(req.params.id, data, {
      new: true,
      runValidators: true,
    });
    if (!project) return res.status(404).json({ error: 'Proyecto no encontrado' });
    res.json(project);
  } catch (err) {
    res.status(400).json({ error: err.message || 'Error al actualizar' });
  }
});

router.delete('/:id', auth, async (req, res) => {
  try {
    if (!/^[a-fA-F0-9]{24}$/.test(req.params.id)) {
      return res.status(400).json({ error: 'ID inválido' });
    }
    const project = await Project.findByIdAndDelete(req.params.id);
    if (!project) return res.status(404).json({ error: 'Proyecto no encontrado' });
    res.json({ ok: true });
  } catch (err) {
    res.status(400).json({ error: 'Error al eliminar' });
  }
});

function sanitizeProject(body) {
  const allowed = [
    'title',
    'description',
    'category',
    'link',
    'github',
    'demo',
    'screenshots',
    'cover',
    'tags',
    'featured',
    'order',
    'published',
  ];
  const data = {};
  for (const key of allowed) {
    if (body[key] !== undefined) data[key] = body[key];
  }

  for (const urlField of ['link', 'github', 'demo', 'cover']) {
    if (data[urlField] && !isHttpUrl(data[urlField])) {
      throw new Error(`URL inválida en ${urlField}`);
    }
  }

  if (Array.isArray(data.screenshots)) {
    data.screenshots = data.screenshots
      .map((s) => String(s).trim())
      .filter(Boolean)
      .slice(0, 12);
    for (const s of data.screenshots) {
      if (!isHttpUrl(s)) throw new Error('URL de screenshot inválida');
    }
  }
  if (Array.isArray(data.tags)) {
    data.tags = data.tags.map((t) => String(t).trim()).filter(Boolean).slice(0, 10);
  }
  if (typeof data.title === 'string') data.title = data.title.trim().slice(0, 120);
  if (typeof data.description === 'string') data.description = data.description.trim().slice(0, 2000);
  return data;
}

module.exports = router;
