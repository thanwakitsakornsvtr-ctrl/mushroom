const { Router } = require('express');
const controller = require('./controller');

const router = Router();

router.get('/', controller.renderDashboard);
router.get('/learn', controller.renderLearn);
router.get('/faq', controller.renderFaq);
router.get('/monitoring', controller.renderMonitoring);
// redirect เส้นทางเดิมที่ไม่ได้ใช้งานกลับมาที่ / หรือ /learn
router.get('/about', (req, res) => res.redirect(301, '/'));
router.get('/dashboard', (req, res) => res.redirect(301, '/'));
router.get('/logic', (req, res) => res.redirect(301, '/learn'));
router.get('/how-it-works', (req, res) => res.redirect(301, '/learn'));

module.exports = router;
