// Conexión a la base de datos reservio_gimnasio

const mysql = require('mysql2/promise');

// Un "pool" es un grupo de conexiones abiertas que se reutilizan,
// así no hay que conectarse de nuevo en cada petición.
// Los datos de conexión vienen del archivo .env
const db = mysql.createPool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  charset: 'utf8mb4',
  dateStrings: true // Devuelve las fechas como texto: "2026-01-15"
});

module.exports = db;
