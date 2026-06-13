const fs = require('fs');
const path = require('path');
const { Sequelize } = require('sequelize');

const DB_DIALECT = (process.env.DB_DIALECT || 'sqlite').toLowerCase();
const DB_NAME = process.env.DB_NAME || 'faarsa_car_wash';
const DB_USER = process.env.DB_USER || 'root';
const DB_PASS = process.env.DB_PASS || '';
const DB_HOST = process.env.DB_HOST || 'localhost';

let sequelize;

if (DB_DIALECT === 'mysql') {
  sequelize = new Sequelize(DB_NAME, DB_USER, DB_PASS, {
    host: DB_HOST,
    dialect: 'mysql',
    logging: false,
  });
} else {
  const dataDir = path.join(__dirname, '..', 'data');
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  sequelize = new Sequelize({
    dialect: 'sqlite',
    storage: path.join(dataDir, 'faarsa.sqlite'),
    logging: false,
  });
}

module.exports = sequelize;