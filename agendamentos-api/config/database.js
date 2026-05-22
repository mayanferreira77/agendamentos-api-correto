// config/database.js
// Configurações e caminho do banco de dados SQLite

const path = require('path');

module.exports = {
  // Caminho do arquivo .sqlite (pode ser sobrescrito pela variável de ambiente DB_PATH)
  dbPath: process.env.DB_PATH
    ? path.resolve(process.env.DB_PATH)
    : path.resolve(__dirname, '..', 'database.sqlite'),
};
