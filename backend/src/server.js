require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { connectDatabase } = require('./db');

const app = express();
app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/astrology', require('./routes/astrology'));

app.use((err, req, res, next) => {
  if (err instanceof SyntaxError) return res.status(400).json({ message: 'Invalid JSON body' });
  console.error(err);
  res.status(500).json({ message: 'Internal server error' });
});

async function startServer() {
  const port = Number(process.env.PORT) || 5000;
  try {
    await connectDatabase();
    app.listen(port, () => console.log(`Backend listening on http://localhost:${port}`));
  } catch (error) {
    console.error('Database connection failed:', error.message);
    process.exit(1);
  }
}

startServer();
