-- Clases de marzo de 2027 para la presentación de Reservio.
-- Solo añade datos y se puede ejecutar varias veces: lo que ya existe no se repite.
-- Actividades: 1 = Boxeo, 2 = Pilates, 3 = Aquagym, 4 = Gimnasio

USE reservio_gimnasio;

-- 1. Catorce clases, con los mismos días y horas que la vista Horarios de la web
INSERT INTO clases (id_actividad, fecha, hora_inicio, hora_fin, plazas_totales, estado)
SELECT n.id_actividad, n.fecha, n.hora_inicio, n.hora_fin, n.plazas_totales, 'programada'
FROM (
  SELECT 1 AS id_actividad, DATE '2027-03-01' AS fecha, TIME '10:00:00' AS hora_inicio, TIME '11:00:00' AS hora_fin, 15 AS plazas_totales -- lunes
  UNION ALL SELECT 2, DATE '2027-03-02', TIME '09:00:00', TIME '10:00:00', 12 -- martes
  UNION ALL SELECT 4, DATE '2027-03-02', TIME '17:30:00', TIME '19:00:00', 25 -- martes
  UNION ALL SELECT 3, DATE '2027-03-03', TIME '11:00:00', TIME '12:00:00', 20 -- miércoles
  UNION ALL SELECT 1, DATE '2027-03-05', TIME '10:00:00', TIME '11:00:00', 15 -- viernes
  UNION ALL SELECT 2, DATE '2027-03-08', TIME '17:00:00', TIME '18:00:00', 12 -- lunes
  UNION ALL SELECT 1, DATE '2027-03-10', TIME '19:30:00', TIME '20:30:00', 15 -- miércoles
  UNION ALL SELECT 3, DATE '2027-03-11', TIME '19:00:00', TIME '20:00:00', 20 -- jueves
  UNION ALL SELECT 4, DATE '2027-03-12', TIME '17:30:00', TIME '19:00:00', 25 -- viernes
  UNION ALL SELECT 2, DATE '2027-03-13', TIME '11:00:00', TIME '12:00:00', 12 -- sábado
  UNION ALL SELECT 4, DATE '2027-03-16', TIME '10:30:00', TIME '12:00:00', 25 -- martes
  UNION ALL SELECT 3, DATE '2027-03-19', TIME '11:00:00', TIME '12:00:00', 20 -- viernes
  UNION ALL SELECT 1, DATE '2027-03-20', TIME '10:00:00', TIME '11:00:00', 15 -- sábado
  UNION ALL SELECT 4, DATE '2027-03-25', TIME '17:30:00', TIME '19:00:00', 25 -- jueves
) AS n
WHERE NOT EXISTS (
  SELECT 1 FROM clases c
  WHERE c.id_actividad = n.id_actividad AND c.fecha = n.fecha AND c.hora_inicio = n.hora_inicio
);

-- 2. Cinco reservas de ejemplo con los usuarios de prueba (2 = Marta, 3 = Javier, 4 = Elena):
--    tres en Boxeo del día 1 y dos en Pilates del día 2
INSERT INTO reservas (id_usuario, id_clase, fecha_reserva, estado)
SELECT u.id_usuario, c.id_clase, NOW(), 'confirmada'
FROM clases c
JOIN usuarios u ON u.id_usuario IN (2, 3, 4)
WHERE (
    (c.id_actividad = 1 AND c.fecha = '2027-03-01' AND c.hora_inicio = '10:00:00')
    OR (c.id_actividad = 2 AND c.fecha = '2027-03-02' AND c.hora_inicio = '09:00:00' AND u.id_usuario <> 4)
  )
  AND NOT EXISTS (
    SELECT 1 FROM reservas r
    WHERE r.id_usuario = u.id_usuario AND r.id_clase = c.id_clase
  );

-- 3. Comprobación: 14 clases. Boxeo del día 1 con 12 plazas libres y Pilates del día 2 con 10
SELECT c.id_clase, a.nombre, c.fecha, c.hora_inicio, c.plazas_totales,
       c.plazas_totales - COUNT(r.id_reserva) AS plazas_libres
FROM clases c
JOIN actividades a ON a.id_actividad = c.id_actividad
LEFT JOIN reservas r ON r.id_clase = c.id_clase AND r.estado = 'confirmada'
WHERE c.fecha BETWEEN '2027-03-01' AND '2027-03-31'
GROUP BY c.id_clase, a.nombre, c.fecha, c.hora_inicio, c.plazas_totales
ORDER BY c.fecha, c.hora_inicio;
