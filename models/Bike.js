const { getDB, saveDB } = require('../config/db');

exports.findOne = (where) => {
  const database = getDB();
  if (!database) return null;

  if (where.status) {
    const stmt = database.prepare('SELECT * FROM bikes WHERE status = ?');
    stmt.bind([where.status]);
    const row = stmt.step() ? stmt.getAsObject(null) : null;
    stmt.free();
    return row ? { id: row.id, bikeNumber: row.bikeNumber, name: row.name, status: row.status, createdAt: row.createdAt } : null;
  }
  if (where.id) {
    const stmt = database.prepare('SELECT * FROM bikes WHERE id = ?');
    stmt.bind([where.id]);
    const row = stmt.step() ? stmt.getAsObject(null) : null;
    stmt.free();
    return row;
  }
  return null;
};

exports.findByPk = (id) => {
  const database = getDB();
  if (!database) return null;
  const stmt = database.prepare('SELECT * FROM bikes WHERE id = ?');
  stmt.bind([id]);
  const row = stmt.step() ? stmt.getAsObject(null) : null;
  stmt.free();
  return row;
};

exports.create = (data) => {
  const database = getDB();
  database.run('INSERT INTO bikes (bikeNumber, name, status) VALUES (?, ?, ?)', [data.bikeNumber, data.name, data.status || 'available']);
  const result = database.exec('SELECT last_insert_rowid() as id');
  const id = result[0].values[0][0];
  saveDB();
  return { id, bikeNumber: data.bikeNumber, name: data.name, status: data.status || 'available', createdAt: new Date().toISOString() };
};

exports.update = (id, data) => {
  const database = getDB();
  database.run('UPDATE bikes SET status = ? WHERE id = ?', [data.status, id]);
  saveDB();
};

exports.findAll = () => {
  const database = getDB();
  const result = database.exec('SELECT * FROM bikes ORDER BY id');
  if (result.length > 0 && result[0].values) {
    return result[0].values.map(row => ({
      id: row[0],
      bikeNumber: row[1],
      name: row[2],
      status: row[3],
      createdAt: row[4]
    }));
  }
  return [];
};

exports.count = () => {
  const database = getDB();
  const result = database.exec('SELECT COUNT(*) as cnt FROM bikes');
  return (result[0] && result[0].values[0][0]) || 0;
};
