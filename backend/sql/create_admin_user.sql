-- Script para crear usuario administrador
-- Usuario: admin
-- Contraseña: admin123
-- Ejecutar con: mysql -u root -p parentalhelper < create_admin_user.sql

USE `parentalhelper`;

-- Verificar si el usuario admin ya existe y eliminarlo si es necesario
DELETE FROM `usuarios` WHERE `username` = 'admin' OR `email` = 'admin@controlparental.com';

-- Insertar usuario administrador
INSERT INTO `usuarios` (
  `username`,
  `email`,
  `password`,
  `nombre`,
  `apellidos`,
  `tipo_usuario`,
  `fecha_nacimiento`,
  `activo`,
  `createdAt`,
  `updatedAt`
) VALUES (
  'admin',
  'admin@controlparental.com',
  '$2b$10$YyfhNIEwx3lHXGND9Cegw.GyE1U5yAasrrYLi1/uEAbkjns2R5EsS',
  'Administrador',
  'Sistema',
  'padre',
  '1990-01-01',
  1,
  NOW(),
  NOW()
);

-- Verificar que se creó correctamente
SELECT 
  id,
  username,
  email,
  nombre,
  apellidos,
  tipo_usuario,
  activo,
  createdAt
FROM `usuarios`
WHERE `username` = 'admin';
