const logger = require('../utils/logger');

function notFoundHandler(req, res) {
  // ไฟล์ที่ไม่มี (.js .css .png ...) ตอบสั้นๆ ไม่ต้องเรนเดอร์หน้า HTML เต็มหน้า
  if (!req.originalUrl.startsWith('/api/') && /\.[a-z0-9]{1,8}(\?.*)?$/i.test(req.originalUrl)) {
    return res.status(404).type('text/plain; charset=utf-8').send('Not found');
  }
  // API ตอบ JSON เสมอ แม้ client ส่ง Accept: */* (เช่น ESP32 / curl)
  if (!req.originalUrl.startsWith('/api/') && req.accepts('html')) {
    return res.status(404).render('error', { title: 'ไม่พบหน้านี้', robots: 'noindex', message: 'ไม่พบหน้าที่คุณต้องการ', status: 404, activePage: null });
  }
  res.status(404).json({ error: 'Not found' });
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  const status = err.status || 500;
  logger.error(err.message, { stack: err.stack, path: req.path });

  if (req.path.startsWith('/api/')) {
    return res.status(status).json({ error: status === 500 ? 'Internal server error' : err.message });
  }

  res.status(status).render('error', {
    title: 'เกิดข้อผิดพลาด',
    robots: 'noindex',
    message: status === 500 ? 'เกิดข้อผิดพลาดภายในระบบ กรุณาลองใหม่อีกครั้ง' : err.message,
    status,
    activePage: null,
  });
}

module.exports = { notFoundHandler, errorHandler };
