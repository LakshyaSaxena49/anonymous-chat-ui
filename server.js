const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const mysql = require('mysql2/promise');
const path = require('path');

const DB_CONFIG = {
  host: 'localhost',
  user: 'root',
  password: 'MySql@321',
  database: 'chat_app'
};

async function createDbPool() {
  const pool = await mysql.createPool({
    host: DB_CONFIG.host,
    user: DB_CONFIG.user,
    password: DB_CONFIG.password,
    database: DB_CONFIG.database,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
  });
  return pool;
}

(async () => {
  const pool = await createDbPool();

  const app = express();
  const server = http.createServer(app);
  const io = new Server(server);

  app.use(express.json());
  app.use(express.static(path.join(__dirname, 'public')));

  app.get('/messages', async (req, res) => {
    try {
      const [rows] = await pool.query(
        'SELECT id, username, anonymous, text, created_at, avatar FROM messages ORDER BY created_at DESC LIMIT 100'
      );
      res.json(rows.reverse());
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'db error' });
    }
  });

  io.on('connection', (socket) => {
    console.log('client connected', socket.id);

    socket.on('send_message', async (msg) => {
      const { username = 'Anonymous', anonymous = true, text = '', avatar = '' } = msg;
      try {
        const [result] = await pool.query(
          'INSERT INTO messages (username, anonymous, text, avatar) VALUES (?, ?, ?, ?)',
          [username, anonymous ? 1 : 0, text, avatar]
        );
        const [rows] = await pool.query(
          'SELECT id, username, anonymous, text, created_at, avatar FROM messages WHERE id = ?',
          [result.insertId]
        );
        io.emit('new_message', rows[0]);
      } catch (err) {
        console.error('db insert error', err);
      }
    });

    socket.on('disconnect', () => {
      console.log('client disconnected', socket.id);
    });
  });

  const PORT = process.env.PORT || 3000;
  server.listen(PORT, () => console.log('Server running on port', PORT));
})();