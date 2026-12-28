// Dirección del front-end. La usan server.js (CORS) y rutas/auth.js (volver tras el login).
// La web la sirve el propio back-end, así que por defecto es su misma dirección.
// En Render se pone la URL pública. Quitamos la barra final, porque CORS no la admite.
const FRONTEND_URL = (process.env.FRONTEND_URL || 'http://localhost:3000').replace(/\/$/, '');

module.exports = FRONTEND_URL;
