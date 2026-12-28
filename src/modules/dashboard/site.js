/**
 * ข้อมูลสาธารณะของฟาร์ม — ใช้ในหน้าแรก, footer, meta/SEO
 *
 * ค่าที่เป็นข้อมูลจริงของฟาร์ม (ที่อยู่ เบอร์โทร LINE ฯลฯ) ตั้งผ่าน env เท่านั้น
 * ถ้าไม่ได้ตั้ง ส่วนนั้นจะถูกซ่อนบนหน้าเว็บ — ไม่มีข้อมูลสมมติแสดงให้คนทั่วไปเห็น
 */
const config = require('../../shared/config');

const env = (name) => (process.env[name] || '').trim();

const telHref = (number) => (number ? `tel:${number.replace(/[^\d+]/g, '')}` : '');

const phone = env('FARM_PHONE');
const caretakerPhone = env('CARETAKER_PHONE');

module.exports = {
  name: 'โรงเห็ดนางฟ้า',
  nameEn: 'Nang Fa Mushroom Farm',
  area: 'กันทรลักษ์ · ศรีสะเกษ',
  areaFull: 'อำเภอกันทรลักษ์ จังหวัดศรีสะเกษ',
  tagline: 'เห็ดนางฟ้าสดจากโรงเรือนที่ดูแลสภาพอากาศอัตโนมัติ',
  description: 'โรงเห็ดนางฟ้า อำเภอกันทรลักษ์ จังหวัดศรีสะเกษ — เพาะเห็ดในโรงเรือนที่วัดคาร์บอนไดออกไซด์ อุณหภูมิ และความชื้นในอากาศ พร้อมระบบดูแลสภาพโรงเรือนอัตโนมัติ',
  baseUrl: config.siteUrl,
  locale: 'th_TH',
  themeColor: '#EADFCB',
  contact: {
    address: env('FARM_ADDRESS'),
    phone,
    phoneHref: telHref(phone),
    line: env('FARM_LINE'),
    lineHref: env('FARM_LINE')
      ? `https://line.me/ti/p/${encodeURIComponent(env('FARM_LINE'))}`
      : '',
    facebookUrl: env('FARM_FACEBOOK_URL'),
    mapUrl: env('FARM_MAP_URL'),
  },
  // คนที่ให้โทรหาเมื่อระบบมีปัญหา (หน้า /faq) — แยกจากเบอร์ฟาร์มซึ่งไว้ให้ลูกค้าติดต่อ
  caretaker: { phone: caretakerPhone, phoneHref: telHref(caretakerPhone) },
  // รายการผลผลิตที่หน้าแรกจะแสดง — เติมเมื่อมีข้อมูลจริง เช่น
  // { name: 'เห็ดนางฟ้าสด', note: 'เก็บสดทุกเช้า' }
  products: [],
};
