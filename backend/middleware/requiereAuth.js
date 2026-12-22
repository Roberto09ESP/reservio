// Middleware: solo deja pasar a quien ha iniciado sesión.
// Ejemplo de uso:  router.post('/', requiereAuth, async (req, res) => { ... })

function requiereAuth(req, res, next) {
  // Passport rellena req.user cuando hay una sesión válida
  if (!req.user) {
    return res.status(401).json({ ok: false, error: 'No has iniciado sesión' });
  }

  next(); // Hay sesión: continúa con la ruta
}

module.exports = requiereAuth;
