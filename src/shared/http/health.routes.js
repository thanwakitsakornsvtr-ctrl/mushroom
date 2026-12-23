const { Router } = require('express');
const db = require('../db');
const logger = require('../utils/logger');

const router = Router();

// ตอบ 200 เมื่อโปรเซสและฐานข้อมูลพร้อม, 503 (JSON) เมื่ออ่านฐานข้อมูลไม่ได้ — ให้ Docker/Railway/nginx รู้ว่าไม่ healthy
router.get('/', (req, res) => {
  try {
    db.prepare('SELECT 1').get();
  } catch (err) {
    logger.error('healthz: database check failed', { error: err.message });
    return res.status(503).json({ status: 'error', db: 'unavailable', timestamp: new Date().toISOString() });
  }
  res.json({ status: 'ok', db: 'ok', uptime: process.uptime(), timestamp: new Date().toISOString() });
});

module.exports = router;
