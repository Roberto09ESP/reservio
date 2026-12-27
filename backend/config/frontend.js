// Dirección del front-end. La usan server.js (CORS) y rutas/auth.js (volver tras el login).
// La web la sirve el propio back-end, así que por defecto es su misma dirección.
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:3000';

module.exports = FRONTEND_URL;
