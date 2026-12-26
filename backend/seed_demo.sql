-- Clases futuras para la demo de Reservio.
-- Ejecutar UNA sola vez en phpMyAdmin (si se repite, las clases salen duplicadas).
-- Solo añade clases: no borra ni modifica nada.
--
-- CURDATE() es la fecha de hoy, así que las clases siempre quedan en el futuro.
-- Actividades: 1 = Boxeo, 2 = Pilates, 3 = Aquagym, 4 = Gimnasio

USE reservio_gimnasio;

INSERT INTO clases (id_actividad, fecha, hora_inicio, hora_fin, plazas_totales, estado) VALUES
-- Dentro de una semana
(1, CURDATE() + INTERVAL 7 DAY,  '10:00:00', '11:00:00', 15, 'programada'),
(2, CURDATE() + INTERVAL 8 DAY,  '18:00:00', '19:00:00', 12, 'programada'),
(3, CURDATE() + INTERVAL 9 DAY,  '11:00:00', '12:00:00', 20, 'programada'),
(4, CURDATE() + INTERVAL 10 DAY, '17:30:00', '19:00:00', 25, 'programada'),
-- Dentro de un mes
(1, CURDATE() + INTERVAL 30 DAY, '10:00:00', '11:00:00', 15, 'programada'),
(2, CURDATE() + INTERVAL 31 DAY, '18:00:00', '19:00:00', 12, 'programada'),
(3, CURDATE() + INTERVAL 32 DAY, '11:00:00', '12:00:00', 20, 'programada'),
(4, CURDATE() + INTERVAL 33 DAY, '17:30:00', '19:00:00', 25, 'programada');
