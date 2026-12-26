// Dirección del front-end. La usan server.js (CORS) y rutas/auth.js (volver tras el login).
// Si no está en .env, se usa la dirección de desarrollo.
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5500';

module.exports = FRONTEND_URL;
