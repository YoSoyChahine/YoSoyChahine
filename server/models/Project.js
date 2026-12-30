const mongoose = require('mongoose');

const projectSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'El título es obligatorio'],
      trim: true,
      maxlength: 120,
    },
    description: {
      type: String,
      required: [true, 'La descripción es obligatoria'],
      trim: true,
      maxlength: 2000,
    },
    category: {
      type: String,
      enum: ['bot', 'web', 'mod', 'plugin', 'community', 'otro'],
      default: 'otro',
    },
    // Enlaces principales
    link: {
      type: String,
      trim: true,
      default: '',
    },
    github: {
      type: String,
      trim: true,
      default: '',
    },
    demo: {
      type: String,
      trim: true,
      default: '',
    },
    // Screenshots (URLs)
    screenshots: [
      {
        type: String,
        trim: true,
      },
    ],
    // Imagen de portada (opcional, si no se usa la primera screenshot)
    cover: {
      type: String,
      trim: true,
      default: '',
    },
    tags: [
      {
        type: String,
        trim: true,
      },
    ],
    featured: {
      type: Boolean,
      default: false,
    },
    order: {
      type: Number,
      default: 0,
    },
    published: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Project', projectSchema);
