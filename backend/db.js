// Conexión a la base de datos reservio_gimnasio

const mysql = require('mysql2/promise');

// En local usamos MariaDB (XAMPP) y en Render, TiDB Cloud.
// Lo sabemos por la dirección del servidor.
const esTiDB = (process.env.DB_HOST || '').endsWith('tidbcloud.com');

// Un "pool" es un grupo de conexiones abiertas que se reutilizan,
// así no hay que conectarse de nuevo en cada petición.
// Los datos de conexión vienen del archivo .env (o de las variables de Render)
const db = mysql.createPool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  charset: 'utf8mb4',
  dateStrings: true, // Devuelve las fechas como texto: "2026-01-15"
  // TiDB Cloud exige una conexión cifrada (TLS) y comprobamos su certificado
  ssl: esTiDB ? { minVersion: 'TLSv1.2', rejectUnauthorized: true } : undefined
});

// TiDB Cloud usa la hora UTC. Ponemos la de España para que NOW() compare bien
// si una clase ya ha empezado. En local ya se usa la hora del ordenador.
if (esTiDB) {
  db.on('connection', (conexion) => {
    conexion.query("SET time_zone = 'Europe/Madrid'", (error) => {
      if (error) console.error('No se ha podido poner la hora de España:', error.message);
    });
  });
}

module.exports = db;
