-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Servidor: 127.0.0.1
-- Tiempo de generación: 17-12-2026 a las 17:56:42
-- Versión del servidor: 10.4.32-MariaDB
-- Versión de PHP: 8.2.12

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Base de datos: `reservio_gimnasio`
--

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `actividades`
--

CREATE TABLE `actividades` (
  `id_actividad` int(11) NOT NULL,
  `nombre` varchar(50) NOT NULL,
  `descripcion` text DEFAULT NULL,
  `estado` enum('activa','inactiva') DEFAULT 'activa'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Volcado de datos para la tabla `actividades`
--

INSERT INTO `actividades` (`id_actividad`, `nombre`, `descripcion`, `estado`) VALUES
(1, 'Boxeo', 'Entrenamiento de boxeo sin contacto y saco', 'activa'),
(2, 'Pilates', 'Control postural, core y movilidad', 'activa'),
(3, 'Aquagym', 'Ejercicio físico en piscina', 'activa'),
(4, 'Gimnasio', 'Sala de musculación y cardio', 'activa');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `clases`
--

CREATE TABLE `clases` (
  `id_clase` int(11) NOT NULL,
  `id_actividad` int(11) NOT NULL,
  `id_horario` int(11) DEFAULT NULL,
  `fecha` date NOT NULL,
  `hora_inicio` time NOT NULL,
  `hora_fin` time NOT NULL,
  `plazas_totales` int(11) NOT NULL,
  `estado` enum('programada','cancelada','finalizada') DEFAULT 'programada'
) ;

--
-- Volcado de datos para la tabla `clases`
--

INSERT INTO `clases` (`id_clase`, `id_actividad`, `id_horario`, `fecha`, `hora_inicio`, `hora_fin`, `plazas_totales`, `estado`) VALUES
(1, 1, 1, '2026-12-21', '09:00:00', '10:00:00', 15, 'programada'),
(2, 2, 2, '2026-12-22', '18:00:00', '19:00:00', 12, 'programada'),
(3, 3, 3, '2026-12-23', '11:00:00', '12:00:00', 20, 'programada'),
(4, 1, NULL, '2026-12-26', '10:00:00', '11:30:00', 10, 'programada');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `horarios`
--

CREATE TABLE `horarios` (
  `id_horario` int(11) NOT NULL,
  `id_actividad` int(11) NOT NULL,
  `dia_semana` enum('Lunes','Martes','Miercoles','Jueves','Viernes','Sabado','Domingo') NOT NULL,
  `hora_inicio` time NOT NULL,
  `hora_fin` time NOT NULL,
  `plazas_max` int(11) NOT NULL,
  `estado` enum('activo','inactivo') DEFAULT 'activo'
) ;

--
-- Volcado de datos para la tabla `horarios`
--

INSERT INTO `horarios` (`id_horario`, `id_actividad`, `dia_semana`, `hora_inicio`, `hora_fin`, `plazas_max`, `estado`) VALUES
(1, 1, 'Lunes', '09:00:00', '10:30:00', 18, 'activo'),
(2, 2, 'Martes', '18:00:00', '19:00:00', 12, 'activo'),
(3, 3, 'Miercoles', '11:00:00', '12:00:00', 20, 'activo'),
(4, 4, 'Jueves', '17:30:00', '19:00:00', 25, 'activo');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `reservas`
--
-- reserva_activa se calcula sola: vale 1 si la reserva está confirmada y NULL si está cancelada.
-- Junto con la clave única (id_usuario, id_clase, reserva_activa) impide dos reservas
-- confirmadas iguales, pero permite guardar varias canceladas como historial.
--

CREATE TABLE `reservas` (
  `id_reserva` int(11) NOT NULL,
  `id_usuario` int(11) NOT NULL,
  `id_clase` int(11) NOT NULL,
  `fecha_reserva` datetime DEFAULT current_timestamp(),
  `estado` enum('confirmada','cancelada') DEFAULT 'confirmada',
  `reserva_activa` tinyint(4) GENERATED ALWAYS AS (case when `estado` = 'confirmada' then 1 else NULL end) STORED
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Volcado de datos para la tabla `reservas`
--

INSERT INTO `reservas` (`id_reserva`, `id_usuario`, `id_clase`, `fecha_reserva`, `estado`) VALUES
(1, 2, 1, '2026-12-17 17:47:21', 'confirmada'),
(2, 3, 2, '2026-12-17 17:47:21', 'confirmada'),
(3, 4, 3, '2026-12-17 17:47:21', 'cancelada'),
(4, 2, 2, '2026-12-17 17:49:39', 'cancelada'),
(5, 2, 2, '2026-12-17 17:49:55', 'confirmada');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `usuarios`
--

CREATE TABLE `usuarios` (
  `id_usuario` int(11) NOT NULL,
  `nombre` varchar(100) NOT NULL,
  `email` varchar(150) NOT NULL,
  `google_id` varchar(255) NOT NULL,
  `rol` enum('cliente','admin') DEFAULT 'cliente',
  `estado` enum('activo','inactivo') DEFAULT 'activo'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Volcado de datos para la tabla `usuarios`
--

INSERT INTO `usuarios` (`id_usuario`, `nombre`, `email`, `google_id`, `rol`, `estado`) VALUES
(1, 'Carlos Admin', 'admin@reservio-gimnasio.local', 'google-id-admin-001', 'admin', 'activo'),
(2, 'Marta Ruiz', 'marta.ruiz@ejemplo.local', 'google-id-user-001', 'cliente', 'activo'),
(3, 'Javier Gómez', 'javier.gomez@ejemplo.local', 'google-id-user-002', 'cliente', 'activo'),
(4, 'Elena Navarro', 'elena.navarro@ejemplo.local', 'google-id-user-003', 'cliente', 'activo');

--
-- Índices para tablas volcadas
--

--
-- Indices de la tabla `actividades`
--
ALTER TABLE `actividades`
  ADD PRIMARY KEY (`id_actividad`);

--
-- Indices de la tabla `clases`
--
ALTER TABLE `clases`
  ADD PRIMARY KEY (`id_clase`),
  ADD UNIQUE KEY `id_horario` (`id_horario`,`fecha`),
  ADD KEY `fk_clases_actividades` (`id_actividad`),
  ADD KEY `idx_clases_fecha_estado` (`fecha`,`estado`);

--
-- Indices de la tabla `horarios`
--
ALTER TABLE `horarios`
  ADD PRIMARY KEY (`id_horario`),
  ADD UNIQUE KEY `id_actividad` (`id_actividad`,`dia_semana`,`hora_inicio`);

--
-- Indices de la tabla `reservas`
--
ALTER TABLE `reservas`
  ADD PRIMARY KEY (`id_reserva`),
  ADD UNIQUE KEY `id_usuario` (`id_usuario`,`id_clase`,`reserva_activa`),
  ADD KEY `fk_reservas_clases` (`id_clase`),
  ADD KEY `idx_reservas_usuario_estado` (`id_usuario`,`estado`);

--
-- Indices de la tabla `usuarios`
--
ALTER TABLE `usuarios`
  ADD PRIMARY KEY (`id_usuario`),
  ADD UNIQUE KEY `email` (`email`),
  ADD UNIQUE KEY `google_id` (`google_id`);

--
-- AUTO_INCREMENT de las tablas volcadas
--

--
-- AUTO_INCREMENT de la tabla `actividades`
--
ALTER TABLE `actividades`
  MODIFY `id_actividad` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- AUTO_INCREMENT de la tabla `clases`
--
ALTER TABLE `clases`
  MODIFY `id_clase` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT de la tabla `horarios`
--
ALTER TABLE `horarios`
  MODIFY `id_horario` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT de la tabla `reservas`
--
ALTER TABLE `reservas`
  MODIFY `id_reserva` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=8;

--
-- AUTO_INCREMENT de la tabla `usuarios`
--
ALTER TABLE `usuarios`
  MODIFY `id_usuario` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- Restricciones para tablas volcadas
--

--
-- Filtros para la tabla `clases`
--
ALTER TABLE `clases`
  ADD CONSTRAINT `fk_clases_actividades` FOREIGN KEY (`id_actividad`) REFERENCES `actividades` (`id_actividad`),
  ADD CONSTRAINT `fk_clases_horarios` FOREIGN KEY (`id_horario`) REFERENCES `horarios` (`id_horario`);

--
-- Filtros para la tabla `horarios`
--
ALTER TABLE `horarios`
  ADD CONSTRAINT `fk_horarios_actividades` FOREIGN KEY (`id_actividad`) REFERENCES `actividades` (`id_actividad`);

--
-- Filtros para la tabla `reservas`
--
ALTER TABLE `reservas`
  ADD CONSTRAINT `fk_reservas_clases` FOREIGN KEY (`id_clase`) REFERENCES `clases` (`id_clase`),
  ADD CONSTRAINT `fk_reservas_usuarios` FOREIGN KEY (`id_usuario`) REFERENCES `usuarios` (`id_usuario`);
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
