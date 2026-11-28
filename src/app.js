const path = require('node:path');
const fs = require('node:fs');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const compression = require('compression');

const config = require('./shared/config');
const requestLogger = require('./shared/middleware/requestLogger');
const { notFoundHandler, errorHandler } = require('./shared/middleware/errorHandler');
const dashboard = require('./modules/dashboard');
const sensors = require('./modules/sensors');
const healthRoutes = require('./shared/http/health.routes');
const system = require('./modules/system');

const app = express();

app.disable('x-powered-by');
app.set('trust proxy', config.trustProxy);
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, '..', 'views'));
// static ถูก cache 1 วันใน production — ต่อ ?v= ท้าย URL ของ css/js ให้เปลี่ยนทุกครั้งที่ server
// เริ่มใหม่ (deploy) ไม่งั้น browser จะรัน dashboard.client.js ตัวเก่าค้างอยู่ได้ถึง 1 วัน
app.locals.assetVersion = Date.now().toString(36);
app.locals.site = dashboard.site;

app.use(helmet({
  // The same production container is also served over HTTP at localhost:8083.
  // Nginx handles HTTPS redirects; HSTS is added only to HTTPS requests below.
  strictTransportSecurity: false,
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      fontSrc: ["'self'"],
      workerSrc: ["'self'", 'blob:'],
      imgSrc: ["'self'", 'data:'],
      connectSrc: ["'self'"],
      upgradeInsecureRequests: null,
    },
  },
}));
const hsts = helmet.strictTransportSecurity();
app.use((req, res, next) => req.secure ? hsts(req, res, next) : next());
app.use(cors({ origin: config.corsOrigin === '*' ? true : config.corsOrigin.split(',') }));
app.use(compression({
  filter: (req, res) => {
    // SSE ต้องไม่ถูกบีบอัด ไม่งั้น event ค้างใน gzip buffer ไม่ถึง browser — เช็คจาก originalUrl
    // เพราะตอนที่ filter ถูกเรียก (writeHead ใน router ที่ mount ไว้) req.path เหลือแค่ '/events'
    if (req.originalUrl.startsWith('/api/sensors/events')) return false;
    return compression.filter(req, res);
  },
}));
app.use(express.json({ limit: '32kb' }));
app.use(requestLogger);
// ภาพเรนเดอร์ 3D โรงเรือนเห็ดความละเอียดสูง (Digital Twin Backdrop)
// คัดลอกเข้า public/img/greenhouse-backdrop.jpg โดยอัตโนมัติ (ถ้ายังไม่มี) เพื่อให้พร้อมทั้งตอนรันปกติและตอน Build Docker Image
const publicBackdrop = path.join(__dirname, '..', 'public', 'img', 'greenhouse-backdrop.jpg');
const generatedBackdrop = '/home/se-sskru/.gemini/antigravity/brain/3e875dd4-9e88-49ee-9a49-a9324ecdb62f/greenhouse_backdrop_1795875108925.jpg';
try {
  if (!fs.existsSync(publicBackdrop) && fs.existsSync(generatedBackdrop)) {
    fs.copyFileSync(generatedBackdrop, publicBackdrop);
  }
} catch {
  // ใน Docker container ที่มี read_only: true จะใช้ไฟล์ที่ถูก COPY เข้า public/img/ ตั้งแต่ตอน docker build
}
app.use(express.static(path.join(__dirname, '..', 'public'), { maxAge: config.isProduction ? '1d' : 0 }));
app.get('/img/greenhouse-backdrop.jpg', (req, res, next) => {
  const target = fs.existsSync(publicBackdrop) ? publicBackdrop : generatedBackdrop;
  res.sendFile(target, { maxAge: config.isProduction ? '7d' : 0 }, (err) => {
    if (err) next();
  });
});
// Chart.js เสิร์ฟจากเครื่องเอง ไม่พึ่ง CDN — หน้างานอาจมีแค่ LAN/เน็ตมือถือช้า
app.use('/vendor/chart.js', express.static(path.join(__dirname, '..', 'node_modules', 'chart.js', 'dist'), { maxAge: config.isProduction ? '7d' : 0 }));
// ฟอนต์ (Noto Sans Thai + Inter) เสิร์ฟจากเครื่องเอง — ไม่พึ่ง Google Fonts ไฟล์เปลี่ยนเฉพาะตอนอัปเดตแพ็กเกจ
const fontPackages = { 'noto-sans-thai': '@fontsource-variable/noto-sans-thai', inter: '@fontsource-variable/inter' };
Object.entries(fontPackages).forEach(([name, pkg]) => {
  app.use(`/vendor/fonts/${name}`, express.static(path.join(__dirname, '..', 'node_modules', pkg, 'files'), { maxAge: config.isProduction ? '30d' : 0, immutable: config.isProduction }));
});

app.use(dashboard.navLocals);

app.use('/api/sensors', sensors.router);
app.use('/api/system', system.router);
app.use('/healthz', healthRoutes);
app.use('/', dashboard.router);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
