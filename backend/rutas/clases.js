// Rutas de /api/clases
// Formato de respuesta: { ok: true, data: ... }
// Si algo falla, responde el control de errores de server.js: { ok: false, error: "..." }

const express = require('express');
const db = require('../db');

const router = express.Router();

// GET /api/clases -> lista de clases con su actividad y sus plazas
router.get('/', async (req, res) => {
  // JOIN: añade el nombre de la actividad.
  // LEFT JOIN: añade las reservas confirmadas, pero sin perder
  //            las clases que todavía no tienen ninguna.
  // COUNT + GROUP BY: cuenta cuántas reservas tiene cada clase.
  const [clases] = await db.execute(`
    SELECT c.id_clase,
           a.nombre AS actividad,
           c.fecha,
           c.hora_inicio,
           c.hora_fin,
           c.estado,
           c.plazas_totales,
           COUNT(r.id_reserva) AS plazas_ocupadas,
           c.plazas_totales - COUNT(r.id_reserva) AS plazas_libres
    FROM clases c
    JOIN actividades a ON a.id_actividad = c.id_actividad
    LEFT JOIN reservas r ON r.id_clase = c.id_clase AND r.estado = 'confirmada'
    GROUP BY c.id_clase, a.nombre
    ORDER BY c.fecha, c.hora_inicio
  `);

  res.json({ ok: true, data: clases });
});

module.exports = router;
