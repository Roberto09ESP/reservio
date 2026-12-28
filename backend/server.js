const path = require('path');
// Archivo principal: arranca el servidor de Reservio

require('dotenv').config(); // Lee el archivo .env (tiene que ir lo primero)

const express = require('express');
const cors = require('cors');
const session = require('express-session');
const passport = require('./config/google');
const FRONTEND_URL = require('./config/frontend');

const app = express();

// Muestra el JSON con sangría de 2 espacios, para leerlo bien en el navegador
app.set('json spaces', 2);

// Render recibe la visita por HTTPS y nos la pasa por HTTP.
// Con esto, Express se fía de Render para saber que la conexión original era segura.
app.set('trust proxy', 1);

// CORS: solo se aceptan llamadas a la API desde la dirección de nuestra web.
// credentials: true permite que el navegador envíe la cookie de sesión.
app.use(cors({ origin: FRONTEND_URL, credentials: true }));
app.use(express.json()); // Permite recibir datos en formato JSON

// Sesión: el navegador guarda una cookie con un identificador y el servidor
// recuerda a qué usuario pertenece. Si se reinicia el servidor, hay que volver a entrar.
app.use(session({
  secret: process.env.SESSION_SECRET, // Clave para firmar la cookie
  resave: false,                      // No guarda la sesión si no ha cambiado
  saveUninitialized: false,           // No crea sesiones vacías
  cookie: {
    httpOnly: true,                   // El JavaScript de la página no puede leerla
    secure: 'auto',                   // Con HTTPS (Render) la cookie es segura; en local, normal
    sameSite: 'lax',                  // No se envía en peticiones POST desde otras webs
    maxAge: 1000 * 60 * 60 * 24       // Dura 1 día (en milisegundos)
  }
}));
app.use(passport.session()); // Si hay sesión, pone los datos del usuario en req.user

// Cada grupo de rutas está en su propio archivo
app.use('/api/auth', require('./rutas/auth'));
app.use('/api/clases', require('./rutas/clases'));
app.use('/api/reservas', require('./rutas/reservas'));

app.use(express.static(path.join(__dirname, '..', 'frontend')));

// Si la petición llega hasta aquí, ninguna ruta anterior la ha atendido.
// Por eso este bloque tiene que ir después de todas las rutas.
app.use((req, res) => {
  res.status(404).json({ ok: false, error: 'Ruta no encontrada' });
});

// Si algo falla en cualquier ruta (por ejemplo, la base de datos está apagada),
// Express salta aquí. El detalle se ve en la consola, no se envía al cliente.
app.use((error, req, res, next) => {
  console.error(error);
  res.status(error.status || 500).json({ ok: false, error: 'No se ha podido procesar la petición' });
});


const puerto = process.env.PORT || 3000;

app.listen(puerto, () => {
  console.log(`Servidor de Reservio en http://localhost:${puerto}`);
});

