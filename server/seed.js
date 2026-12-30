require('dotenv').config();
const mongoose = require('mongoose');
const Admin = require('./models/Admin');

async function seed() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error('Falta MONGODB_URI en .env');
    process.exit(1);
  }

  await mongoose.connect(uri);
  console.log('Conectado a MongoDB');

  const username = (process.env.ADMIN_USERNAME || 'admin').toLowerCase().trim();
  const password = process.env.ADMIN_PASSWORD;

  if (!password || password.length < 8) {
    console.error('ADMIN_PASSWORD debe tener al menos 8 caracteres');
    process.exit(1);
  }

  const existing = await Admin.findOne({ username });
  if (existing) {
    console.log(`Admin "${username}" ya existe. No se modifica.`);
  } else {
    const passwordHash = await Admin.hashPassword(password);
    await Admin.create({ username, passwordHash });
    console.log(`Admin "${username}" creado correctamente.`);
  }

  await mongoose.disconnect();
  console.log('Listo.');
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
