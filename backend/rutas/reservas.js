// Rutas de /api/reservas
// Los "?" de las consultas se rellenan con los valores de la lista que va detrás.
// Así los datos del usuario nunca se mezclan con el SQL (evita la inyección SQL).
//
// Todas las respuestas tienen el mismo formato:
//   Si va bien:  { ok: true, data: ... }
//   Si hay error: { ok: false, error: "..." }

const express = require('express');
const db = require('../db');
const requiereAuth = require('../middleware/requiereAuth');
const { enviarTelegram } = require('../src/services/telegram');

const router = express.Router();

// Todas las rutas de este archivo necesitan haber iniciado sesión.
// A partir de aquí, req.user.id_usuario es siempre el usuario de la sesión.
router.use(requiereAuth);

// Comprueba que un id sea un número entero positivo (1, 2, 3...).
// La expresión significa: empieza por 1-9 y después solo puede llevar cifras.
// Así rechaza 0, -1, 2.5, "abc" o un dato que no se ha enviado.
function esEnteroPositivo(valor) {
  return /^[1-9][0-9]*$/.test(String(valor));
}

// Comprueba si un usuario puede reservar una clase.
// Devuelve null si todo está bien, o el problema encontrado.
// La usan POST (crear) y PUT (modificar). En PUT se pasa también el id de la
// propia reserva para no contarla; en POST vale 0 porque aún no existe.
async function buscarProblema(id_usuario, id_clase, id_reserva = 0) {
  // 1. La clase tiene que existir, estar programada y no haber empezado.
  // TIMESTAMP une la fecha y la hora; ya_empezada vale 1 si ese momento ya ha pasado.
  const [clases] = await db.execute(
    'SELECT *, TIMESTAMP(fecha, hora_inicio) <= NOW() AS ya_empezada FROM clases WHERE id_clase = ?',
    [id_clase]
  );
  const clase = clases[0];

  if (!clase) {
    return { codigo: 404, mensaje: 'La clase no existe' };
  }
  if (clase.estado !== 'programada') {
    return { codigo: 409, mensaje: 'La clase no está programada' };
  }
  if (clase.ya_empezada) {
    return { codigo: 409, mensaje: 'La clase ya ha empezado o ya ha pasado' };
  }

  // Buscamos las reservas confirmadas que ya tiene esa clase
  const [reservas] = await db.execute(
    "SELECT id_usuario FROM reservas WHERE id_clase = ? AND estado = 'confirmada' AND id_reserva <> ?",
    [id_clase, id_reserva]
  );

  // 2. El usuario no puede tener ya una reserva confirmada en esa clase
  if (reservas.some((reserva) => reserva.id_usuario === Number(id_usuario))) {
    return { codigo: 409, mensaje: 'El usuario ya tiene una reserva en esta clase' };
  }

  // 3. Tienen que quedar plazas libres
  if (reservas.length >= clase.plazas_totales) {
    return { codigo: 409, mensaje: 'No quedan plazas libres' };
  }

  return null;
}

// Avisa por Telegram de una reserva creada o cancelada.
// Se llama sin "await": el usuario recibe su respuesta sin esperar a Telegram.
// El try/catch evita que un fallo al buscar los datos afecte a la reserva.
async function avisarReserva(titulo, id_reserva) {
  try {
    const [filas] = await db.execute(`
      SELECT u.nombre AS usuario, a.nombre AS actividad, c.fecha, c.hora_inicio
      FROM reservas r
      JOIN usuarios u ON u.id_usuario = r.id_usuario
      JOIN clases c ON c.id_clase = r.id_clase
      JOIN actividades a ON a.id_actividad = c.id_actividad
      WHERE r.id_reserva = ?
    `, [id_reserva]);
    const datos = filas[0];

    await enviarTelegram(
      `${titulo}\n` +
      `Cliente: ${datos.usuario}\n` +
      `Clase: ${datos.actividad}\n` +
      `Fecha: ${datos.fecha} a las ${datos.hora_inicio.slice(0, 5)}`
    );
  } catch (error) {
    console.error('No se ha podido preparar el aviso:', error.message);
  }
}

// GET /api/reservas -> lista de MIS reservas con usuario, clase y actividad
router.get('/', async (req, res) => {
  const [reservas] = await db.execute(`
    SELECT r.id_reserva,
           r.fecha_reserva,
           r.estado,
           u.id_usuario,
           u.nombre AS usuario,
           u.email,
           c.id_clase,
           c.fecha,
           c.hora_inicio,
           c.hora_fin,
           a.nombre AS actividad
    FROM reservas r
    JOIN usuarios u ON u.id_usuario = r.id_usuario
    JOIN clases c ON c.id_clase = r.id_clase
    JOIN actividades a ON a.id_actividad = c.id_actividad
    WHERE r.id_usuario = ?
    ORDER BY r.id_reserva
  `, [req.user.id_usuario]);

  res.json({ ok: true, data: reservas });
});

