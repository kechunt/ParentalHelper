-- Respaldo de base de datos: parentalhelper
-- Fecha: 2025-12-08T21:15:29.091Z
create database parentalhelper;

USE `parentalhelper`;

SET FOREIGN_KEY_CHECKS=0;

-- Estructura de tabla: asignaciones_plantillas_tareas
DROP TABLE IF EXISTS `asignaciones_plantillas_tareas`;
CREATE TABLE `asignaciones_plantillas_tareas` (
  `id` int NOT NULL AUTO_INCREMENT,
  `plantilla_tarea_id` int NOT NULL,
  `asignado_a` int NOT NULL,
  `hora` time DEFAULT NULL,
  `lunes` tinyint(1) DEFAULT '0',
  `martes` tinyint(1) DEFAULT '0',
  `miercoles` tinyint(1) DEFAULT '0',
  `jueves` tinyint(1) DEFAULT '0',
  `viernes` tinyint(1) DEFAULT '0',
  `sabado` tinyint(1) DEFAULT '0',
  `domingo` tinyint(1) DEFAULT '0',
  `activo` tinyint(1) DEFAULT '1',
  `createdAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_plantilla_asignado` (`plantilla_tarea_id`,`asignado_a`),
  KEY `idx_plantilla_tarea` (`plantilla_tarea_id`),
  KEY `idx_asignado_a` (`asignado_a`),
  KEY `idx_activo` (`activo`),
  KEY `asignaciones_plantillas_tareas_plantilla_tarea_id` (`plantilla_tarea_id`),
  KEY `asignaciones_plantillas_tareas_asignado_a` (`asignado_a`),
  KEY `asignaciones_plantillas_tareas_activo` (`activo`),
  CONSTRAINT `asignaciones_plantillas_tareas_ibfk_1` FOREIGN KEY (`plantilla_tarea_id`) REFERENCES `plantillas_tareas` (`id`) ON DELETE CASCADE,
  CONSTRAINT `asignaciones_plantillas_tareas_ibfk_2` FOREIGN KEY (`asignado_a`) REFERENCES `usuarios` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Estructura de tabla: auditoria
DROP TABLE IF EXISTS `auditoria`;
CREATE TABLE `auditoria` (
  `id` int NOT NULL AUTO_INCREMENT,
  `usuario_id` int DEFAULT NULL,
  `accion` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `tabla_afectada` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `registro_id` int DEFAULT NULL,
  `datos_anteriores` json DEFAULT NULL,
  `datos_nuevos` json DEFAULT NULL,
  `ip_address` varchar(45) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `user_agent` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL,
  PRIMARY KEY (`id`),
  KEY `auditoria_usuario_id` (`usuario_id`),
  KEY `auditoria_tabla_afectada_registro_id` (`tabla_afectada`,`registro_id`),
  CONSTRAINT `auditoria_ibfk_1` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Estructura de tabla: codigos_invitacion
DROP TABLE IF EXISTS `codigos_invitacion`;
CREATE TABLE `codigos_invitacion` (
  `id` int NOT NULL AUTO_INCREMENT,
  `codigo` varchar(10) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Código único de invitación',
  `padre_id` int NOT NULL COMMENT 'ID del padre que genera el código',
  `tipo` enum('hijo','pareja') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'hijo' COMMENT 'Tipo de invitación',
  `usado` tinyint(1) DEFAULT '0' COMMENT 'Si el código ya fue utilizado',
  `usado_por` int DEFAULT NULL COMMENT 'ID del usuario que usó el código',
  `fecha_uso` datetime DEFAULT NULL COMMENT 'Fecha en que se usó el código',
  `expiracion` datetime NOT NULL COMMENT 'Fecha de expiración del código',
  `activo` tinyint(1) DEFAULT '1' COMMENT 'Si el código está activo (puede ser revocado)',
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `codigo` (`codigo`),
  UNIQUE KEY `codigos_invitacion_codigo` (`codigo`),
  KEY `usado_por` (`usado_por`),
  KEY `codigos_invitacion_padre_id` (`padre_id`),
  KEY `codigos_invitacion_codigo_usado_activo` (`codigo`,`usado`,`activo`),
  CONSTRAINT `codigos_invitacion_ibfk_1` FOREIGN KEY (`padre_id`) REFERENCES `usuarios` (`id`),
  CONSTRAINT `codigos_invitacion_ibfk_2` FOREIGN KEY (`usado_por`) REFERENCES `usuarios` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Datos de tabla: codigos_invitacion
LOCK TABLES `codigos_invitacion` WRITE;
INSERT INTO `codigos_invitacion` (`id`, `codigo`, `padre_id`, `tipo`, `usado`, `usado_por`, `fecha_uso`, `expiracion`, `activo`, `createdAt`, `updatedAt`) VALUES (1, '4829AC89', 2, 'hijo', 1, 3, '2025-12-09 02:55:22', '2025-12-16 02:53:01', 1, '2025-12-09 02:53:01', '2025-12-09 02:55:22');
UNLOCK TABLES;

-- Estructura de tabla: grupos_familiares
DROP TABLE IF EXISTS `grupos_familiares`;
CREATE TABLE `grupos_familiares` (
  `id` int NOT NULL AUTO_INCREMENT,
  `nombre` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `descripcion` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Datos de tabla: grupos_familiares
LOCK TABLES `grupos_familiares` WRITE;
INSERT INTO `grupos_familiares` (`id`, `nombre`, `descripcion`, `createdAt`, `updatedAt`) VALUES (1, 'Familia de kechunt', 'Grupo familiar creado autom?ticamente', '2025-12-09 02:52:43', '2025-12-09 02:52:43');
UNLOCK TABLES;

-- Estructura de tabla: logros
DROP TABLE IF EXISTS `logros`;
CREATE TABLE `logros` (
  `id` int NOT NULL AUTO_INCREMENT,
  `nombre` varchar(200) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Nombre del logro',
  `descripcion` text COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Descripción del logro',
  `icono` varchar(10) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 0xF09F8F86 COMMENT 'Emoji o icono del logro',
  `tipo` enum('racha','puntos','cumplimiento','especial') COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Tipo de logro',
  `requisito` int NOT NULL DEFAULT '1' COMMENT 'Valor requerido para desbloquear el logro',
  `activo` tinyint(1) NOT NULL DEFAULT '1' COMMENT 'Si el logro está activo y disponible',
  `creado_por` int DEFAULT NULL COMMENT 'ID del usuario que creó el logro (opcional, para logros personalizados)',
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL,
  PRIMARY KEY (`id`),
  KEY `logros_tipo` (`tipo`),
  KEY `logros_activo` (`activo`),
  KEY `logros_creado_por` (`creado_por`),
  CONSTRAINT `logros_ibfk_1` FOREIGN KEY (`creado_por`) REFERENCES `usuarios` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Datos de tabla: logros
LOCK TABLES `logros` WRITE;
INSERT INTO `logros` (`id`, `nombre`, `descripcion`, `icono`, `tipo`, `requisito`, `activo`, `creado_por`, `createdAt`, `updatedAt`) VALUES (1, 'racha de 10', 'completa 10 tareas y te ganas una estrella pa', '😘racha', 'racha', 10, 1, 2, '2025-12-09 03:56:54', '2025-12-09 03:56:54');
UNLOCK TABLES;

-- Estructura de tabla: Metas
DROP TABLE IF EXISTS `Metas`;
CREATE TABLE `Metas` (
  `id` int NOT NULL AUTO_INCREMENT,
  `hijo_id` int NOT NULL,
  `grupo_familiar_id` int NOT NULL,
  `creado_por` int NOT NULL,
  `titulo` varchar(200) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `premio` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `porcentaje_requerido` decimal(5,2) NOT NULL,
  `fecha_inicio` date NOT NULL,
  `fecha_fin` date NOT NULL,
  `porcentaje_cumplimiento_requerido` decimal(5,2) NOT NULL,
  `fecha_limite` date NOT NULL,
  `cumplida` tinyint(1) DEFAULT '0',
  `fecha_cumplimiento` datetime DEFAULT NULL,
  `activa` tinyint(1) DEFAULT '1',
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_metas_hijo_id` (`hijo_id`),
  KEY `idx_metas_grupo_familiar_id` (`grupo_familiar_id`),
  KEY `idx_metas_creado_por` (`creado_por`),
  KEY `idx_metas_fecha_limite` (`fecha_limite`),
  KEY `idx_metas_activa` (`activa`),
  KEY `idx_metas_hijo_activa` (`hijo_id`,`activa`),
  KEY `metas_hijo_id` (`hijo_id`),
  KEY `metas_grupo_familiar_id` (`grupo_familiar_id`),
  KEY `metas_creado_por` (`creado_por`),
  KEY `metas_fecha_limite` (`fecha_limite`),
  KEY `metas_activa` (`activa`),
  KEY `metas_hijo_id_activa` (`hijo_id`,`activa`),
  CONSTRAINT `metas_ibfk_1` FOREIGN KEY (`hijo_id`) REFERENCES `usuarios` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `metas_ibfk_2` FOREIGN KEY (`grupo_familiar_id`) REFERENCES `grupos_familiares` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `metas_ibfk_3` FOREIGN KEY (`creado_por`) REFERENCES `usuarios` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Datos de tabla: Metas
LOCK TABLES `Metas` WRITE;
INSERT INTO `Metas` (`id`, `hijo_id`, `grupo_familiar_id`, `creado_por`, `titulo`, `premio`, `porcentaje_requerido`, `fecha_inicio`, `fecha_fin`, `porcentaje_cumplimiento_requerido`, `fecha_limite`, `cumplida`, `fecha_cumplimiento`, `activa`, `createdAt`, `updatedAt`) VALUES (1, 3, 1, 2, 'cine', 'cine con la luna', '90.00', '2025-12-08 07:00:00', '2026-01-10 07:00:00', '90.00', '2026-01-10 07:00:00', 0, NULL, 1, '2025-12-09 02:57:26', '2025-12-09 02:57:26');
UNLOCK TABLES;

-- Estructura de tabla: notificaciones_vistas
DROP TABLE IF EXISTS `notificaciones_vistas`;
CREATE TABLE `notificaciones_vistas` (
  `id` int NOT NULL AUTO_INCREMENT,
  `usuario_id` int NOT NULL COMMENT 'ID del usuario que vio la notificación',
  `tipo_notificacion` enum('solicitud_prorroga','solicitud_revision','tarea_proxima') COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Tipo de notificación',
  `referencia_id` int NOT NULL COMMENT 'ID de la solicitud o tarea relacionada',
  `fecha_hora_referencia` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'Fecha/hora de referencia para tareas próximas (formato: YYYY-MM-DD_HH:mm)',
  `fecha_vista` date NOT NULL COMMENT 'Fecha en que se vio la notificación',
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_notificacion_vista` (`usuario_id`,`tipo_notificacion`,`referencia_id`,`fecha_hora_referencia`,`fecha_vista`),
  KEY `notificaciones_vistas_usuario_id_tipo_notificacion` (`usuario_id`,`tipo_notificacion`),
  KEY `notificaciones_vistas_fecha_vista` (`fecha_vista`),
  KEY `notificaciones_vistas_usuario_id_tipo_notificacion_referencia_id` (`usuario_id`,`tipo_notificacion`,`referencia_id`),
  CONSTRAINT `notificaciones_vistas_ibfk_1` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Datos de tabla: notificaciones_vistas
LOCK TABLES `notificaciones_vistas` WRITE;
INSERT INTO `notificaciones_vistas` (`id`, `usuario_id`, `tipo_notificacion`, `referencia_id`, `fecha_hora_referencia`, `fecha_vista`, `createdAt`, `updatedAt`) VALUES (1, 3, 'solicitud_prorroga', 2, NULL, '2025-12-08 07:00:00', '2025-12-09 03:43:07', '2025-12-09 03:43:07');
INSERT INTO `notificaciones_vistas` (`id`, `usuario_id`, `tipo_notificacion`, `referencia_id`, `fecha_hora_referencia`, `fecha_vista`, `createdAt`, `updatedAt`) VALUES (2, 3, 'solicitud_revision', 1, NULL, '2025-12-08 07:00:00', '2025-12-09 03:43:07', '2025-12-09 03:43:07');
INSERT INTO `notificaciones_vistas` (`id`, `usuario_id`, `tipo_notificacion`, `referencia_id`, `fecha_hora_referencia`, `fecha_vista`, `createdAt`, `updatedAt`) VALUES (3, 3, 'solicitud_prorroga', 1, NULL, '2025-12-08 07:00:00', '2025-12-09 03:43:07', '2025-12-09 03:43:07');
UNLOCK TABLES;

-- Estructura de tabla: password_resets
DROP TABLE IF EXISTS `password_resets`;
CREATE TABLE `password_resets` (
  `id` int NOT NULL AUTO_INCREMENT,
  `usuario_id` int NOT NULL,
  `token` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `expires_at` datetime NOT NULL,
  `used` tinyint(1) DEFAULT '0',
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `token` (`token`),
  KEY `password_resets_token` (`token`),
  KEY `password_resets_usuario_id` (`usuario_id`),
  CONSTRAINT `password_resets_ibfk_1` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Estructura de tabla: plantillas_tareas
DROP TABLE IF EXISTS `plantillas_tareas`;
CREATE TABLE `plantillas_tareas` (
  `id` int NOT NULL AUTO_INCREMENT,
  `grupo_familiar_id` int NOT NULL COMMENT 'ID del grupo familiar al que pertenece la plantilla',
  `creado_por` int NOT NULL COMMENT 'ID del padre que crea la plantilla',
  `titulo` varchar(200) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Título de la tarea repetitiva (ej: "Hacer la tarea", "Bañarse", "Tender la cama")',
  `descripcion` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci COMMENT 'Descripción opcional de la tarea',
  `duracion_minutos` int DEFAULT NULL COMMENT 'Duración estimada en minutos',
  `activo` tinyint(1) DEFAULT '1' COMMENT 'Si la plantilla está activa',
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL,
  PRIMARY KEY (`id`),
  KEY `plantillas_tareas_grupo_familiar_id` (`grupo_familiar_id`),
  KEY `plantillas_tareas_creado_por` (`creado_por`),
  KEY `plantillas_tareas_activo` (`activo`),
  CONSTRAINT `plantillas_tareas_ibfk_1` FOREIGN KEY (`grupo_familiar_id`) REFERENCES `grupos_familiares` (`id`),
  CONSTRAINT `plantillas_tareas_ibfk_2` FOREIGN KEY (`creado_por`) REFERENCES `usuarios` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Estructura de tabla: recordatorios_padre
DROP TABLE IF EXISTS `recordatorios_padre`;
CREATE TABLE `recordatorios_padre` (
  `id` int NOT NULL AUTO_INCREMENT,
  `padre_id` int NOT NULL,
  `hijo_id` int NOT NULL,
  `grupo_familiar_id` int NOT NULL,
  `mensaje` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `activo` tinyint(1) DEFAULT '1',
  `createdAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_padre` (`padre_id`),
  KEY `idx_hijo` (`hijo_id`),
  KEY `idx_grupo` (`grupo_familiar_id`),
  KEY `idx_hijo_activo` (`hijo_id`,`activo`),
  KEY `recordatorios_padre_padre_id` (`padre_id`),
  KEY `recordatorios_padre_hijo_id` (`hijo_id`),
  KEY `recordatorios_padre_grupo_familiar_id` (`grupo_familiar_id`),
  KEY `recordatorios_padre_hijo_id_activo` (`hijo_id`,`activo`),
  CONSTRAINT `recordatorios_padre_ibfk_1` FOREIGN KEY (`padre_id`) REFERENCES `usuarios` (`id`) ON DELETE CASCADE,
  CONSTRAINT `recordatorios_padre_ibfk_2` FOREIGN KEY (`hijo_id`) REFERENCES `usuarios` (`id`) ON DELETE CASCADE,
  CONSTRAINT `recordatorios_padre_ibfk_3` FOREIGN KEY (`grupo_familiar_id`) REFERENCES `grupos_familiares` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Datos de tabla: recordatorios_padre
LOCK TABLES `recordatorios_padre` WRITE;
INSERT INTO `recordatorios_padre` (`id`, `padre_id`, `hijo_id`, `grupo_familiar_id`, `mensaje`, `activo`, `createdAt`, `updatedAt`) VALUES (1, 2, 3, 1, 'intentalo hermoso', 1, '2025-12-09 03:59:21', '2025-12-09 03:59:21');
UNLOCK TABLES;

-- Estructura de tabla: refresh_tokens
DROP TABLE IF EXISTS `refresh_tokens`;
CREATE TABLE `refresh_tokens` (
  `id` int NOT NULL AUTO_INCREMENT,
  `usuario_id` int NOT NULL,
  `token` varchar(500) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `expires_at` datetime NOT NULL,
  `revoked` tinyint(1) DEFAULT '0',
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `token` (`token`),
  KEY `refresh_tokens_usuario_id` (`usuario_id`),
  KEY `refresh_tokens_token` (`token`),
  CONSTRAINT `refresh_tokens_ibfk_1` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Datos de tabla: refresh_tokens
LOCK TABLES `refresh_tokens` WRITE;
INSERT INTO `refresh_tokens` (`id`, `usuario_id`, `token`, `expires_at`, `revoked`, `createdAt`, `updatedAt`) VALUES (1, 1, '6afea030857cbaf6777ed6a459eb070c575ca1f7f464a431890abe96299af9ed9f3fc4ae54575411', '2025-12-15 14:58:34', 0, '2025-12-08 14:58:34', '2025-12-08 14:58:34');
INSERT INTO `refresh_tokens` (`id`, `usuario_id`, `token`, `expires_at`, `revoked`, `createdAt`, `updatedAt`) VALUES (2, 2, 'a5eaa0e09c694ecd5b7738b465a580f343bf4e73ca22bf82c40743d705d063059735b331200791e9', '2025-12-16 02:52:43', 0, '2025-12-09 02:52:43', '2025-12-09 02:52:43');
INSERT INTO `refresh_tokens` (`id`, `usuario_id`, `token`, `expires_at`, `revoked`, `createdAt`, `updatedAt`) VALUES (3, 2, '57b5730177a503c280bbd0d426847b5980f03950e849c6a1d98a65649cb15f3289b91abbb9e56234', '2025-12-16 02:54:37', 0, '2025-12-09 02:54:37', '2025-12-09 02:54:37');
INSERT INTO `refresh_tokens` (`id`, `usuario_id`, `token`, `expires_at`, `revoked`, `createdAt`, `updatedAt`) VALUES (4, 3, 'c06c94d1de564553801310cf9e013047c1b7e7e0c1ca398f5c1191ff39d6657e75096e9b54aa0824', '2025-12-16 02:55:22', 0, '2025-12-09 02:55:22', '2025-12-09 02:55:22');
INSERT INTO `refresh_tokens` (`id`, `usuario_id`, `token`, `expires_at`, `revoked`, `createdAt`, `updatedAt`) VALUES (5, 2, 'd34da722e44404277ace2a611ba022a1081e2183242520d5bdc4bffa45682e271ec993b10b3eb77d', '2025-12-16 03:16:13', 0, '2025-12-09 03:16:13', '2025-12-09 03:16:13');
UNLOCK TABLES;

-- Estructura de tabla: solicitudes_prorroga
DROP TABLE IF EXISTS `solicitudes_prorroga`;
CREATE TABLE `solicitudes_prorroga` (
  `id` int NOT NULL AUTO_INCREMENT,
  `tarea_id` int NOT NULL COMMENT 'ID de la tarea para la cual se solicita prórroga',
  `hijo_id` int NOT NULL COMMENT 'ID del hijo que solicita la prórroga',
  `tipo_prorroga` enum('tiempo','hora') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Tipo de prórroga: tiempo (días/horas adicionales) o hora (cambiar hora de realización)',
  `tiempo_solicitado` int DEFAULT NULL COMMENT 'Tiempo solicitado en minutos (solo si tipo_prorroga es "tiempo")',
  `nueva_hora` time DEFAULT NULL COMMENT 'Nueva hora solicitada (solo si tipo_prorroga es "hora")',
  `nueva_fecha` date DEFAULT NULL COMMENT 'Nueva fecha solicitada (opcional, para ambos tipos)',
  `justificacion` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Justificación del hijo para la solicitud de prórroga',
  `estado` enum('pendiente','aceptada','denegada') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT 'pendiente' COMMENT 'Estado de la solicitud',
  `comentario_padre` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci COMMENT 'Comentario del padre al aceptar o denegar la solicitud',
  `respondida_por` int DEFAULT NULL COMMENT 'ID del padre que respondió la solicitud',
  `fecha_respuesta` datetime DEFAULT NULL COMMENT 'Fecha y hora en que se respondió la solicitud',
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL,
  PRIMARY KEY (`id`),
  KEY `respondida_por` (`respondida_por`),
  KEY `solicitudes_prorroga_tarea_id` (`tarea_id`),
  KEY `solicitudes_prorroga_hijo_id` (`hijo_id`),
  KEY `solicitudes_prorroga_estado` (`estado`),
  KEY `solicitudes_prorroga_tarea_id_estado` (`tarea_id`,`estado`),
  CONSTRAINT `solicitudes_prorroga_ibfk_1` FOREIGN KEY (`tarea_id`) REFERENCES `tareas` (`id`),
  CONSTRAINT `solicitudes_prorroga_ibfk_2` FOREIGN KEY (`hijo_id`) REFERENCES `usuarios` (`id`),
  CONSTRAINT `solicitudes_prorroga_ibfk_3` FOREIGN KEY (`respondida_por`) REFERENCES `usuarios` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Estructura de tabla: solicitudes_revision
DROP TABLE IF EXISTS `solicitudes_revision`;
CREATE TABLE `solicitudes_revision` (
  `id` int NOT NULL AUTO_INCREMENT,
  `tarea_id` int NOT NULL,
  `hijo_id` int NOT NULL,
  `estado_actual` enum('realizada','no_realizada') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `estado_solicitado` enum('realizada','no_realizada') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `comentario` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `estado_solicitud` enum('pendiente','aceptada','rechazada') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'pendiente',
  `comentario_padre` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  `procesado_por` int DEFAULT NULL,
  `fecha_procesamiento` datetime DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `nueva_fecha` date DEFAULT NULL COMMENT 'Nueva fecha para la tarea si se otorga más tiempo',
  `nueva_hora` time DEFAULT NULL COMMENT 'Nueva hora para la tarea si se otorga más tiempo',
  `tipo_accion` enum('cambiar_estado','dar_mas_tiempo') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'Tipo de acción tomada al aceptar la solicitud',
  PRIMARY KEY (`id`),
  KEY `procesado_por` (`procesado_por`),
  KEY `idx_solicitud_revision_tarea` (`tarea_id`),
  KEY `idx_solicitud_revision_hijo` (`hijo_id`),
  KEY `idx_solicitud_revision_estado` (`estado_solicitud`),
  CONSTRAINT `solicitudes_revision_ibfk_1` FOREIGN KEY (`tarea_id`) REFERENCES `tareas` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `solicitudes_revision_ibfk_2` FOREIGN KEY (`hijo_id`) REFERENCES `usuarios` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `solicitudes_revision_ibfk_3` FOREIGN KEY (`procesado_por`) REFERENCES `usuarios` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Estructura de tabla: SolicitudesProrroga
DROP TABLE IF EXISTS `SolicitudesProrroga`;
CREATE TABLE `SolicitudesProrroga` (
  `id` int NOT NULL AUTO_INCREMENT,
  `tarea_id` int NOT NULL,
  `hijo_id` int NOT NULL,
  `nueva_fecha` date DEFAULT NULL,
  `nueva_hora` time DEFAULT NULL,
  `justificacion` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `estado` enum('pendiente','aceptada','denegada') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'pendiente',
  `comentario_padre` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL,
  PRIMARY KEY (`id`),
  KEY `tarea_id` (`tarea_id`),
  KEY `hijo_id` (`hijo_id`),
  CONSTRAINT `solicitudesprorroga_ibfk_1` FOREIGN KEY (`tarea_id`) REFERENCES `Tareas` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `solicitudesprorroga_ibfk_2` FOREIGN KEY (`hijo_id`) REFERENCES `Usuarios` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Datos de tabla: SolicitudesProrroga
LOCK TABLES `SolicitudesProrroga` WRITE;
INSERT INTO `SolicitudesProrroga` (`id`, `tarea_id`, `hijo_id`, `nueva_fecha`, `nueva_hora`, `justificacion`, `estado`, `comentario_padre`, `createdAt`, `updatedAt`) VALUES (1, 1, 3, '2025-12-09 07:00:00', '08:00:00', 'media hora mas porfavor', 'aceptada', 'esta bien', '2025-12-09 03:19:05', '2025-12-09 03:23:57');
INSERT INTO `SolicitudesProrroga` (`id`, `tarea_id`, `hijo_id`, `nueva_fecha`, `nueva_hora`, `justificacion`, `estado`, `comentario_padre`, `createdAt`, `updatedAt`) VALUES (2, 54, 3, '2025-12-08 07:00:00', '13:00:00', 'porfavor no podre', 'aceptada', 'esta bien hijo', '2025-12-09 03:33:02', '2025-12-09 03:33:46');
UNLOCK TABLES;

-- Estructura de tabla: SolicitudesRevision
DROP TABLE IF EXISTS `SolicitudesRevision`;
CREATE TABLE `SolicitudesRevision` (
  `id` int NOT NULL AUTO_INCREMENT,
  `tarea_id` int NOT NULL,
  `hijo_id` int NOT NULL,
  `nuevo_estado` enum('realizada','no_realizada') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `justificacion` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `estado` enum('pendiente','aceptada','denegada') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'pendiente',
  `comentario_padre` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL,
  PRIMARY KEY (`id`),
  KEY `tarea_id` (`tarea_id`),
  KEY `hijo_id` (`hijo_id`),
  CONSTRAINT `solicitudesrevision_ibfk_1` FOREIGN KEY (`tarea_id`) REFERENCES `Tareas` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `solicitudesrevision_ibfk_2` FOREIGN KEY (`hijo_id`) REFERENCES `Usuarios` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Datos de tabla: SolicitudesRevision
LOCK TABLES `SolicitudesRevision` WRITE;
INSERT INTO `SolicitudesRevision` (`id`, `tarea_id`, `hijo_id`, `nuevo_estado`, `justificacion`, `estado`, `comentario_padre`, `createdAt`, `updatedAt`) VALUES (1, 1, 3, 'realizada', 'listo padre', 'aceptada', 'listo todo bien', '2025-12-09 03:24:34', '2025-12-09 03:24:53');
UNLOCK TABLES;

-- Estructura de tabla: tareas
DROP TABLE IF EXISTS `tareas`;
CREATE TABLE `tareas` (
  `id` int NOT NULL AUTO_INCREMENT,
  `grupo_familiar_id` int NOT NULL,
  `asignado_a` int NOT NULL COMMENT 'ID del hijo al que se asigna la tarea',
  `creado_por` int NOT NULL COMMENT 'ID del padre que crea la tarea',
  `titulo` varchar(200) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `descripcion` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  `fecha` date NOT NULL,
  `hora` time DEFAULT NULL,
  `duracion_minutos` int DEFAULT NULL COMMENT 'Duración estimada en minutos',
  `estado` enum('pendiente','realizada','no_realizada') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT 'pendiente',
  `comentario_hijo` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci COMMENT 'Comentario del hijo cuando marca como no realizada',
  `fecha_realizacion` datetime DEFAULT NULL COMMENT 'Fecha y hora en que el hijo marcó la tarea como realizada',
  `alerta_minutos_antes` int DEFAULT '30' COMMENT 'Minutos antes de la hora programada para enviar alerta (30 o 60)',
  `tipo_meta` enum('diaria','semanal') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL,
  `plantilla_tarea_id` int DEFAULT NULL,
  `es_repetitiva` tinyint(1) DEFAULT '0',
  `tipo_tarea` enum('unica','repetitiva') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT 'unica' COMMENT 'Tipo de tarea: única o repetitiva',
  `duracion_repetitiva` enum('indefinido','semana','mes') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'Duración de la tarea repetitiva: indefinido, una semana o un mes',
  `dias_semana` json DEFAULT NULL COMMENT 'Array de días de la semana [0-6] donde 0=domingo, 1=lunes, etc. Solo para tareas repetitivas',
  `tarea_repetitiva_id` int DEFAULT NULL,
  `comentario_padre` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci COMMENT 'Comentario del padre para el hijo sobre la tarea',
  PRIMARY KEY (`id`),
  KEY `grupo_familiar_id` (`grupo_familiar_id`),
  KEY `asignado_a` (`asignado_a`),
  KEY `creado_por` (`creado_por`),
  KEY `tareas_plantilla_tarea_id` (`plantilla_tarea_id`),
  KEY `tareas_es_repetitiva` (`es_repetitiva`),
  KEY `tareas_fecha_estado` (`fecha`,`estado`),
  KEY `idx_plantilla_tarea_id` (`plantilla_tarea_id`),
  KEY `idx_es_repetitiva` (`es_repetitiva`),
  KEY `idx_fecha_estado` (`fecha`,`estado`),
  KEY `idx_tarea_repetitiva_id` (`tarea_repetitiva_id`),
  KEY `idx_tipo_tarea` (`tipo_tarea`),
  KEY `tareas_tarea_repetitiva_id` (`tarea_repetitiva_id`),
  KEY `tareas_tipo_tarea` (`tipo_tarea`),
  CONSTRAINT `fk_tarea_plantilla` FOREIGN KEY (`plantilla_tarea_id`) REFERENCES `plantillas_tareas` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_tarea_repetitiva` FOREIGN KEY (`tarea_repetitiva_id`) REFERENCES `tareas` (`id`) ON DELETE CASCADE,
  CONSTRAINT `tareas_ibfk_1` FOREIGN KEY (`grupo_familiar_id`) REFERENCES `grupos_familiares` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `tareas_ibfk_2` FOREIGN KEY (`asignado_a`) REFERENCES `usuarios` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `tareas_ibfk_3` FOREIGN KEY (`creado_por`) REFERENCES `usuarios` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=55 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Datos de tabla: tareas
LOCK TABLES `tareas` WRITE;
INSERT INTO `tareas` (`id`, `grupo_familiar_id`, `asignado_a`, `creado_por`, `titulo`, `descripcion`, `fecha`, `hora`, `duracion_minutos`, `estado`, `comentario_hijo`, `fecha_realizacion`, `alerta_minutos_antes`, `tipo_meta`, `createdAt`, `updatedAt`, `plantilla_tarea_id`, `es_repetitiva`, `tipo_tarea`, `duracion_repetitiva`, `dias_semana`, `tarea_repetitiva_id`, `comentario_padre`) VALUES (1, 1, 3, 2, 'desayuna', 'come bien hijo te quiero', '2025-12-08 07:00:00', '00:00:00', 20, 'realizada', 'no pude', '2025-12-09 03:24:53', 30, NULL, '2025-12-09 02:56:32', '2025-12-09 03:24:53', NULL, 1, 'unica', NULL, NULL, NULL, NULL);
INSERT INTO `tareas` (`id`, `grupo_familiar_id`, `asignado_a`, `creado_por`, `titulo`, `descripcion`, `fecha`, `hora`, `duracion_minutos`, `estado`, `comentario_hijo`, `fecha_realizacion`, `alerta_minutos_antes`, `tipo_meta`, `createdAt`, `updatedAt`, `plantilla_tarea_id`, `es_repetitiva`, `tipo_tarea`, `duracion_repetitiva`, `dias_semana`, `tarea_repetitiva_id`, `comentario_padre`) VALUES (2, 1, 3, 2, 'desayuna', 'come bien hijo te quiero', '2026-01-22 07:00:00', '08:00:00', 20, 'pendiente', NULL, NULL, 30, NULL, '2025-12-09 02:56:32', '2025-12-09 02:56:32', NULL, 1, 'unica', NULL, NULL, NULL, NULL);
INSERT INTO `tareas` (`id`, `grupo_familiar_id`, `asignado_a`, `creado_por`, `titulo`, `descripcion`, `fecha`, `hora`, `duracion_minutos`, `estado`, `comentario_hijo`, `fecha_realizacion`, `alerta_minutos_antes`, `tipo_meta`, `createdAt`, `updatedAt`, `plantilla_tarea_id`, `es_repetitiva`, `tipo_tarea`, `duracion_repetitiva`, `dias_semana`, `tarea_repetitiva_id`, `comentario_padre`) VALUES (3, 1, 3, 2, 'desayuna', 'come bien hijo te quiero', '2026-01-27 07:00:00', '08:00:00', 20, 'pendiente', NULL, NULL, 30, NULL, '2025-12-09 02:56:32', '2025-12-09 02:56:32', NULL, 1, 'unica', NULL, NULL, NULL, NULL);
INSERT INTO `tareas` (`id`, `grupo_familiar_id`, `asignado_a`, `creado_por`, `titulo`, `descripcion`, `fecha`, `hora`, `duracion_minutos`, `estado`, `comentario_hijo`, `fecha_realizacion`, `alerta_minutos_antes`, `tipo_meta`, `createdAt`, `updatedAt`, `plantilla_tarea_id`, `es_repetitiva`, `tipo_tarea`, `duracion_repetitiva`, `dias_semana`, `tarea_repetitiva_id`, `comentario_padre`) VALUES (4, 1, 3, 2, 'desayuna', 'come bien hijo te quiero', '2026-01-28 07:00:00', '08:00:00', 20, 'pendiente', NULL, NULL, 30, NULL, '2025-12-09 02:56:32', '2025-12-09 02:56:32', NULL, 1, 'unica', NULL, NULL, NULL, NULL);
INSERT INTO `tareas` (`id`, `grupo_familiar_id`, `asignado_a`, `creado_por`, `titulo`, `descripcion`, `fecha`, `hora`, `duracion_minutos`, `estado`, `comentario_hijo`, `fecha_realizacion`, `alerta_minutos_antes`, `tipo_meta`, `createdAt`, `updatedAt`, `plantilla_tarea_id`, `es_repetitiva`, `tipo_tarea`, `duracion_repetitiva`, `dias_semana`, `tarea_repetitiva_id`, `comentario_padre`) VALUES (5, 1, 3, 2, 'desayuna', 'come bien hijo te quiero', '2026-01-23 07:00:00', '08:00:00', 20, 'pendiente', NULL, NULL, 30, NULL, '2025-12-09 02:56:32', '2025-12-09 02:56:32', NULL, 1, 'unica', NULL, NULL, NULL, NULL);
INSERT INTO `tareas` (`id`, `grupo_familiar_id`, `asignado_a`, `creado_por`, `titulo`, `descripcion`, `fecha`, `hora`, `duracion_minutos`, `estado`, `comentario_hijo`, `fecha_realizacion`, `alerta_minutos_antes`, `tipo_meta`, `createdAt`, `updatedAt`, `plantilla_tarea_id`, `es_repetitiva`, `tipo_tarea`, `duracion_repetitiva`, `dias_semana`, `tarea_repetitiva_id`, `comentario_padre`) VALUES (6, 1, 3, 2, 'desayuna', 'come bien hijo te quiero', '2025-12-10 07:00:00', '08:00:00', 20, 'pendiente', NULL, NULL, 30, NULL, '2025-12-09 02:56:32', '2025-12-09 02:56:32', NULL, 1, 'unica', NULL, NULL, NULL, NULL);
INSERT INTO `tareas` (`id`, `grupo_familiar_id`, `asignado_a`, `creado_por`, `titulo`, `descripcion`, `fecha`, `hora`, `duracion_minutos`, `estado`, `comentario_hijo`, `fecha_realizacion`, `alerta_minutos_antes`, `tipo_meta`, `createdAt`, `updatedAt`, `plantilla_tarea_id`, `es_repetitiva`, `tipo_tarea`, `duracion_repetitiva`, `dias_semana`, `tarea_repetitiva_id`, `comentario_padre`) VALUES (7, 1, 3, 2, 'desayuna', 'come bien hijo te quiero', '2026-01-29 07:00:00', '08:00:00', 20, 'pendiente', NULL, NULL, 30, NULL, '2025-12-09 02:56:32', '2025-12-09 02:56:32', NULL, 1, 'unica', NULL, NULL, NULL, NULL);
INSERT INTO `tareas` (`id`, `grupo_familiar_id`, `asignado_a`, `creado_por`, `titulo`, `descripcion`, `fecha`, `hora`, `duracion_minutos`, `estado`, `comentario_hijo`, `fecha_realizacion`, `alerta_minutos_antes`, `tipo_meta`, `createdAt`, `updatedAt`, `plantilla_tarea_id`, `es_repetitiva`, `tipo_tarea`, `duracion_repetitiva`, `dias_semana`, `tarea_repetitiva_id`, `comentario_padre`) VALUES (8, 1, 3, 2, 'desayuna', 'come bien hijo te quiero', '2026-02-03 07:00:00', '08:00:00', 20, 'pendiente', NULL, NULL, 30, NULL, '2025-12-09 02:56:32', '2025-12-09 02:56:32', NULL, 1, 'unica', NULL, NULL, NULL, NULL);
INSERT INTO `tareas` (`id`, `grupo_familiar_id`, `asignado_a`, `creado_por`, `titulo`, `descripcion`, `fecha`, `hora`, `duracion_minutos`, `estado`, `comentario_hijo`, `fecha_realizacion`, `alerta_minutos_antes`, `tipo_meta`, `createdAt`, `updatedAt`, `plantilla_tarea_id`, `es_repetitiva`, `tipo_tarea`, `duracion_repetitiva`, `dias_semana`, `tarea_repetitiva_id`, `comentario_padre`) VALUES (9, 1, 3, 2, 'desayuna', 'come bien hijo te quiero', '2026-02-04 07:00:00', '08:00:00', 20, 'pendiente', NULL, NULL, 30, NULL, '2025-12-09 02:56:32', '2025-12-09 02:56:32', NULL, 1, 'unica', NULL, NULL, NULL, NULL);
INSERT INTO `tareas` (`id`, `grupo_familiar_id`, `asignado_a`, `creado_por`, `titulo`, `descripcion`, `fecha`, `hora`, `duracion_minutos`, `estado`, `comentario_hijo`, `fecha_realizacion`, `alerta_minutos_antes`, `tipo_meta`, `createdAt`, `updatedAt`, `plantilla_tarea_id`, `es_repetitiva`, `tipo_tarea`, `duracion_repetitiva`, `dias_semana`, `tarea_repetitiva_id`, `comentario_padre`) VALUES (10, 1, 3, 2, 'desayuna', 'come bien hijo te quiero', '2026-01-30 07:00:00', '08:00:00', 20, 'pendiente', NULL, NULL, 30, NULL, '2025-12-09 02:56:32', '2025-12-09 02:56:32', NULL, 1, 'unica', NULL, NULL, NULL, NULL);
INSERT INTO `tareas` (`id`, `grupo_familiar_id`, `asignado_a`, `creado_por`, `titulo`, `descripcion`, `fecha`, `hora`, `duracion_minutos`, `estado`, `comentario_hijo`, `fecha_realizacion`, `alerta_minutos_antes`, `tipo_meta`, `createdAt`, `updatedAt`, `plantilla_tarea_id`, `es_repetitiva`, `tipo_tarea`, `duracion_repetitiva`, `dias_semana`, `tarea_repetitiva_id`, `comentario_padre`) VALUES (11, 1, 3, 2, 'desayuna', 'come bien hijo te quiero', '2026-02-06 07:00:00', '08:00:00', 20, 'pendiente', NULL, NULL, 30, NULL, '2025-12-09 02:56:32', '2025-12-09 02:56:32', NULL, 1, 'unica', NULL, NULL, NULL, NULL);
INSERT INTO `tareas` (`id`, `grupo_familiar_id`, `asignado_a`, `creado_por`, `titulo`, `descripcion`, `fecha`, `hora`, `duracion_minutos`, `estado`, `comentario_hijo`, `fecha_realizacion`, `alerta_minutos_antes`, `tipo_meta`, `createdAt`, `updatedAt`, `plantilla_tarea_id`, `es_repetitiva`, `tipo_tarea`, `duracion_repetitiva`, `dias_semana`, `tarea_repetitiva_id`, `comentario_padre`) VALUES (12, 1, 3, 2, 'desayuna', 'come bien hijo te quiero', '2026-02-05 07:00:00', '08:00:00', 20, 'pendiente', NULL, NULL, 30, NULL, '2025-12-09 02:56:32', '2025-12-09 02:56:32', NULL, 1, 'unica', NULL, NULL, NULL, NULL);
INSERT INTO `tareas` (`id`, `grupo_familiar_id`, `asignado_a`, `creado_por`, `titulo`, `descripcion`, `fecha`, `hora`, `duracion_minutos`, `estado`, `comentario_hijo`, `fecha_realizacion`, `alerta_minutos_antes`, `tipo_meta`, `createdAt`, `updatedAt`, `plantilla_tarea_id`, `es_repetitiva`, `tipo_tarea`, `duracion_repetitiva`, `dias_semana`, `tarea_repetitiva_id`, `comentario_padre`) VALUES (13, 1, 3, 2, 'desayuna', 'come bien hijo te quiero', '2026-02-11 07:00:00', '08:00:00', 20, 'pendiente', NULL, NULL, 30, NULL, '2025-12-09 02:56:32', '2025-12-09 02:56:32', NULL, 1, 'unica', NULL, NULL, NULL, NULL);
INSERT INTO `tareas` (`id`, `grupo_familiar_id`, `asignado_a`, `creado_por`, `titulo`, `descripcion`, `fecha`, `hora`, `duracion_minutos`, `estado`, `comentario_hijo`, `fecha_realizacion`, `alerta_minutos_antes`, `tipo_meta`, `createdAt`, `updatedAt`, `plantilla_tarea_id`, `es_repetitiva`, `tipo_tarea`, `duracion_repetitiva`, `dias_semana`, `tarea_repetitiva_id`, `comentario_padre`) VALUES (14, 1, 3, 2, 'desayuna', 'come bien hijo te quiero', '2026-02-10 07:00:00', '08:00:00', 20, 'pendiente', NULL, NULL, 30, NULL, '2025-12-09 02:56:32', '2025-12-09 02:56:32', NULL, 1, 'unica', NULL, NULL, NULL, NULL);
INSERT INTO `tareas` (`id`, `grupo_familiar_id`, `asignado_a`, `creado_por`, `titulo`, `descripcion`, `fecha`, `hora`, `duracion_minutos`, `estado`, `comentario_hijo`, `fecha_realizacion`, `alerta_minutos_antes`, `tipo_meta`, `createdAt`, `updatedAt`, `plantilla_tarea_id`, `es_repetitiva`, `tipo_tarea`, `duracion_repetitiva`, `dias_semana`, `tarea_repetitiva_id`, `comentario_padre`) VALUES (15, 1, 3, 2, 'desayuna', 'come bien hijo te quiero', '2025-12-11 07:00:00', '08:00:00', 20, 'pendiente', NULL, NULL, 30, NULL, '2025-12-09 02:56:32', '2025-12-09 02:56:32', NULL, 1, 'unica', NULL, NULL, NULL, NULL);
INSERT INTO `tareas` (`id`, `grupo_familiar_id`, `asignado_a`, `creado_por`, `titulo`, `descripcion`, `fecha`, `hora`, `duracion_minutos`, `estado`, `comentario_hijo`, `fecha_realizacion`, `alerta_minutos_antes`, `tipo_meta`, `createdAt`, `updatedAt`, `plantilla_tarea_id`, `es_repetitiva`, `tipo_tarea`, `duracion_repetitiva`, `dias_semana`, `tarea_repetitiva_id`, `comentario_padre`) VALUES (16, 1, 3, 2, 'desayuna', 'come bien hijo te quiero', '2026-02-12 07:00:00', '08:00:00', 20, 'pendiente', NULL, NULL, 30, NULL, '2025-12-09 02:56:32', '2025-12-09 02:56:32', NULL, 1, 'unica', NULL, NULL, NULL, NULL);
INSERT INTO `tareas` (`id`, `grupo_familiar_id`, `asignado_a`, `creado_por`, `titulo`, `descripcion`, `fecha`, `hora`, `duracion_minutos`, `estado`, `comentario_hijo`, `fecha_realizacion`, `alerta_minutos_antes`, `tipo_meta`, `createdAt`, `updatedAt`, `plantilla_tarea_id`, `es_repetitiva`, `tipo_tarea`, `duracion_repetitiva`, `dias_semana`, `tarea_repetitiva_id`, `comentario_padre`) VALUES (17, 1, 3, 2, 'desayuna', 'come bien hijo te quiero', '2026-02-17 07:00:00', '08:00:00', 20, 'pendiente', NULL, NULL, 30, NULL, '2025-12-09 02:56:32', '2025-12-09 02:56:32', NULL, 1, 'unica', NULL, NULL, NULL, NULL);
INSERT INTO `tareas` (`id`, `grupo_familiar_id`, `asignado_a`, `creado_por`, `titulo`, `descripcion`, `fecha`, `hora`, `duracion_minutos`, `estado`, `comentario_hijo`, `fecha_realizacion`, `alerta_minutos_antes`, `tipo_meta`, `createdAt`, `updatedAt`, `plantilla_tarea_id`, `es_repetitiva`, `tipo_tarea`, `duracion_repetitiva`, `dias_semana`, `tarea_repetitiva_id`, `comentario_padre`) VALUES (18, 1, 3, 2, 'desayuna', 'come bien hijo te quiero', '2026-02-13 07:00:00', '08:00:00', 20, 'pendiente', NULL, NULL, 30, NULL, '2025-12-09 02:56:32', '2025-12-09 02:56:32', NULL, 1, 'unica', NULL, NULL, NULL, NULL);
INSERT INTO `tareas` (`id`, `grupo_familiar_id`, `asignado_a`, `creado_por`, `titulo`, `descripcion`, `fecha`, `hora`, `duracion_minutos`, `estado`, `comentario_hijo`, `fecha_realizacion`, `alerta_minutos_antes`, `tipo_meta`, `createdAt`, `updatedAt`, `plantilla_tarea_id`, `es_repetitiva`, `tipo_tarea`, `duracion_repetitiva`, `dias_semana`, `tarea_repetitiva_id`, `comentario_padre`) VALUES (19, 1, 3, 2, 'desayuna', 'come bien hijo te quiero', '2026-02-19 07:00:00', '08:00:00', 20, 'pendiente', NULL, NULL, 30, NULL, '2025-12-09 02:56:32', '2025-12-09 02:56:32', NULL, 1, 'unica', NULL, NULL, NULL, NULL);
INSERT INTO `tareas` (`id`, `grupo_familiar_id`, `asignado_a`, `creado_por`, `titulo`, `descripcion`, `fecha`, `hora`, `duracion_minutos`, `estado`, `comentario_hijo`, `fecha_realizacion`, `alerta_minutos_antes`, `tipo_meta`, `createdAt`, `updatedAt`, `plantilla_tarea_id`, `es_repetitiva`, `tipo_tarea`, `duracion_repetitiva`, `dias_semana`, `tarea_repetitiva_id`, `comentario_padre`) VALUES (20, 1, 3, 2, 'desayuna', 'come bien hijo te quiero', '2026-02-24 07:00:00', '08:00:00', 20, 'pendiente', NULL, NULL, 30, NULL, '2025-12-09 02:56:32', '2025-12-09 02:56:32', NULL, 1, 'unica', NULL, NULL, NULL, NULL);
INSERT INTO `tareas` (`id`, `grupo_familiar_id`, `asignado_a`, `creado_por`, `titulo`, `descripcion`, `fecha`, `hora`, `duracion_minutos`, `estado`, `comentario_hijo`, `fecha_realizacion`, `alerta_minutos_antes`, `tipo_meta`, `createdAt`, `updatedAt`, `plantilla_tarea_id`, `es_repetitiva`, `tipo_tarea`, `duracion_repetitiva`, `dias_semana`, `tarea_repetitiva_id`, `comentario_padre`) VALUES (21, 1, 3, 2, 'desayuna', 'come bien hijo te quiero', '2026-02-18 07:00:00', '08:00:00', 20, 'pendiente', NULL, NULL, 30, NULL, '2025-12-09 02:56:32', '2025-12-09 02:56:32', NULL, 1, 'unica', NULL, NULL, NULL, NULL);
INSERT INTO `tareas` (`id`, `grupo_familiar_id`, `asignado_a`, `creado_por`, `titulo`, `descripcion`, `fecha`, `hora`, `duracion_minutos`, `estado`, `comentario_hijo`, `fecha_realizacion`, `alerta_minutos_antes`, `tipo_meta`, `createdAt`, `updatedAt`, `plantilla_tarea_id`, `es_repetitiva`, `tipo_tarea`, `duracion_repetitiva`, `dias_semana`, `tarea_repetitiva_id`, `comentario_padre`) VALUES (22, 1, 3, 2, 'desayuna', 'come bien hijo te quiero', '2026-02-20 07:00:00', '08:00:00', 20, 'pendiente', NULL, NULL, 30, NULL, '2025-12-09 02:56:32', '2025-12-09 02:56:32', NULL, 1, 'unica', NULL, NULL, NULL, NULL);
INSERT INTO `tareas` (`id`, `grupo_familiar_id`, `asignado_a`, `creado_por`, `titulo`, `descripcion`, `fecha`, `hora`, `duracion_minutos`, `estado`, `comentario_hijo`, `fecha_realizacion`, `alerta_minutos_antes`, `tipo_meta`, `createdAt`, `updatedAt`, `plantilla_tarea_id`, `es_repetitiva`, `tipo_tarea`, `duracion_repetitiva`, `dias_semana`, `tarea_repetitiva_id`, `comentario_padre`) VALUES (23, 1, 3, 2, 'desayuna', 'come bien hijo te quiero', '2026-02-25 07:00:00', '08:00:00', 20, 'pendiente', NULL, NULL, 30, NULL, '2025-12-09 02:56:32', '2025-12-09 02:56:32', NULL, 1, 'unica', NULL, NULL, NULL, NULL);
INSERT INTO `tareas` (`id`, `grupo_familiar_id`, `asignado_a`, `creado_por`, `titulo`, `descripcion`, `fecha`, `hora`, `duracion_minutos`, `estado`, `comentario_hijo`, `fecha_realizacion`, `alerta_minutos_antes`, `tipo_meta`, `createdAt`, `updatedAt`, `plantilla_tarea_id`, `es_repetitiva`, `tipo_tarea`, `duracion_repetitiva`, `dias_semana`, `tarea_repetitiva_id`, `comentario_padre`) VALUES (24, 1, 3, 2, 'desayuna', 'come bien hijo te quiero', '2026-02-26 07:00:00', '08:00:00', 20, 'pendiente', NULL, NULL, 30, NULL, '2025-12-09 02:56:32', '2025-12-09 02:56:32', NULL, 1, 'unica', NULL, NULL, NULL, NULL);
INSERT INTO `tareas` (`id`, `grupo_familiar_id`, `asignado_a`, `creado_por`, `titulo`, `descripcion`, `fecha`, `hora`, `duracion_minutos`, `estado`, `comentario_hijo`, `fecha_realizacion`, `alerta_minutos_antes`, `tipo_meta`, `createdAt`, `updatedAt`, `plantilla_tarea_id`, `es_repetitiva`, `tipo_tarea`, `duracion_repetitiva`, `dias_semana`, `tarea_repetitiva_id`, `comentario_padre`) VALUES (25, 1, 3, 2, 'desayuna', 'come bien hijo te quiero', '2026-02-27 07:00:00', '08:00:00', 20, 'pendiente', NULL, NULL, 30, NULL, '2025-12-09 02:56:32', '2025-12-09 02:56:32', NULL, 1, 'unica', NULL, NULL, NULL, NULL);
INSERT INTO `tareas` (`id`, `grupo_familiar_id`, `asignado_a`, `creado_por`, `titulo`, `descripcion`, `fecha`, `hora`, `duracion_minutos`, `estado`, `comentario_hijo`, `fecha_realizacion`, `alerta_minutos_antes`, `tipo_meta`, `createdAt`, `updatedAt`, `plantilla_tarea_id`, `es_repetitiva`, `tipo_tarea`, `duracion_repetitiva`, `dias_semana`, `tarea_repetitiva_id`, `comentario_padre`) VALUES (26, 1, 3, 2, 'desayuna', 'come bien hijo te quiero', '2025-12-12 07:00:00', '08:00:00', 20, 'pendiente', NULL, NULL, 30, NULL, '2025-12-09 02:56:32', '2025-12-09 02:56:32', NULL, 1, 'unica', NULL, NULL, NULL, NULL);
INSERT INTO `tareas` (`id`, `grupo_familiar_id`, `asignado_a`, `creado_por`, `titulo`, `descripcion`, `fecha`, `hora`, `duracion_minutos`, `estado`, `comentario_hijo`, `fecha_realizacion`, `alerta_minutos_antes`, `tipo_meta`, `createdAt`, `updatedAt`, `plantilla_tarea_id`, `es_repetitiva`, `tipo_tarea`, `duracion_repetitiva`, `dias_semana`, `tarea_repetitiva_id`, `comentario_padre`) VALUES (27, 1, 3, 2, 'desayuna', 'come bien hijo te quiero', '2026-03-03 07:00:00', '08:00:00', 20, 'pendiente', NULL, NULL, 30, NULL, '2025-12-09 02:56:32', '2025-12-09 02:56:32', NULL, 1, 'unica', NULL, NULL, NULL, NULL);
INSERT INTO `tareas` (`id`, `grupo_familiar_id`, `asignado_a`, `creado_por`, `titulo`, `descripcion`, `fecha`, `hora`, `duracion_minutos`, `estado`, `comentario_hijo`, `fecha_realizacion`, `alerta_minutos_antes`, `tipo_meta`, `createdAt`, `updatedAt`, `plantilla_tarea_id`, `es_repetitiva`, `tipo_tarea`, `duracion_repetitiva`, `dias_semana`, `tarea_repetitiva_id`, `comentario_padre`) VALUES (28, 1, 3, 2, 'desayuna', 'come bien hijo te quiero', '2026-03-04 07:00:00', '08:00:00', 20, 'pendiente', NULL, NULL, 30, NULL, '2025-12-09 02:56:32', '2025-12-09 02:56:32', NULL, 1, 'unica', NULL, NULL, NULL, NULL);
INSERT INTO `tareas` (`id`, `grupo_familiar_id`, `asignado_a`, `creado_por`, `titulo`, `descripcion`, `fecha`, `hora`, `duracion_minutos`, `estado`, `comentario_hijo`, `fecha_realizacion`, `alerta_minutos_antes`, `tipo_meta`, `createdAt`, `updatedAt`, `plantilla_tarea_id`, `es_repetitiva`, `tipo_tarea`, `duracion_repetitiva`, `dias_semana`, `tarea_repetitiva_id`, `comentario_padre`) VALUES (29, 1, 3, 2, 'desayuna', 'come bien hijo te quiero', '2025-12-16 07:00:00', '08:00:00', 20, 'pendiente', NULL, NULL, 30, NULL, '2025-12-09 02:56:32', '2025-12-09 02:56:32', NULL, 1, 'unica', NULL, NULL, NULL, NULL);
INSERT INTO `tareas` (`id`, `grupo_familiar_id`, `asignado_a`, `creado_por`, `titulo`, `descripcion`, `fecha`, `hora`, `duracion_minutos`, `estado`, `comentario_hijo`, `fecha_realizacion`, `alerta_minutos_antes`, `tipo_meta`, `createdAt`, `updatedAt`, `plantilla_tarea_id`, `es_repetitiva`, `tipo_tarea`, `duracion_repetitiva`, `dias_semana`, `tarea_repetitiva_id`, `comentario_padre`) VALUES (30, 1, 3, 2, 'desayuna', 'come bien hijo te quiero', '2026-03-05 07:00:00', '08:00:00', 20, 'pendiente', NULL, NULL, 30, NULL, '2025-12-09 02:56:32', '2025-12-09 02:56:32', NULL, 1, 'unica', NULL, NULL, NULL, NULL);
INSERT INTO `tareas` (`id`, `grupo_familiar_id`, `asignado_a`, `creado_por`, `titulo`, `descripcion`, `fecha`, `hora`, `duracion_minutos`, `estado`, `comentario_hijo`, `fecha_realizacion`, `alerta_minutos_antes`, `tipo_meta`, `createdAt`, `updatedAt`, `plantilla_tarea_id`, `es_repetitiva`, `tipo_tarea`, `duracion_repetitiva`, `dias_semana`, `tarea_repetitiva_id`, `comentario_padre`) VALUES (31, 1, 3, 2, 'desayuna', 'come bien hijo te quiero', '2025-12-17 07:00:00', '08:00:00', 20, 'pendiente', NULL, NULL, 30, NULL, '2025-12-09 02:56:32', '2025-12-09 02:56:32', NULL, 1, 'unica', NULL, NULL, NULL, NULL);
INSERT INTO `tareas` (`id`, `grupo_familiar_id`, `asignado_a`, `creado_por`, `titulo`, `descripcion`, `fecha`, `hora`, `duracion_minutos`, `estado`, `comentario_hijo`, `fecha_realizacion`, `alerta_minutos_antes`, `tipo_meta`, `createdAt`, `updatedAt`, `plantilla_tarea_id`, `es_repetitiva`, `tipo_tarea`, `duracion_repetitiva`, `dias_semana`, `tarea_repetitiva_id`, `comentario_padre`) VALUES (32, 1, 3, 2, 'desayuna', 'come bien hijo te quiero', '2026-03-06 07:00:00', '08:00:00', 20, 'pendiente', NULL, NULL, 30, NULL, '2025-12-09 02:56:32', '2025-12-09 02:56:32', NULL, 1, 'unica', NULL, NULL, NULL, NULL);
INSERT INTO `tareas` (`id`, `grupo_familiar_id`, `asignado_a`, `creado_por`, `titulo`, `descripcion`, `fecha`, `hora`, `duracion_minutos`, `estado`, `comentario_hijo`, `fecha_realizacion`, `alerta_minutos_antes`, `tipo_meta`, `createdAt`, `updatedAt`, `plantilla_tarea_id`, `es_repetitiva`, `tipo_tarea`, `duracion_repetitiva`, `dias_semana`, `tarea_repetitiva_id`, `comentario_padre`) VALUES (33, 1, 3, 2, 'desayuna', 'come bien hijo te quiero', '2025-12-19 07:00:00', '08:00:00', 20, 'pendiente', NULL, NULL, 30, NULL, '2025-12-09 02:56:32', '2025-12-09 02:56:32', NULL, 1, 'unica', NULL, NULL, NULL, NULL);
INSERT INTO `tareas` (`id`, `grupo_familiar_id`, `asignado_a`, `creado_por`, `titulo`, `descripcion`, `fecha`, `hora`, `duracion_minutos`, `estado`, `comentario_hijo`, `fecha_realizacion`, `alerta_minutos_antes`, `tipo_meta`, `createdAt`, `updatedAt`, `plantilla_tarea_id`, `es_repetitiva`, `tipo_tarea`, `duracion_repetitiva`, `dias_semana`, `tarea_repetitiva_id`, `comentario_padre`) VALUES (34, 1, 3, 2, 'desayuna', 'come bien hijo te quiero', '2025-12-18 07:00:00', '08:00:00', 20, 'pendiente', NULL, NULL, 30, NULL, '2025-12-09 02:56:32', '2025-12-09 02:56:32', NULL, 1, 'unica', NULL, NULL, NULL, NULL);
INSERT INTO `tareas` (`id`, `grupo_familiar_id`, `asignado_a`, `creado_por`, `titulo`, `descripcion`, `fecha`, `hora`, `duracion_minutos`, `estado`, `comentario_hijo`, `fecha_realizacion`, `alerta_minutos_antes`, `tipo_meta`, `createdAt`, `updatedAt`, `plantilla_tarea_id`, `es_repetitiva`, `tipo_tarea`, `duracion_repetitiva`, `dias_semana`, `tarea_repetitiva_id`, `comentario_padre`) VALUES (35, 1, 3, 2, 'desayuna', 'come bien hijo te quiero', '2025-12-23 07:00:00', '08:00:00', 20, 'pendiente', NULL, NULL, 30, NULL, '2025-12-09 02:56:32', '2025-12-09 02:56:32', NULL, 1, 'unica', NULL, NULL, NULL, NULL);
INSERT INTO `tareas` (`id`, `grupo_familiar_id`, `asignado_a`, `creado_por`, `titulo`, `descripcion`, `fecha`, `hora`, `duracion_minutos`, `estado`, `comentario_hijo`, `fecha_realizacion`, `alerta_minutos_antes`, `tipo_meta`, `createdAt`, `updatedAt`, `plantilla_tarea_id`, `es_repetitiva`, `tipo_tarea`, `duracion_repetitiva`, `dias_semana`, `tarea_repetitiva_id`, `comentario_padre`) VALUES (36, 1, 3, 2, 'desayuna', 'come bien hijo te quiero', '2025-12-24 07:00:00', '08:00:00', 20, 'pendiente', NULL, NULL, 30, NULL, '2025-12-09 02:56:32', '2025-12-09 02:56:32', NULL, 1, 'unica', NULL, NULL, NULL, NULL);
INSERT INTO `tareas` (`id`, `grupo_familiar_id`, `asignado_a`, `creado_por`, `titulo`, `descripcion`, `fecha`, `hora`, `duracion_minutos`, `estado`, `comentario_hijo`, `fecha_realizacion`, `alerta_minutos_antes`, `tipo_meta`, `createdAt`, `updatedAt`, `plantilla_tarea_id`, `es_repetitiva`, `tipo_tarea`, `duracion_repetitiva`, `dias_semana`, `tarea_repetitiva_id`, `comentario_padre`) VALUES (37, 1, 3, 2, 'desayuna', 'come bien hijo te quiero', '2025-12-25 07:00:00', '08:00:00', 20, 'pendiente', NULL, NULL, 30, NULL, '2025-12-09 02:56:32', '2025-12-09 02:56:32', NULL, 1, 'unica', NULL, NULL, NULL, NULL);
INSERT INTO `tareas` (`id`, `grupo_familiar_id`, `asignado_a`, `creado_por`, `titulo`, `descripcion`, `fecha`, `hora`, `duracion_minutos`, `estado`, `comentario_hijo`, `fecha_realizacion`, `alerta_minutos_antes`, `tipo_meta`, `createdAt`, `updatedAt`, `plantilla_tarea_id`, `es_repetitiva`, `tipo_tarea`, `duracion_repetitiva`, `dias_semana`, `tarea_repetitiva_id`, `comentario_padre`) VALUES (38, 1, 3, 2, 'desayuna', 'come bien hijo te quiero', '2025-12-30 07:00:00', '08:00:00', 20, 'pendiente', NULL, NULL, 30, NULL, '2025-12-09 02:56:32', '2025-12-09 02:56:32', NULL, 1, 'unica', NULL, NULL, NULL, NULL);
INSERT INTO `tareas` (`id`, `grupo_familiar_id`, `asignado_a`, `creado_por`, `titulo`, `descripcion`, `fecha`, `hora`, `duracion_minutos`, `estado`, `comentario_hijo`, `fecha_realizacion`, `alerta_minutos_antes`, `tipo_meta`, `createdAt`, `updatedAt`, `plantilla_tarea_id`, `es_repetitiva`, `tipo_tarea`, `duracion_repetitiva`, `dias_semana`, `tarea_repetitiva_id`, `comentario_padre`) VALUES (39, 1, 3, 2, 'desayuna', 'come bien hijo te quiero', '2026-01-01 07:00:00', '08:00:00', 20, 'pendiente', NULL, NULL, 30, NULL, '2025-12-09 02:56:32', '2025-12-09 02:56:32', NULL, 1, 'unica', NULL, NULL, NULL, NULL);
INSERT INTO `tareas` (`id`, `grupo_familiar_id`, `asignado_a`, `creado_por`, `titulo`, `descripcion`, `fecha`, `hora`, `duracion_minutos`, `estado`, `comentario_hijo`, `fecha_realizacion`, `alerta_minutos_antes`, `tipo_meta`, `createdAt`, `updatedAt`, `plantilla_tarea_id`, `es_repetitiva`, `tipo_tarea`, `duracion_repetitiva`, `dias_semana`, `tarea_repetitiva_id`, `comentario_padre`) VALUES (40, 1, 3, 2, 'desayuna', 'come bien hijo te quiero', '2026-01-02 07:00:00', '08:00:00', 20, 'pendiente', NULL, NULL, 30, NULL, '2025-12-09 02:56:32', '2025-12-09 02:56:32', NULL, 1, 'unica', NULL, NULL, NULL, NULL);
INSERT INTO `tareas` (`id`, `grupo_familiar_id`, `asignado_a`, `creado_por`, `titulo`, `descripcion`, `fecha`, `hora`, `duracion_minutos`, `estado`, `comentario_hijo`, `fecha_realizacion`, `alerta_minutos_antes`, `tipo_meta`, `createdAt`, `updatedAt`, `plantilla_tarea_id`, `es_repetitiva`, `tipo_tarea`, `duracion_repetitiva`, `dias_semana`, `tarea_repetitiva_id`, `comentario_padre`) VALUES (41, 1, 3, 2, 'desayuna', 'come bien hijo te quiero', '2025-12-26 07:00:00', '08:00:00', 20, 'pendiente', NULL, NULL, 30, NULL, '2025-12-09 02:56:32', '2025-12-09 02:56:32', NULL, 1, 'unica', NULL, NULL, NULL, NULL);
INSERT INTO `tareas` (`id`, `grupo_familiar_id`, `asignado_a`, `creado_por`, `titulo`, `descripcion`, `fecha`, `hora`, `duracion_minutos`, `estado`, `comentario_hijo`, `fecha_realizacion`, `alerta_minutos_antes`, `tipo_meta`, `createdAt`, `updatedAt`, `plantilla_tarea_id`, `es_repetitiva`, `tipo_tarea`, `duracion_repetitiva`, `dias_semana`, `tarea_repetitiva_id`, `comentario_padre`) VALUES (42, 1, 3, 2, 'desayuna', 'come bien hijo te quiero', '2025-12-31 07:00:00', '08:00:00', 20, 'pendiente', NULL, NULL, 30, NULL, '2025-12-09 02:56:32', '2025-12-09 02:56:32', NULL, 1, 'unica', NULL, NULL, NULL, NULL);
INSERT INTO `tareas` (`id`, `grupo_familiar_id`, `asignado_a`, `creado_por`, `titulo`, `descripcion`, `fecha`, `hora`, `duracion_minutos`, `estado`, `comentario_hijo`, `fecha_realizacion`, `alerta_minutos_antes`, `tipo_meta`, `createdAt`, `updatedAt`, `plantilla_tarea_id`, `es_repetitiva`, `tipo_tarea`, `duracion_repetitiva`, `dias_semana`, `tarea_repetitiva_id`, `comentario_padre`) VALUES (43, 1, 3, 2, 'desayuna', 'come bien hijo te quiero', '2026-01-07 07:00:00', '08:00:00', 20, 'pendiente', NULL, NULL, 30, NULL, '2025-12-09 02:56:32', '2025-12-09 02:56:32', NULL, 1, 'unica', NULL, NULL, NULL, NULL);
INSERT INTO `tareas` (`id`, `grupo_familiar_id`, `asignado_a`, `creado_por`, `titulo`, `descripcion`, `fecha`, `hora`, `duracion_minutos`, `estado`, `comentario_hijo`, `fecha_realizacion`, `alerta_minutos_antes`, `tipo_meta`, `createdAt`, `updatedAt`, `plantilla_tarea_id`, `es_repetitiva`, `tipo_tarea`, `duracion_repetitiva`, `dias_semana`, `tarea_repetitiva_id`, `comentario_padre`) VALUES (44, 1, 3, 2, 'desayuna', 'come bien hijo te quiero', '2026-01-06 07:00:00', '08:00:00', 20, 'pendiente', NULL, NULL, 30, NULL, '2025-12-09 02:56:32', '2025-12-09 02:56:32', NULL, 1, 'unica', NULL, NULL, NULL, NULL);
INSERT INTO `tareas` (`id`, `grupo_familiar_id`, `asignado_a`, `creado_por`, `titulo`, `descripcion`, `fecha`, `hora`, `duracion_minutos`, `estado`, `comentario_hijo`, `fecha_realizacion`, `alerta_minutos_antes`, `tipo_meta`, `createdAt`, `updatedAt`, `plantilla_tarea_id`, `es_repetitiva`, `tipo_tarea`, `duracion_repetitiva`, `dias_semana`, `tarea_repetitiva_id`, `comentario_padre`) VALUES (45, 1, 3, 2, 'desayuna', 'come bien hijo te quiero', '2026-01-08 07:00:00', '08:00:00', 20, 'pendiente', NULL, NULL, 30, NULL, '2025-12-09 02:56:32', '2025-12-09 02:56:32', NULL, 1, 'unica', NULL, NULL, NULL, NULL);
INSERT INTO `tareas` (`id`, `grupo_familiar_id`, `asignado_a`, `creado_por`, `titulo`, `descripcion`, `fecha`, `hora`, `duracion_minutos`, `estado`, `comentario_hijo`, `fecha_realizacion`, `alerta_minutos_antes`, `tipo_meta`, `createdAt`, `updatedAt`, `plantilla_tarea_id`, `es_repetitiva`, `tipo_tarea`, `duracion_repetitiva`, `dias_semana`, `tarea_repetitiva_id`, `comentario_padre`) VALUES (46, 1, 3, 2, 'desayuna', 'come bien hijo te quiero', '2026-01-09 07:00:00', '08:00:00', 20, 'pendiente', NULL, NULL, 30, NULL, '2025-12-09 02:56:32', '2025-12-09 02:56:32', NULL, 1, 'unica', NULL, NULL, NULL, NULL);
INSERT INTO `tareas` (`id`, `grupo_familiar_id`, `asignado_a`, `creado_por`, `titulo`, `descripcion`, `fecha`, `hora`, `duracion_minutos`, `estado`, `comentario_hijo`, `fecha_realizacion`, `alerta_minutos_antes`, `tipo_meta`, `createdAt`, `updatedAt`, `plantilla_tarea_id`, `es_repetitiva`, `tipo_tarea`, `duracion_repetitiva`, `dias_semana`, `tarea_repetitiva_id`, `comentario_padre`) VALUES (47, 1, 3, 2, 'desayuna', 'come bien hijo te quiero', '2026-01-13 07:00:00', '08:00:00', 20, 'pendiente', NULL, NULL, 30, NULL, '2025-12-09 02:56:32', '2025-12-09 02:56:32', NULL, 1, 'unica', NULL, NULL, NULL, NULL);
INSERT INTO `tareas` (`id`, `grupo_familiar_id`, `asignado_a`, `creado_por`, `titulo`, `descripcion`, `fecha`, `hora`, `duracion_minutos`, `estado`, `comentario_hijo`, `fecha_realizacion`, `alerta_minutos_antes`, `tipo_meta`, `createdAt`, `updatedAt`, `plantilla_tarea_id`, `es_repetitiva`, `tipo_tarea`, `duracion_repetitiva`, `dias_semana`, `tarea_repetitiva_id`, `comentario_padre`) VALUES (48, 1, 3, 2, 'desayuna', 'come bien hijo te quiero', '2026-01-14 07:00:00', '08:00:00', 20, 'pendiente', NULL, NULL, 30, NULL, '2025-12-09 02:56:32', '2025-12-09 02:56:32', NULL, 1, 'unica', NULL, NULL, NULL, NULL);
INSERT INTO `tareas` (`id`, `grupo_familiar_id`, `asignado_a`, `creado_por`, `titulo`, `descripcion`, `fecha`, `hora`, `duracion_minutos`, `estado`, `comentario_hijo`, `fecha_realizacion`, `alerta_minutos_antes`, `tipo_meta`, `createdAt`, `updatedAt`, `plantilla_tarea_id`, `es_repetitiva`, `tipo_tarea`, `duracion_repetitiva`, `dias_semana`, `tarea_repetitiva_id`, `comentario_padre`) VALUES (49, 1, 3, 2, 'desayuna', 'come bien hijo te quiero', '2026-01-20 07:00:00', '08:00:00', 20, 'pendiente', NULL, NULL, 30, NULL, '2025-12-09 02:56:32', '2025-12-09 02:56:32', NULL, 1, 'unica', NULL, NULL, NULL, NULL);
INSERT INTO `tareas` (`id`, `grupo_familiar_id`, `asignado_a`, `creado_por`, `titulo`, `descripcion`, `fecha`, `hora`, `duracion_minutos`, `estado`, `comentario_hijo`, `fecha_realizacion`, `alerta_minutos_antes`, `tipo_meta`, `createdAt`, `updatedAt`, `plantilla_tarea_id`, `es_repetitiva`, `tipo_tarea`, `duracion_repetitiva`, `dias_semana`, `tarea_repetitiva_id`, `comentario_padre`) VALUES (50, 1, 3, 2, 'desayuna', 'come bien hijo te quiero', '2026-01-16 07:00:00', '08:00:00', 20, 'pendiente', NULL, NULL, 30, NULL, '2025-12-09 02:56:32', '2025-12-09 02:56:32', NULL, 1, 'unica', NULL, NULL, NULL, NULL);
INSERT INTO `tareas` (`id`, `grupo_familiar_id`, `asignado_a`, `creado_por`, `titulo`, `descripcion`, `fecha`, `hora`, `duracion_minutos`, `estado`, `comentario_hijo`, `fecha_realizacion`, `alerta_minutos_antes`, `tipo_meta`, `createdAt`, `updatedAt`, `plantilla_tarea_id`, `es_repetitiva`, `tipo_tarea`, `duracion_repetitiva`, `dias_semana`, `tarea_repetitiva_id`, `comentario_padre`) VALUES (51, 1, 3, 2, 'desayuna', 'come bien hijo te quiero', '2026-01-21 07:00:00', '08:00:00', 20, 'pendiente', NULL, NULL, 30, NULL, '2025-12-09 02:56:32', '2025-12-09 02:56:32', NULL, 1, 'unica', NULL, NULL, NULL, NULL);
INSERT INTO `tareas` (`id`, `grupo_familiar_id`, `asignado_a`, `creado_por`, `titulo`, `descripcion`, `fecha`, `hora`, `duracion_minutos`, `estado`, `comentario_hijo`, `fecha_realizacion`, `alerta_minutos_antes`, `tipo_meta`, `createdAt`, `updatedAt`, `plantilla_tarea_id`, `es_repetitiva`, `tipo_tarea`, `duracion_repetitiva`, `dias_semana`, `tarea_repetitiva_id`, `comentario_padre`) VALUES (52, 1, 3, 2, 'desayuna', 'come bien hijo te quiero', '2026-01-15 07:00:00', '08:00:00', 20, 'pendiente', NULL, NULL, 30, NULL, '2025-12-09 02:56:32', '2025-12-09 02:56:32', NULL, 1, 'unica', NULL, NULL, NULL, NULL);
INSERT INTO `tareas` (`id`, `grupo_familiar_id`, `asignado_a`, `creado_por`, `titulo`, `descripcion`, `fecha`, `hora`, `duracion_minutos`, `estado`, `comentario_hijo`, `fecha_realizacion`, `alerta_minutos_antes`, `tipo_meta`, `createdAt`, `updatedAt`, `plantilla_tarea_id`, `es_repetitiva`, `tipo_tarea`, `duracion_repetitiva`, `dias_semana`, `tarea_repetitiva_id`, `comentario_padre`) VALUES (53, 1, 3, 2, 'ir a la escuela', 'tienes que estudiar mucho hijo', '2025-12-08 07:00:00', '09:00:00', 600, 'pendiente', NULL, NULL, 30, NULL, '2025-12-09 03:27:32', '2025-12-09 03:27:32', NULL, 0, 'unica', NULL, NULL, NULL, NULL);
INSERT INTO `tareas` (`id`, `grupo_familiar_id`, `asignado_a`, `creado_por`, `titulo`, `descripcion`, `fecha`, `hora`, `duracion_minutos`, `estado`, `comentario_hijo`, `fecha_realizacion`, `alerta_minutos_antes`, `tipo_meta`, `createdAt`, `updatedAt`, `plantilla_tarea_id`, `es_repetitiva`, `tipo_tarea`, `duracion_repetitiva`, `dias_semana`, `tarea_repetitiva_id`, `comentario_padre`) VALUES (54, 1, 3, 2, 'test', 'test test prueba', '2025-12-08 07:00:00', '13:00:00', 4, 'pendiente', NULL, NULL, 30, NULL, '2025-12-09 03:30:29', '2025-12-09 03:39:52', NULL, 0, 'unica', NULL, NULL, NULL, NULL);
UNLOCK TABLES;

-- Estructura de tabla: usuario_grupo
DROP TABLE IF EXISTS `usuario_grupo`;
CREATE TABLE `usuario_grupo` (
  `id` int NOT NULL AUTO_INCREMENT,
  `usuario_id` int NOT NULL,
  `grupo_familiar_id` int NOT NULL,
  `rol_en_familia` enum('padre','hijo') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `usuario_grupo_grupo_familiar_id_usuario_id_unique` (`usuario_id`,`grupo_familiar_id`),
  UNIQUE KEY `usuario_grupo_usuario_id_grupo_familiar_id` (`usuario_id`,`grupo_familiar_id`),
  KEY `grupo_familiar_id` (`grupo_familiar_id`),
  CONSTRAINT `usuario_grupo_ibfk_1` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `usuario_grupo_ibfk_2` FOREIGN KEY (`grupo_familiar_id`) REFERENCES `grupos_familiares` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Datos de tabla: usuario_grupo
LOCK TABLES `usuario_grupo` WRITE;
INSERT INTO `usuario_grupo` (`id`, `usuario_id`, `grupo_familiar_id`, `rol_en_familia`, `createdAt`, `updatedAt`) VALUES (1, 2, 1, 'padre', '2025-12-09 02:52:43', '2025-12-09 02:52:43');
INSERT INTO `usuario_grupo` (`id`, `usuario_id`, `grupo_familiar_id`, `rol_en_familia`, `createdAt`, `updatedAt`) VALUES (2, 3, 1, 'hijo', '2025-12-09 02:55:22', '2025-12-09 02:55:22');
UNLOCK TABLES;

-- Estructura de tabla: usuarios
DROP TABLE IF EXISTS `usuarios`;
CREATE TABLE `usuarios` (
  `id` int NOT NULL AUTO_INCREMENT,
  `username` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `email` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `password` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `nombre` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `apellidos` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `tipo_usuario` enum('padre','hijo') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `fecha_nacimiento` datetime DEFAULT NULL,
  `activo` tinyint(1) DEFAULT '1',
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `email` (`email`),
  UNIQUE KEY `username` (`username`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Datos de tabla: usuarios
LOCK TABLES `usuarios` WRITE;
INSERT INTO `usuarios` (`id`, `username`, `email`, `password`, `nombre`, `apellidos`, `tipo_usuario`, `fecha_nacimiento`, `activo`, `createdAt`, `updatedAt`) VALUES (1, 'admin', 'admin@controlparental.com', '$2b$10$YyfhNIEwx3lHXGND9Cegw.GyE1U5yAasrrYLi1/uEAbkjns2R5EsS', 'Administrador', 'Sistema', 'padre', '1990-01-01 07:00:00', 1, '2025-12-08 07:58:21', '2025-12-08 07:58:21');
INSERT INTO `usuarios` (`id`, `username`, `email`, `password`, `nombre`, `apellidos`, `tipo_usuario`, `fecha_nacimiento`, `activo`, `createdAt`, `updatedAt`) VALUES (2, 'kechunt', 'kechunt@gmail.com', '$2b$10$2rDQKini2xHv0awu9rP16.pjtLRa5D8.a.8SAmMSfi.osuyNrNn0W', 'kechunt', 'velarde', 'padre', '2025-05-29 07:00:00', 1, '2025-12-09 02:52:42', '2025-12-09 02:52:42');
INSERT INTO `usuarios` (`id`, `username`, `email`, `password`, `nombre`, `apellidos`, `tipo_usuario`, `fecha_nacimiento`, `activo`, `createdAt`, `updatedAt`) VALUES (3, 'jona', 'jona@gmail.com', '$2b$10$Mpl4WBKrHvclQ8/MZFnG/uaUu3cP8KxNs5wcb2iwtjmjsGAjtYqo6', 'jona', 'ballesteros', 'hijo', '1999-02-10 07:00:00', 1, '2025-12-09 02:55:22', '2025-12-09 02:55:22');
UNLOCK TABLES;

SET FOREIGN_KEY_CHECKS=1;
