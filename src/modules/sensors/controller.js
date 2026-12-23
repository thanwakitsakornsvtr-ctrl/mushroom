const { readingSchema } = require('./validation');
const sensorService = require('./service');
const sseHub = require('../../shared/events/sseHub');
const asyncHandler = require('../../shared/utils/asyncHandler');
const config = require('../../shared/config');

const createReading = asyncHandler(async (req, res) => {
  const parsed = readingSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid payload', details: parsed.error.flatten() });
  }
  const reading = sensorService.recordReading(parsed.data);
  res.status(201).json(reading);
});

const getLatest = asyncHandler(async (req, res) => {
  const latest = sensorService.getLatestWithStatus();
  if (!latest) {
    // ยังไม่มีข้อมูลไม่ใช่ข้อผิดพลาด — 204 กัน console แดงตอนระบบเพิ่งเริ่ม
    return res.status(204).end();
  }
  res.json({ ...latest, deviceOfflineSeconds: config.deviceOfflineSeconds });
});

const getHistory = asyncHandler(async (req, res) => {
  const hours = Math.min(Math.max(Number(req.query.hours) || 24, 1), 168);
  const readings = sensorService.getHistory(hours);
  const limit = sensorService.HISTORY_MAX_ROWS;
  res.json({ hours, limit, truncated: readings.length >= limit, readings });
});

function streamEvents(req, res) {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  });
  res.write('\n');

  sseHub.addClient(res);

  req.on('close', () => {
    sseHub.removeClient(res);
  });
}

module.exports = { createReading, getLatest, getHistory, streamEvents };