// POST /api/reservas -> crea una reserva
// Recibe: { "id_clase": 3 }
router.post('/', async (req, res) => {
  const { id_clase } = req.body || {};

  // El usuario sale de la sesión, nunca de los datos enviados.
  // Así nadie puede reservar en nombre de otra persona.
  const id_usuario = req.user.id_usuario;

  // Antes de consultar la base de datos, comprobamos que el id es válido
  if (!esEnteroPositivo(id_clase)) {
    return res.status(400).json({ ok: false, error: 'id_clase debe ser un entero positivo' });
  }

  // Comprobamos la clase, las plazas y que la reserva no esté repetida
  const problema = await buscarProblema(id_usuario, id_clase);
  if (problema) {
    return res.status(problema.codigo).json({ ok: false, error: problema.mensaje });
  }

  // Todo correcto: guardamos la reserva
  const [resultado] = await db.execute(
    "INSERT INTO reservas (id_usuario, id_clase, fecha_reserva, estado) VALUES (?, ?, NOW(), 'confirmada')",
    [id_usuario, id_clase]
  );

  avisarReserva('✅ Nueva reserva', resultado.insertId);

  res.status(201).json({ ok: true, data: { mensaje: 'Reserva creada', id_reserva: resultado.insertId } });
});

// PUT /api/reservas/:id -> cambia el estado y/o la clase de una reserva
// Recibe: { "estado": "cancelada" }  o  { "id_clase": 5 }  o los dos
router.put('/:id', async (req, res) => {
  const datos = req.body || {};

  // El id de la URL tiene que ser válido
  if (!esEnteroPositivo(req.params.id)) {
    return res.status(400).json({ ok: false, error: 'El id debe ser un entero positivo' });
  }

  // Hay que enviar al menos un dato para modificar
  if (datos.estado === undefined && datos.id_clase === undefined) {
    return res.status(400).json({ ok: false, error: 'Hay que enviar estado o id_clase' });
  }

  // Si se envía el estado, solo puede ser uno de los dos permitidos
  if (datos.estado !== undefined && datos.estado !== 'confirmada' && datos.estado !== 'cancelada') {
    return res.status(400).json({ ok: false, error: 'El estado debe ser confirmada o cancelada' });
  }

  // Si se envía id_clase, tiene que ser un entero positivo
  if (datos.id_clase !== undefined && !esEnteroPositivo(datos.id_clase)) {
    return res.status(400).json({ ok: false, error: 'id_clase debe ser un entero positivo' });
  }

  // Buscamos la reserva, pero solo entre las del usuario de la sesión
  const [reservas] = await db.execute(
    'SELECT * FROM reservas WHERE id_reserva = ? AND id_usuario = ?',
    [req.params.id, req.user.id_usuario]
  );
  const reserva = reservas[0];

  if (!reserva) {
    return res.status(404).json({ ok: false, error: 'La reserva no existe' });
  }

  // Si un dato no se envía, se queda el que ya tenía la reserva
  const estado = datos.estado || reserva.estado;
  const id_clase = datos.id_clase || reserva.id_clase;

  // Si la reserva queda confirmada o cambia de clase, se aplican las mismas
  // reglas que al crearla. Para cancelar no hace falta comprobar nada.
  if (estado === 'confirmada' || id_clase !== reserva.id_clase) {
    const problema = await buscarProblema(reserva.id_usuario, id_clase, reserva.id_reserva);
    if (problema) {
      return res.status(problema.codigo).json({ ok: false, error: problema.mensaje });
    }
  }

  await db.execute(
    'UPDATE reservas SET estado = ?, id_clase = ? WHERE id_reserva = ?',
    [estado, id_clase, reserva.id_reserva]
  );

  // Si estaba confirmada y ahora queda cancelada, también avisamos
  if (reserva.estado === 'confirmada' && estado === 'cancelada') {
    avisarReserva('❌ Reserva cancelada', reserva.id_reserva);
  }

  res.json({ ok: true, data: { mensaje: 'Reserva modificada' } });
});

// DELETE /api/reservas/:id -> cancela la reserva
// No borramos la fila: solo cambiamos el estado para conservar el historial.
router.delete('/:id', async (req, res) => {
  // El id de la URL tiene que ser válido
  if (!esEnteroPositivo(req.params.id)) {
    return res.status(400).json({ ok: false, error: 'El id debe ser un entero positivo' });
  }

  // Solo se cancela si la reserva es del usuario de la sesión
  const [resultado] = await db.execute(
    "UPDATE reservas SET estado = 'cancelada' WHERE id_reserva = ? AND id_usuario = ?",
    [req.params.id, req.user.id_usuario]
  );

  // affectedRows indica cuántas filas ha encontrado el UPDATE.
  // Si es 0, la reserva no existe o es de otra persona (no decimos cuál de las dos).
  if (resultado.affectedRows === 0) {
    return res.status(404).json({ ok: false, error: 'La reserva no existe' });
  }

  // changedRows es 0 si ya estaba cancelada: así no avisamos dos veces
  if (resultado.changedRows > 0) {
    avisarReserva('❌ Reserva cancelada', req.params.id);
  }

  res.json({ ok: true, data: { mensaje: 'Reserva cancelada' } });
});

module.exports = router;
