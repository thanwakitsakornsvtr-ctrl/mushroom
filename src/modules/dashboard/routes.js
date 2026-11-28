const { Router } = require('express');
const controller = require('./controller');

const router = Router();

router.get('/', controller.renderDashboard);
router.get('/monitoring', controller.renderMonitoring);
// ระบบรวมเหลือหน้าหลักและหน้า monitoring สำหรับช่าง — redirect เส้นทางเดิมทั้งหมดกลับมาที่ /
router.get('/about', (req, res) => res.redirect(301, '/'));
router.get('/dashboard', (req, res) => res.redirect(301, '/'));
router.get('/logic', (req, res) => res.redirect(301, '/'));
router.get('/how-it-works', (req, res) => res.redirect(301, '/'));

module.exports = router;
