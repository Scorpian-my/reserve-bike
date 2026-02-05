const { getDB, saveDB } = require('../config/db');

exports.findOne = (where) => {
  const database = getDB();
  if (!database) return null;

  if (where.deliveryCode !== undefined && where.status) {
    const stmt = database.prepare('SELECT * FROM reservations WHERE deliveryCode = ? AND status = ?');
    stmt.bind([where.deliveryCode, where.status]);
    const row = stmt.step() ? stmt.getAsObject(null) : null;
    stmt.free();
    return row;
  }
  if (where.userId !== undefined && where.status) {
    const stmt = database.prepare('SELECT * FROM reservations WHERE userId = ? AND status = ?');
    stmt.bind([where.userId, where.status]);
    const row = stmt.step() ? stmt.getAsObject(null) : null;
    stmt.free();
    return row;
  }
  if (where.deliveryCode !== undefined) {
    const stmt = database.prepare('SELECT * FROM reservations WHERE deliveryCode = ?');
    stmt.bind([where.deliveryCode]);
    const row = stmt.step() ? stmt.getAsObject(null) : null;
    stmt.free();
    return row;
  }
  if (where.bikeId !== undefined && where.status) {
    const stmt = database.prepare('SELECT * FROM reservations WHERE bikeId = ? AND status = ?');
    stmt.bind([where.bikeId, where.status]);
    const row = stmt.step() ? stmt.getAsObject(null) : null;
    stmt.free();
    return row;
  }
  return null;
};

exports.create = (data) => {
  const database = getDB();
  const startTime = data.startTime ? new Date(data.startTime).toISOString() : new Date().toISOString();
  database.run(
    'INSERT INTO reservations (userId, bikeId, deliveryCode, startTime, status) VALUES (?, ?, ?, ?, ?)',
    [data.userId, data.bikeId, data.deliveryCode, startTime, 'active']
  );
  const result = database.exec('SELECT last_insert_rowid() as id');
  const id = result[0].values[0][0];
  saveDB();
  return {
    id,
    userId: data.userId,
    bikeId: data.bikeId,
    deliveryCode: data.deliveryCode,
    startTime,
    status: 'active',
  };
};

exports.update = (id, data) => {
  const database = getDB();
  const updates = [];
  const values = [];
  if (data.endTime !== undefined) {
    updates.push('endTime = ?');
    values.push(new Date(data.endTime).toISOString());
  }
  if (data.totalCost !== undefined) {
    updates.push('totalCost = ?');
    values.push(data.totalCost);
  }
  if (data.status !== undefined) {
    updates.push('status = ?');
    values.push(data.status);
  }
  if (updates.length > 0) {
    values.push(id);
    database.run(`UPDATE reservations SET ${updates.join(', ')} WHERE id = ?`, values);
    saveDB();
  }
};
