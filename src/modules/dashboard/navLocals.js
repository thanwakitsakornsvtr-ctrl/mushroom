/**
 * navLocals middleware — inject device online status into res.locals
 * so every EJS template (dashboard, logic, error …) can render the
 * correct navbar state on the first server-side render.
 *
 * Fields added to res.locals:
 *   navOnline       {boolean}      – true = last reading is fresh
 *   navLastUpdated  {string|null}  – ISO timestamp of the last reading
 *   navOfflineSeconds {number}     – silence longer than this = device offline
 */
const sensorService = require('../sensors');
const labels = require('../../../public/js/labels');
const config = require('../../shared/config');
const logger = require('../../shared/utils/logger');

// ฐานข้อมูลมีปัญหา → navbar ถอยไปแสดง "ไม่มีข้อมูล" แทนที่จะล้มทั้งเว็บ (หน้าความรู้/หน้าข้อผิดพลาดยังเปิดได้)
function safeLatest() {
  try {
    return sensorService.getLatestWithStatus();
  } catch (err) {
    logger.warn('navLocals: cannot read latest reading', { error: err.message });
    return null;
  }
}

function navLocals(req, res, next) {
  const latest = safeLatest();
  res.locals.navOnline      = latest ? latest.online : false;
  res.locals.navLastUpdated = latest ? latest.createdAt : null;
  res.locals.navOfflineSeconds = config.deviceOfflineSeconds;
  res.locals.navUpdatedText = latest ? labels.relativeTime(latest.createdAt, Date.now()) : 'ยังไม่มีข้อมูล';
  res.locals.navUpdatedShort = latest ? labels.relativeTimeShort(latest.createdAt, Date.now()) : '';
  res.locals.navUpdatedFull = latest ? labels.fullTime(latest.createdAt) : '';
  res.locals.navConnectionText = labels.connection({ hasData: !!latest, online: !!latest && latest.online });
  next();
}

navLocals.safeLatest = safeLatest;
module.exports = navLocals;
