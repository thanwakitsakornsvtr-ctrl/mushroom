const sensorService = require('../sensors');
const systemService = require('../system');
const { thresholds } = sensorService;
const config = require('../../shared/config');
const plugView = require('../../../public/js/plug-view');
const labels = require('../../../public/js/labels');
const { controlLogic } = systemService;
const asyncHandler = require('../../shared/utils/asyncHandler');
const site = require('./site');
const buildFaq = require('./faq');
const { safeLatest } = require('./navLocals');

// จำนวนแถวในตาราง "ประวัติล่าสุด" (ฝั่ง browser ใช้ค่าเดียวกันตอนเพิ่มแถวสด)
const TABLE_ROWS = 5;

const renderDashboard = asyncHandler(async (req, res) => {
  const latest = sensorService.getLatestWithStatus();
  const chartSeries = sensorService.getChartSeries(24);
  const recent = sensorService.getRecent(TABLE_ROWS);
  const stats = sensorService.getStats(24);
  const plugs = systemService.getPlugs();
  const decisions = systemService.getRecentDecisions(24, TABLE_ROWS);

  res.render('dashboard', {
    title: 'สภาพโรงเรือน',
    description: 'ติดตาม CO₂ อุณหภูมิ ความชื้น และสถานะเครื่องพ่นน้ำอัตโนมัติของโรงเห็ดนางฟ้า',
    canonicalPath: '/',
    activePage: 'dashboard',
    latest,
    chartSeries,
    chartBucketSeconds: sensorService.CHART_BUCKET_SECONDS,
    recent,
    stats,
    thresholds,
    plugs,
    plugView,
    labels,
    logic: controlLogic,
    nowMs: Date.now(),
    plugStaleSeconds: config.plugStaleSeconds,
    deviceOfflineSeconds: config.deviceOfflineSeconds,
    decisions,
    tableRows: TABLE_ROWS,
    co2DangerAt: controlLogic.co2DangerAtOrAbove,
  });
});

const renderMonitoring = asyncHandler(async (req, res) => {
  const latest = sensorService.getLatestWithStatus();
  const recent = sensorService.getRecent(10);
  const plugs = systemService.getPlugs();
  const decisions = systemService.getRecentDecisions(24, 10);

  res.render('monitoring', {
    title: 'Monitoring & คู่มือแก้ไขปัญหา (สำหรับช่าง)',
    description: 'หน้าตรวจสอบสถานะเชิงเทคนิคและแนวทางดำเนินการเมื่อเกิดเหตุผิดปกติในระบบโรงเห็ด',
    canonicalPath: '/monitoring',
    robots: 'noindex, nofollow',
    activePage: 'monitoring',
    latest,
    recent,
    thresholds,
    plugs,
    plugView,
    labels,
    logic: controlLogic,
    nowMs: Date.now(),
    plugStaleSeconds: config.plugStaleSeconds,
    deviceOfflineSeconds: config.deviceOfflineSeconds,
    decisions,
    co2DangerAt: controlLogic.co2DangerAtOrAbove,
  });
});

const renderLearn = asyncHandler(async (req, res) => {
  const latest = safeLatest();

  res.render('learn', {
    title: 'ความรู้เรื่องเห็ดนางฟ้า',
    description: 'คู่มือเข้าใจง่ายสำหรับเกษตรกร: อุณหภูมิ ความชื้น และอากาศ CO₂ มีผลต่อการเติบโตของเห็ดนางฟ้าอย่างไร พร้อมวิธีสังเกตอาการ',
    canonicalPath: '/learn',
    activePage: 'learn',
    latest,
    thresholds,
    logic: controlLogic,
    labels,
    nowMs: Date.now(),
  });
});

// ไม่อ่านข้อมูลสด — หน้านี้ต้องเปิดได้แม้ฐานข้อมูลหรือกล่องควบคุมมีปัญหา
const renderFaq = asyncHandler(async (req, res) => {
  res.render('faq', {
    title: 'ถาม-ตอบการใช้งาน',
    description: 'คำตอบสั้นๆ สำหรับคนดูแลโรงเรือนเห็ด: หน้าจอขาดการติดต่อ เครื่องพ่นน้ำไม่หยุด อากาศแห้ง ไฟดับ และความหมายของคำบนหน้าจอ',
    canonicalPath: '/faq',
    activePage: 'faq',
    sections: buildFaq({ thresholds, logic: controlLogic }),
  });
});

module.exports = { renderDashboard, renderLearn, renderMonitoring, renderFaq };
