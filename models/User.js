const { getDB, saveDB } = require('../config/db');
const bcrypt = require('bcryptjs');

exports.findOne = (where) => {
  const database = getDB();
  if (!database) return null;

  if (where.nationalId) {
    const stmt = database.prepare('SELECT * FROM users WHERE nationalId = ?');
    stmt.bind([where.nationalId]);
    const row = stmt.step() ? stmt.getAsObject(null) : null;
    stmt.free();
    return row;
  }
  if (where.id) {
    const stmt = database.prepare('SELECT * FROM users WHERE id = ?');
    stmt.bind([where.id]);
    const row = stmt.step() ? stmt.getAsObject(null) : null;
    stmt.free();
    return row;
  }
  return null;
};

exports.create = async (data) => {
  const database = getDB();
  const hashedPassword = await bcrypt.hash(data.password, 10);

  database.run(
    'INSERT INTO users (nationalId, password, walletBalance, createdAt) VALUES (?, ?, ?, ?)',
    [data.nationalId, hashedPassword, data.walletBalance || 100000, new Date().toISOString()]
  );

  const result = database.exec('SELECT last_insert_rowid() as id');
  const id = result[0].values[0][0];
  saveDB();

  return {
    id,
    nationalId: data.nationalId,
    walletBalance: data.walletBalance || 100000,
    createdAt: new Date().toISOString()
  };
};

exports.update = (id, data) => {
  const database = getDB();
  const updates = [];
  const values = [];

  if (data.walletBalance !== undefined) {
    updates.push('walletBalance = ?');
    values.push(data.walletBalance);
  }

  if (updates.length > 0) {
    values.push(id);
    database.run(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`, values);
    saveDB();
  }
};

exports.verifyPassword = async (password, hashedPassword) => {
  return await bcrypt.compare(password, hashedPassword);
};