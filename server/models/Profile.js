const mongoose = require('mongoose');

const profileSchema = new mongoose.Schema(
  {
    // Solo habrá un documento de perfil
    key: { type: String, default: 'main', unique: true },

    displayName: { type: String, default: 'Imchahinee', trim: true, maxlength: 80 },
    headline: { type: String, default: 'Desarrollador & Community Manager', trim: true, maxlength: 120 },
    shortBio: {
      type: String,
      default:
        'Construyo mods, plugins, bots de Discord y sitios web. Gestiono comunidades y eventos con más de 5 años de experiencia.',
      trim: true,
      maxlength: 300,
    },
    longBio: {
      type: String,
      default: '',
      trim: true,
      maxlength: 3000,
    },
    location: { type: String, default: '', trim: true, maxlength: 100 },
    availability: {
      type: String,
      enum: ['available', 'busy', 'open', 'not_looking'],
      default: 'open',
    },
    yearsDev: { type: Number, default: 3, min: 0, max: 50 },
    yearsCommunity: { type: Number, default: 5, min: 0, max: 50 },
    studiosCount: { type: Number, default: 5, min: 0, max: 100 },

    email: { type: String, default: 'Imchahinee@proton.me', trim: true },
    twitter: { type: String, default: 'https://x.com/chahinne_', trim: true },
    discordId: { type: String, default: '1541599778587025414', trim: true },
    github: { type: String, default: '', trim: true },
    website: { type: String, default: '', trim: true },

    skills: {
      type: [String],
      default: [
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
    },

    experience: {
      type: [
        {
          title: String,
          meta: String,
          description: String,
          order: { type: Number, default: 0 },
        },
      ],
      default: [],
    },

    avatar: { type: String, default: '', trim: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Profile', profileSchema);
