# Portfolio Imchahinee

Portafolio full-stack con panel de administración, MongoDB, tema claro/oscuro y perfil editable.

## Características

- Tema **claro / oscuro** (persistente + respeta preferencia del sistema)
- **Perfil editable** desde el admin (nombre, bios, ubicación, disponibilidad, stats, skills, experiencia, redes)
- Proyectos con screenshots, links, tags, categorías
- Seguridad reforzada: Helmet CSP, JWT HS256, bcrypt, rate-limits, validación de URLs, change-password
- Animaciones suaves (reveal, contadores, hovers)
- Health check `/api/health` para uptime

## Deploy en Render

1. Repo en GitHub → **New Web Service**
2. Build: `npm install` · Start: `npm start`
3. Variables de entorno (ver abajo)
4. Tras el primer deploy, en Shell de Render: `node server/seed.js`

## Variables de entorno (Render)

| Variable | Ejemplo / notas |
|----------|-----------------|
| `MONGODB_URI` | `mongodb+srv://user:pass@cluster.../portfolio?...` |
| `JWT_SECRET` | Cadena **≥ 32 caracteres** aleatoria |
| `ADMIN_USERNAME` | `admin` (solo para seed) |
| `ADMIN_PASSWORD` | Mín. 8 caracteres (solo para seed) |
| `CORS_ORIGIN` | `https://tu-servicio.onrender.com` |
| `NODE_ENV` | `production` |
| `PORT` | Render lo asigna solo; no hace falta |

## Uso

- Sitio: `/`
- Admin: `/admin`
  - Proyectos, Perfil, Seguridad (cambiar contraseña)
