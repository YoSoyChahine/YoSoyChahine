const express = require('express');
const Profile = require('../models/Profile');
const auth = require('../middleware/auth');

const router = express.Router();

const DEFAULT_PROFILE = {
  key: 'main',
  displayName: 'Imchahinee',
  headline: 'Desarrollador & Community Manager',
  shortBio:
    'Construyo mods, plugins, bots de Discord y sitios web. Gestiono comunidades y eventos con más de 5 años de experiencia.',
  longBio:
    'Soy Imchahinee, desarrollador especializado en mods, plugins, bots de Discord y páginas web, con más de 3 años de experiencia técnica.\n\nTambién soy manager de eventos, servidores y comunidades, además de moderador, con más de 5 años gestionando espacios online.\n\nActualmente trabajo como desarrollador en Topstudios, Peek Studios, Insinded Productions y Meteor Studios, y ofrezco soporte en Honey Studios.',
  location: '',
  availability: 'open',
  yearsDev: 3,
  yearsCommunity: 5,
  studiosCount: 5,
  email: 'Imchahinee@proton.me',
  twitter: 'https://x.com/chahinne_',
  discordId: '1541599778587025414',
  github: '',
  website: '',
  skills: [
    'Python',
    'JavaScript',
    'CSS',
    'Electron',
    'MongoDB',
    'Render',
    'Railway',
    'Discord.js / Bots',
    'Mods & Plugins',
    'Community Management',
    'Event Management',
    'Moderación',
  ],
  experience: [
    {
      title: 'Desarrollador',
      meta: 'Topstudios · Peek Studios · Insinded Productions · Meteor Studios',
      description: 'Desarrollo de soluciones técnicas: bots, plugins, herramientas internas y sitios web para los estudios.',
      order: 0,
    },
    {
      title: 'Soporte técnico',
      meta: 'Honey Studios',
      description: 'Soporte y mantenimiento de sistemas y comunidades asociadas al estudio.',
      order: 1,
    },
    {
      title: 'Community Manager & Moderador',
      meta: '5+ años',
      description: 'Gestión de servidores, eventos, moderación y crecimiento de comunidades online.',
      order: 2,
    },
    {
      title: 'Desarrollador independiente',
      meta: '3+ años',
      description: 'Creación de mods, plugins, bots de Discord y páginas web a medida.',
      order: 3,
    },
  ],
  avatar: '',
};

async function getOrCreateProfile() {
  let profile = await Profile.findOne({ key: 'main' });
  if (!profile) {
    profile = await Profile.create(DEFAULT_PROFILE);
  }
  return profile;
}

// Público
router.get('/', async (_req, res) => {
  try {
    const profile = await getOrCreateProfile();
    res.json(profile);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al obtener perfil' });
  }
});

// Admin update
router.put('/', auth, async (req, res) => {
  try {
    const allowed = [
      'displayName',
      'headline',
      'shortBio',
      'longBio',
      'location',
      'availability',
      'yearsDev',
      'yearsCommunity',
      'studiosCount',
      'email',
      'twitter',
      'discordId',
      'github',
      'website',
      'skills',
      'experience',
      'avatar',
    ];
    const data = {};
    for (const key of allowed) {
      if (req.body[key] !== undefined) data[key] = req.body[key];
    }

    if (Array.isArray(data.skills)) {
      data.skills = data.skills.map((s) => String(s).trim()).filter(Boolean).slice(0, 30);
    }
    if (Array.isArray(data.experience)) {
      data.experience = data.experience
        .slice(0, 20)
        .map((e, i) => ({
          title: String(e.title || '').slice(0, 120),
          meta: String(e.meta || '').slice(0, 200),
          description: String(e.description || '').slice(0, 1000),
          order: typeof e.order === 'number' ? e.order : i,
        }));
    }
    if (typeof data.yearsDev === 'number') data.yearsDev = Math.min(50, Math.max(0, data.yearsDev));
    if (typeof data.yearsCommunity === 'number')
      data.yearsCommunity = Math.min(50, Math.max(0, data.yearsCommunity));
    if (typeof data.studiosCount === 'number')
      data.studiosCount = Math.min(100, Math.max(0, data.studiosCount));

    const profile = await Profile.findOneAndUpdate({ key: 'main' }, data, {
      new: true,
      upsert: true,
      runValidators: true,
      setDefaultsOnInsert: true,
    });
    res.json(profile);
  } catch (err) {
    console.error(err);
    res.status(400).json({ error: err.message || 'Error al actualizar perfil' });
  }
});

module.exports = router;
