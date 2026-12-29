import express from 'express';
import cors from 'cors';
import fs from 'fs/promises';
import http from 'http';
import { Server } from 'socket.io';

const app = express();
const httpServer = http.createServer(app);
const io = new Server(httpServer, {
  cors: { origin: '*' } // разрешаем телефонам подключаться с порта 5173
});
const PORT = 3000;
const DB_PATH = './db.json';

// 1. Настраиваем "прослойки" (middlewares)
app.use(cors()); // Разрешает запросы с других адресов (с порта 5173 Vite и из расширения)
app.use(express.json()); // Учит Express автоматически превращать входящий JSON в JS-объект req.body

// 2. Вспомогательная функция для чтения базы
async function readDb() {
  const data = await fs.readFile(DB_PATH, 'utf-8');
  return JSON.parse(data);
}

async function writeDb(data) {
  // null, 2 — делает красивый форматированный JSON с отступами в 2 пробела
  await fs.writeFile(DB_PATH, JSON.stringify(data, null, 2), 'utf-8');
}


// 3. Маршрут GET: отдать всю базу данных
app.get('/api/db', async (req, res) => {
  try {
    const db = await readDb();
    res.json(db); // Отправляем объект в виде JSON-ответа
  } catch (error) {
    res.status(500).json({ error: 'Ошибка чтения базы данных' });
  }
});

app.post('/api/items', async (req, res) => {
  try {
    const {en, ru} = req.body
    if (!en || !ru) {
        return res.status(400).json({ error: 'Не все необходимые поля присутствуют!' })
    }
    const db = await readDb()
    const newItem = {
        id: Date.now(),
        en: en.trim(),
        ru: ru.trim(),
        type: en.trim().includes(' ') ? 'phrase' : 'word',
        sessionId: db.currentSessionId,
    }
    db.items.unshift(newItem)
    await writeDb(db)
    io.emit('item_added', newItem);
    res.status(201).json(newItem)
  } catch (error) { 
    res.status(500).json({ error: 'Ошибка сохранения' }); 
  } 
});

app.post('/api/sessions/next', async (req, res) => {
  try {
    const db = await readDb()
    db.currentSessionId += 1
    await writeDb(db)  
    io.emit('session_changed', db.currentSessionId);
    res.json({ currentSessionId: db.currentSessionId })
  } catch (error) { 
    res.status(500).json({ error: 'Ошибка' }); 
  } 
});

// 4. Запуск сервера
// '0.0.0.0' означает, что сервер принимает подключения не только с ноута, но и по домашнему Wi-Fi
httpServer.listen(PORT, '0.0.0.0', () => {
  console.log(`Сервер + WebSocket запущены на http://localhost:${PORT}`);
});

