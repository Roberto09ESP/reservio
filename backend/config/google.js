// Configura Passport, la librería que gestiona el inicio de sesión con Google

const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const db = require('../db');

// Datos del usuario que usamos en la aplicación (google_id no se envía nunca)
const CAMPOS = 'id_usuario, nombre, email, rol, estado';

// Recibe el perfil de Google y devuelve el usuario de nuestra base de datos
async function buscarOCrearUsuario(perfil) {
  const email = perfil.emails[0].value;

  // 1. Buscamos por google_id: es alguien que ya ha entrado antes con Google
  const [porGoogle] = await db.execute(
    `SELECT ${CAMPOS} FROM usuarios WHERE google_id = ?`,
    [perfil.id]
  );
  if (porGoogle.length > 0) {
    return porGoogle[0];
  }

  // 2. Buscamos por email: ya estaba registrado, así que guardamos su google_id
  const [porEmail] = await db.execute(
    `SELECT ${CAMPOS} FROM usuarios WHERE email = ?`,
    [email]
  );
  if (porEmail.length > 0) {
    await db.execute(
      'UPDATE usuarios SET google_id = ? WHERE id_usuario = ?',
      [perfil.id, porEmail[0].id_usuario]
    );
    return porEmail[0];
  }

  // 3. No existe: lo creamos siempre como cliente (nunca como admin)
  const nombre = perfil.displayName || email;
  const [resultado] = await db.execute(
    "INSERT INTO usuarios (nombre, email, google_id, rol, estado) VALUES (?, ?, ?, 'cliente', 'activo')",
    [nombre, email, perfil.id]
  );
  return { id_usuario: resultado.insertId, nombre, email, rol: 'cliente', estado: 'activo' };
}

passport.use(new GoogleStrategy(
  {
    clientID: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    callbackURL: process.env.GOOGLE_CALLBACK_URL,
    state: true // Código aleatorio que comprueba que la respuesta es de nuestra petición
  },
  // Passport ejecuta esta función cuando Google confirma quién es la persona.
  // "terminar" recibe: (error, usuario). Con false se rechaza el acceso.
  async (accessToken, refreshToken, perfil, terminar) => {
    try {
      // Solo aceptamos emails que Google haya verificado
      if (!perfil.emails || !perfil.emails[0].verified) {
        return terminar(null, false);
      }

      const usuario = await buscarOCrearUsuario(perfil);

      // Un usuario inactivo no puede entrar
      terminar(null, usuario.estado === 'activo' ? usuario : false);
    } catch (error) {
      terminar(error);
    }
  }
));

// En la sesión guardamos solo el id del usuario...
passport.serializeUser((usuario, terminar) => {
  terminar(null, usuario.id_usuario);
});

// ...y en cada petición lo buscamos para tener sus datos al día en req.user
passport.deserializeUser(async (id_usuario, terminar) => {
  try {
    const [usuarios] = await db.execute(
      `SELECT ${CAMPOS} FROM usuarios WHERE id_usuario = ? AND estado = 'activo'`,
      [id_usuario]
    );
    terminar(null, usuarios[0] || false);
  } catch (error) {
    terminar(error);
  }
});

module.exports = passport;
