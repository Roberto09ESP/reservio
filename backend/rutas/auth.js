// Rutas de /api/auth (inicio y cierre de sesión)

const express = require('express');
const passport = require('../config/google');
const requiereAuth = require('../middleware/requiereAuth');
const FRONTEND_URL = require('../config/frontend');

const router = express.Router();

// GET /api/auth/google -> envía al usuario a la pantalla de Google
// scope: los datos que pedimos (nombre y email)
router.get('/google', passport.authenticate('google', { scope: ['profile', 'email'] }));

// GET /api/auth/google/callback -> Google devuelve aquí al usuario
router.get(
  '/google/callback',
  passport.authenticate('google', { failWithError: true }),
  // Si todo va bien, Passport ya ha guardado la sesión.
  // Devolvemos al usuario a la web, que está en otro puerto.
  (req, res) => {
    res.redirect(FRONTEND_URL);
  },
  // Si se rechaza el acceso (ha cancelado, está inactivo...), respondemos 401.
  // Los demás fallos pasan al control de errores de server.js.
  (error, req, res, next) => {
    if (error.name !== 'AuthenticationError') {
      return next(error);
    }
    res.status(401).json({ ok: false, error: 'No se ha podido iniciar sesión con Google' });
  }
);

// GET /api/auth/me -> datos del usuario que ha iniciado sesión
router.get('/me', requiereAuth, (req, res) => {
  res.json({ ok: true, data: req.user });
});

// POST /api/auth/logout -> cierra la sesión
router.post('/logout', (req, res, next) => {
  req.logout((error) => {
    if (error) {
      return next(error);
    }
    res.json({ ok: true, data: { mensaje: 'Sesión cerrada' } });
  });
});

module.exports = router;

