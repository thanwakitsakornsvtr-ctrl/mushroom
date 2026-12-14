const db = require('../../shared/db');

db.exec(`
  CREATE TABLE IF NOT EXISTS readings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    device_id TEXT NOT NULL,
    co2 INTEGER,
    temperature REAL,
    humidity REAL,
    sht40_temperature REAL,
    sht40_humidity REAL,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );
`);

// Migrate existing databases created before SHT40 columns or nullable SCD40 columns existed
const cols = db.prepare('PRAGMA table_info(readings)').all();
const colNames = new Set(cols.map((c) => c.name));
if (!colNames.has('sht40_temperature')) db.exec('ALTER TABLE readings ADD COLUMN sht40_temperature REAL;');
if (!colNames.has('sht40_humidity')) db.exec('ALTER TABLE readings ADD COLUMN sht40_humidity REAL;');

const co2Col = cols.find((c) => c.name === 'co2');
if (co2Col && co2Col.notnull === 1) {
  db.exec(`
    BEGIN;
    CREATE TABLE readings_new (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      device_id TEXT NOT NULL,
      co2 INTEGER,
      temperature REAL,
      humidity REAL,
      sht40_temperature REAL,
      sht40_humidity REAL,
      created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    );
    INSERT INTO readings_new (id, device_id, co2, temperature, humidity, sht40_temperature, sht40_humidity, created_at)
    SELECT id, device_id, co2, temperature, humidity, sht40_temperature, sht40_humidity, created_at FROM readings;
    DROP TABLE readings;
    ALTER TABLE readings_new RENAME TO readings;
    COMMIT;
  `);
}

db.exec('CREATE INDEX IF NOT EXISTS idx_readings_created_at ON readings(created_at);');
db.exec('CREATE INDEX IF NOT EXISTS idx_readings_device_id ON readings(device_id);');

module.exports = db;
