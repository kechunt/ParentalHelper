-- Respaldo de base de datos: Loktarogar
-- Fecha: 2025-12-08T07:45:33.038Z

-- Crear la base de datos si no existe
CREATE DATABASE IF NOT EXISTS `parentalhelper`;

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
  `accion` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `tabla_afectada` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `registro_id` int DEFAULT NULL,
  `datos_anteriores` json DEFAULT NULL,
  `datos_nuevos` json DEFAULT NULL,
  `ip_address` varchar(45) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `user_agent` text COLLATE utf8mb4_unicode_ci,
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
  `codigo` varchar(10) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Código único de invitación',
  `padre_id` int NOT NULL COMMENT 'ID del padre que genera el código',
  `tipo` enum('hijo','pareja') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'hijo' COMMENT 'Tipo de invitación',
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Estructura de tabla: grupos_familiares
DROP TABLE IF EXISTS `grupos_familiares`;
CREATE TABLE `grupos_familiares` (
  `id` int NOT NULL AUTO_INCREMENT,
  `nombre` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `descripcion` text COLLATE utf8mb4_unicode_ci,
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Estructura de tabla: Metas
DROP TABLE IF EXISTS `Metas`;
CREATE TABLE `Metas` (
  `id` int NOT NULL AUTO_INCREMENT,
  `hijo_id` int NOT NULL,
  `grupo_familiar_id` int NOT NULL,
  `creado_por` int NOT NULL,
  `titulo` varchar(200) COLLATE utf8mb4_unicode_ci NOT NULL,
  `premio` text COLLATE utf8mb4_unicode_ci NOT NULL,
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Estructura de tabla: password_resets
DROP TABLE IF EXISTS `password_resets`;
CREATE TABLE `password_resets` (
  `id` int NOT NULL AUTO_INCREMENT,
  `usuario_id` int NOT NULL,
  `token` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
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
  `titulo` varchar(200) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Título de la tarea repetitiva (ej: "Hacer la tarea", "Bañarse", "Tender la cama")',
  `descripcion` text COLLATE utf8mb4_unicode_ci COMMENT 'Descripción opcional de la tarea',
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
  `mensaje` text COLLATE utf8mb4_unicode_ci NOT NULL,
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Estructura de tabla: refresh_tokens
DROP TABLE IF EXISTS `refresh_tokens`;
CREATE TABLE `refresh_tokens` (
  `id` int NOT NULL AUTO_INCREMENT,
  `usuario_id` int NOT NULL,
  `token` varchar(500) COLLATE utf8mb4_unicode_ci NOT NULL,
  `expires_at` datetime NOT NULL,
  `revoked` tinyint(1) DEFAULT '0',
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `token` (`token`),
  KEY `refresh_tokens_usuario_id` (`usuario_id`),
  KEY `refresh_tokens_token` (`token`),
  CONSTRAINT `refresh_tokens_ibfk_1` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Estructura de tabla: solicitudes_prorroga
DROP TABLE IF EXISTS `solicitudes_prorroga`;
CREATE TABLE `solicitudes_prorroga` (
  `id` int NOT NULL AUTO_INCREMENT,
  `tarea_id` int NOT NULL COMMENT 'ID de la tarea para la cual se solicita prórroga',
  `hijo_id` int NOT NULL COMMENT 'ID del hijo que solicita la prórroga',
  `tipo_prorroga` enum('tiempo','hora') COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Tipo de prórroga: tiempo (días/horas adicionales) o hora (cambiar hora de realización)',
  `tiempo_solicitado` int DEFAULT NULL COMMENT 'Tiempo solicitado en minutos (solo si tipo_prorroga es "tiempo")',
  `nueva_hora` time DEFAULT NULL COMMENT 'Nueva hora solicitada (solo si tipo_prorroga es "hora")',
  `nueva_fecha` date DEFAULT NULL COMMENT 'Nueva fecha solicitada (opcional, para ambos tipos)',
  `justificacion` text COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Justificación del hijo para la solicitud de prórroga',
  `estado` enum('pendiente','aceptada','denegada') COLLATE utf8mb4_unicode_ci DEFAULT 'pendiente' COMMENT 'Estado de la solicitud',
  `comentario_padre` text COLLATE utf8mb4_unicode_ci COMMENT 'Comentario del padre al aceptar o denegar la solicitud',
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
  `estado_actual` enum('realizada','no_realizada') COLLATE utf8mb4_unicode_ci NOT NULL,
  `estado_solicitado` enum('realizada','no_realizada') COLLATE utf8mb4_unicode_ci NOT NULL,
  `comentario` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `estado_solicitud` enum('pendiente','aceptada','rechazada') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'pendiente',
  `comentario_padre` text COLLATE utf8mb4_unicode_ci,
  `procesado_por` int DEFAULT NULL,
  `fecha_procesamiento` datetime DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `nueva_fecha` date DEFAULT NULL COMMENT 'Nueva fecha para la tarea si se otorga más tiempo',
  `nueva_hora` time DEFAULT NULL COMMENT 'Nueva hora para la tarea si se otorga más tiempo',
  `tipo_accion` enum('cambiar_estado','dar_mas_tiempo') COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'Tipo de acción tomada al aceptar la solicitud',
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
  `justificacion` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `estado` enum('pendiente','aceptada','denegada') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'pendiente',
  `comentario_padre` text COLLATE utf8mb4_unicode_ci,
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL,
  PRIMARY KEY (`id`),
  KEY `tarea_id` (`tarea_id`),
  KEY `hijo_id` (`hijo_id`),
  CONSTRAINT `solicitudesprorroga_ibfk_1` FOREIGN KEY (`tarea_id`) REFERENCES `Tareas` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `solicitudesprorroga_ibfk_2` FOREIGN KEY (`hijo_id`) REFERENCES `Usuarios` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Estructura de tabla: SolicitudesRevision
DROP TABLE IF EXISTS `SolicitudesRevision`;
CREATE TABLE `SolicitudesRevision` (
  `id` int NOT NULL AUTO_INCREMENT,
  `tarea_id` int NOT NULL,
  `hijo_id` int NOT NULL,
  `nuevo_estado` enum('realizada','no_realizada') COLLATE utf8mb4_unicode_ci NOT NULL,
  `justificacion` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `estado` enum('pendiente','aceptada','denegada') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'pendiente',
  `comentario_padre` text COLLATE utf8mb4_unicode_ci,
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL,
  PRIMARY KEY (`id`),
  KEY `tarea_id` (`tarea_id`),
  KEY `hijo_id` (`hijo_id`),
  CONSTRAINT `solicitudesrevision_ibfk_1` FOREIGN KEY (`tarea_id`) REFERENCES `Tareas` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `solicitudesrevision_ibfk_2` FOREIGN KEY (`hijo_id`) REFERENCES `Usuarios` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Estructura de tabla: tareas
DROP TABLE IF EXISTS `tareas`;
CREATE TABLE `tareas` (
  `id` int NOT NULL AUTO_INCREMENT,
  `grupo_familiar_id` int NOT NULL,
  `asignado_a` int NOT NULL COMMENT 'ID del hijo al que se asigna la tarea',
  `creado_por` int NOT NULL COMMENT 'ID del padre que crea la tarea',
  `titulo` varchar(200) COLLATE utf8mb4_unicode_ci NOT NULL,
  `descripcion` text COLLATE utf8mb4_unicode_ci,
  `fecha` date NOT NULL,
  `hora` time DEFAULT NULL,
  `duracion_minutos` int DEFAULT NULL COMMENT 'Duración estimada en minutos',
  `estado` enum('pendiente','realizada','no_realizada') COLLATE utf8mb4_unicode_ci DEFAULT 'pendiente',
  `comentario_hijo` text COLLATE utf8mb4_unicode_ci COMMENT 'Comentario del hijo cuando marca como no realizada',
  `fecha_realizacion` datetime DEFAULT NULL COMMENT 'Fecha y hora en que el hijo marcó la tarea como realizada',
  `alerta_minutos_antes` int DEFAULT '30' COMMENT 'Minutos antes de la hora programada para enviar alerta (30 o 60)',
  `tipo_meta` enum('diaria','semanal') COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL,
  `plantilla_tarea_id` int DEFAULT NULL,
  `es_repetitiva` tinyint(1) DEFAULT '0',
  `tipo_tarea` enum('unica','repetitiva') COLLATE utf8mb4_unicode_ci DEFAULT 'unica' COMMENT 'Tipo de tarea: única o repetitiva',
  `duracion_repetitiva` enum('indefinido','semana','mes') COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'Duración de la tarea repetitiva: indefinido, una semana o un mes',
  `dias_semana` json DEFAULT NULL COMMENT 'Array de días de la semana [0-6] donde 0=domingo, 1=lunes, etc. Solo para tareas repetitivas',
  `tarea_repetitiva_id` int DEFAULT NULL,
  `comentario_padre` text COLLATE utf8mb4_unicode_ci COMMENT 'Comentario del padre para el hijo sobre la tarea',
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Estructura de tabla: usuario_grupo
DROP TABLE IF EXISTS `usuario_grupo`;
CREATE TABLE `usuario_grupo` (
  `id` int NOT NULL AUTO_INCREMENT,
  `usuario_id` int NOT NULL,
  `grupo_familiar_id` int NOT NULL,
  `rol_en_familia` enum('padre','hijo') COLLATE utf8mb4_unicode_ci NOT NULL,
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `usuario_grupo_grupo_familiar_id_usuario_id_unique` (`usuario_id`,`grupo_familiar_id`),
  UNIQUE KEY `usuario_grupo_usuario_id_grupo_familiar_id` (`usuario_id`,`grupo_familiar_id`),
  KEY `grupo_familiar_id` (`grupo_familiar_id`),
  CONSTRAINT `usuario_grupo_ibfk_1` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `usuario_grupo_ibfk_2` FOREIGN KEY (`grupo_familiar_id`) REFERENCES `grupos_familiares` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Estructura de tabla: usuarios
DROP TABLE IF EXISTS `usuarios`;
CREATE TABLE `usuarios` (
  `id` int NOT NULL AUTO_INCREMENT,
  `username` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `email` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `password` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `nombre` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `apellidos` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `tipo_usuario` enum('padre','hijo') COLLATE utf8mb4_unicode_ci NOT NULL,
  `fecha_nacimiento` datetime DEFAULT NULL,
  `activo` tinyint(1) DEFAULT '1',
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `email` (`email`),
  UNIQUE KEY `username` (`username`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS=1;
