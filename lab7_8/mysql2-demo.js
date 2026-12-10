require('dotenv').config();
const mysql = require('mysql2/promise');
(async () => {
  const pool = mysql.createPool({
    host: process.env.MYSQL_HOST || '127.0.0.1', port: Number(process.env.MYSQL_PORT || 3306),
    user: process.env.MYSQL_USER || 'root', password: process.env.MYSQL_PASSWORD || '',
    database: process.env.MYSQL_DATABASE || 'moviemanager', waitForConnections: true, connectionLimit: 5
  });
  try {
    // Promise API, пул подключений и параметризованные запросы
    await pool.execute('CREATE TABLE IF NOT EXISTS sql_demo_notes (id INT AUTO_INCREMENT PRIMARY KEY, text VARCHAR(150) NOT NULL)');
    const [created] = await pool.execute('INSERT INTO sql_demo_notes (text) VALUES (?)', ['new note']);
    console.log('CREATE:', created.insertId);
    let [rows] = await pool.execute('SELECT * FROM sql_demo_notes WHERE id = ?', [created.insertId]);
    console.log('READ:', rows);
    await pool.execute('UPDATE sql_demo_notes SET text = ? WHERE id = ?', ['updated note', created.insertId]);
    [rows] = await pool.execute('SELECT * FROM sql_demo_notes WHERE id = ?', [created.insertId]);
    console.log('UPDATE:', rows);
    await pool.execute('DELETE FROM sql_demo_notes WHERE id = ?', [created.insertId]);
    console.log('DELETE: id', created.insertId);
  } catch (e) { console.error(e.message); process.exitCode = 1; }
  finally { await pool.end(); }
})();
