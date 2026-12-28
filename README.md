# Mushroom Web

เว็บติดตามสภาพโรงเรือนเห็ดนางฟ้า ใช้ Node.js, Express, EJS และ SQLite
จัดโครงสร้างเป็น **Modular Monolith**: แบ่งโค้ดตามหน้าที่ของระบบ
ทุกโมดูลทำงานใน Node.js process เดียว ใช้ฐานข้อมูล SQLite ร่วมกัน และ deploy เป็นแอปเดียว

## โครงสร้าง

```text
src/
├── app.js                  # ประกอบ Express middleware และ routes ของโมดูล
├── server.js               # เปิด HTTP server และปิด resources เมื่อหยุดแอป
├── scheduler.js            # เรียกแต่ละโมดูลล้างประวัติที่หมดอายุ
├── modules/
│   ├── dashboard/          # หน้าเว็บ ข้อมูลฟาร์ม และสถานะบน navbar
│   ├── sensors/            # รับ/อ่านค่าเซนเซอร์ ประวัติ สถิติ และจุดกราฟ
│   └── system/             # รับผลการตัดสินใจ ผลสั่งอุปกรณ์ และสถานะปลั๊ก
└── shared/
    ├── config/             # อ่าน environment variables
    ├── db/                 # เปิด SQLite connection และตั้งค่า WAL
    ├── events/             # ส่ง event ไป browser ผ่าน SSE
    ├── http/               # Health check
    ├── middleware/         # API key, request logging และ error handling
    └── utils/              # Logger และ async handler
public/                     # CSS, JavaScript, รูป และ manifest
views/                      # EJS templates และ partials
test/                       # Function, validation, API, SSE และหน้าเว็บ
scripts/                    # เครื่องมือตอนพัฒนา เช่น ตัวจำลอง ESP32
docs/                       # คู่มือ deploy และการอัปขึ้น GitHub
deploy/                     # config สำหรับ PM2 (Docker/Railway อยู่ที่ root เพราะเครื่องมืออ่านจากตรงนั้น)
data/, logs/                # ฐานข้อมูลและ log ตอนรัน (ไม่อยู่ใน Git)
```

ไฟล์ที่ root มีเฉพาะสิ่งที่เครื่องมือต้องหาเจอที่ root:
`package.json`, `Dockerfile`, `docker-compose.yml`, `railway.json`, `.env.example`
และ dotfiles ของ Git/Docker/GitHub

ในแต่ละโมดูล ไฟล์มีหน้าที่ดังนี้ โดยเพิ่มเฉพาะไฟล์ที่โมดูลนั้นต้องใช้:

| ไฟล์ | หน้าที่ |
| --- | --- |
| `index.js` | ช่องทางเรียกใช้โมดูลจากภายนอก |
| `routes.js` | ผูก URL, rate limit และ middleware กับ controller |
| `controller.js` | รับ HTTP request ตรวจ payload และส่ง response |
| `validation.js` | กฎตรวจข้อมูลขาเข้า |
| `service.js` | พฤติกรรมของโมดูลและการส่ง event |
| `repository.js` | อ่าน/เขียนตารางที่โมดูลรับผิดชอบ |
| `schema.js` | สร้างตารางและ index ของโมดูลเมื่อเริ่มใช้งาน |

`sensors` ดูแลตาราง `readings` และเกณฑ์จำแนกค่าใน `thresholds.js`
ส่วน `system` ดูแล `control_decisions`, `actuator_events`, `plug_status`
และค่าที่ใช้แสดงคำอธิบายการควบคุมใน `controlLogic.js`
ชื่อและรูปแบบตารางเดิมยังใช้ได้ จึงเปิดฐานข้อมูลเดิมต่อได้โดยไม่ต้องย้ายข้อมูล

## ขอบเขตระหว่างโมดูล

- เรียกข้ามโมดูลผ่าน `index.js` เช่น `require('../sensors')`
  ให้ repository, controller และรายละเอียดภายในอยู่ในโมดูลเจ้าของ
- `dashboard` อ่านข้อมูลจาก public interface ของ `sensors` และ `system`
- `sensors` และ `system` ใช้ `shared` และดูแลข้อมูลของตัวเอง
- `shared` ไม่เรียกกลับเข้าโมดูล ส่วน `app.js`, `server.js`, `scheduler.js`
  เป็นตัวประกอบระบบและจัดการ lifecycle
- เมื่อเพิ่มงานใหม่ ให้เริ่มจากโมดูลเจ้าของหน้าที่นั้น
  ย้ายเข้า `shared` เมื่อเป็นโครงสร้างพื้นฐานที่ใช้ร่วมกันจริง

การตัดสินใจเปิด/ปิดอุปกรณ์เกิดบน **ESP32** เว็บรับและแสดงรายงาน
`system/controlLogic.js` ใช้อธิบายค่าจาก firmware บนหน้าเว็บ
เมื่อ firmware เปลี่ยนเกณฑ์ ต้องตรวจไฟล์นี้ให้ตรงกันด้วย

## การไหลของข้อมูล

```text
ESP32 → sensors routes → validation → service → repository → SQLite
ESP32 → system routes  → validation → service → repository → SQLite
                                      ↓
                                shared SSE → browser

browser → dashboard → sensors / system public interfaces → EJS
```

| URL | หน้าที่ |
| --- | --- |
| `/` | สภาพโรงเรือนล่าสุดและกราฟย้อนหลัง |
| `/learn` | ความรู้เรื่องเห็ดนางฟ้าและค่าอากาศที่เหมาะสม |
| `/faq` | ถาม-ตอบสำหรับคนดูแลโรงเรือน ไม่ใช้ศัพท์ช่าง |
| `/monitoring` | สถานะอุปกรณ์และวิธีแก้ปัญหาสำหรับช่าง |
| `POST /api/sensors/readings` | รับค่าจาก ESP32 |
| `GET /api/sensors/latest`, `/api/sensors/history` | ค่าล่าสุดและประวัติ |
| `GET /api/sensors/events` | SSE: `reading`, `control`, `actuator`, `plug` |
| `GET/POST /api/system/decisions` | อ่าน/รับผลการตัดสินใจ |
| `GET /api/system/actuators` | ผลการสั่งอุปกรณ์ล่าสุด |
| `GET/POST /api/system/plugs` | อ่าน/รับสถานะปลั๊ก |
| `GET /healthz` | Health check |

คำขอ `POST` สำหรับอุปกรณ์ต้องส่ง header `X-API-Key`
ลิงก์เดิม `/dashboard`, `/about` ไปที่ `/` และ `/logic`, `/how-it-works` ไปที่ `/learn` แบบถาวร

### การเปลี่ยนหน้า

- ใช้ View Transitions ของเบราว์เซอร์ ไม่มี library เพิ่ม เบราว์เซอร์ที่ไม่รองรับจะเปลี่ยนหน้าแบบปกติ
- ตัวเปิดใช้อยู่ใน `views/partials/head.ejs` ห้ามย้ายไป `style.css` ส่วนรูปแบบการเคลื่อนไหวอยู่ใน `style.css` หัวข้อ 14b
- `public/js/page-nav.js` แสดงว่ากดติดแล้ว และขึ้นแถบความคืบหน้าเมื่อรอเกิน 150ms

### หน้าถาม-ตอบ

- เนื้อหาอยู่ที่ `src/modules/dashboard/faq.js` ตัวเลขเกณฑ์ดึงจาก `thresholds.js` และ `controlLogic.js`
  ห้ามพิมพ์ตัวเลขซ้ำ และไม่ใช้ศัพท์ช่าง (มีเทสตรวจ)
- เมื่อหน้าภาพรวมพบปัญหา จะมีลิงก์ไปคำตอบข้อที่ตรงกัน จับคู่ด้วย `HELP_TOPIC` ใน `public/js/labels.js`
  ถ้าเปลี่ยน id ของข้อใดต้องแก้ทั้งสองที่
- ตั้ง `CARETAKER_PHONE` เพื่อแสดงปุ่มโทรหาผู้ดูแลระบบ เบอร์นี้เห็นได้ทั่วไปบนเว็บ เว้นว่างไว้คือไม่แสดง

## เริ่มพัฒนา

ใช้ Node.js ตาม `engines` ใน `package.json` (ตั้งแต่ 22.13.0):

```bash
git clone https://github.com/thanwakitsakornsvtr-ctrl/mushroom.git mushroom-web
cd mushroom-web
npm ci
cp .env.example .env
```

แก้ `.env` ก่อนเริ่มแอป: ตั้ง `DEVICE_API_KEY` เป็นคีย์ที่ตรงกับ ESP32
หรือคีย์สำหรับทดลองของคุณเอง เช่น สร้างด้วย `openssl rand -hex 32`
ค่า `NODE_ENV=production` ใน template จะปฏิเสธคีย์ placeholder
สำหรับการพัฒนาในเครื่องให้ตั้ง `NODE_ENV=development`, `TRUST_PROXY=false`
และ `SITE_URL=http://localhost:8083`
เปลี่ยนข้อมูล `FARM_*` ตัวอย่างเป็นข้อมูลจริง หรือเว้นว่างเพื่อซ่อนช่องทางติดต่อ

```bash
npm run dev
```

ป้อนข้อมูลจำลองแทน ESP32 จริงได้ใน terminal อีกหน้าต่าง
(`--mode=good`, `misting`, `hot`, `cold` หรือไม่ใส่เพื่อวนทุกสถานการณ์):

```bash
npm run simulate
```

เปิด `http://localhost:8083/` และตรวจสถานะที่ `http://localhost:8083/healthz`
หาก clone ไว้แล้ว ให้เริ่มจาก `npm ci` ภายใน root ของ repo เว็บ

`npm start` เปิดแอปผ่าน `src/server.js` เช่นเดียวกับ Docker และ PM2 (`pm2 start deploy/ecosystem.config.js`)
อ่านวิธี deploy ได้ที่ [docs/deploy-vps.md](docs/deploy-vps.md) และ [docs/deploy-railway.md](docs/deploy-railway.md)

## ทดสอบ

```bash
npm test
```

เทสตรวจฟังก์ชันกับ SQLite จริง รวมถึงขอบเขต validation, อายุข้อมูล,
สถิติ/กราฟ, การรักษาเวลาเปลี่ยนสถานะปลั๊ก, ผลการสั่งอุปกรณ์,
API key, HTTP response, SSE, หน้าเว็บ, rate limit และการเริ่ม/หยุด server
เทสการทำงานใช้ฐานข้อมูลและ log ใน temporary directory แยกต่อ test process
และปิด HTTP/SSE, SQLite, logger ก่อนลบ directory เมื่อจบ
จึงไม่เพิ่ม log หรือแก้ฐานข้อมูลใน `data/` ของโปรเจกต์

## GitHub และ CI

Repo นี้มีไฟล์ของ `mushroom-web` อยู่ที่ root โดยตรง
เช่น `package.json`, `src/`, `views/` และ `public/`
firmware ESP32 อยู่ที่ `mushroom-esp32/esp32/` ก่อนอัปโหลดลงบอร์ดให้คัดลอก `secrets.example.h` เป็น `secrets.h` แล้วใส่ค่าจริง
(`secrets.h` ถูกกันไว้ใน `.gitignore` เพราะมีรหัสผ่าน ห้าม commit)

[GitHub Actions](.github/workflows/ci.yml) รันเมื่อ push, เปิด/อัปเดต pull request
หรือสั่งรันเอง โดยติดตั้งจาก `package-lock.json` ด้วย `npm ci`
และรันเทสบน Node.js 22 กับ 24 เมื่อเทสผ่านทั้งสองรุ่นจึงตรวจ Docker build
ใช้สิทธิ์ `contents: read` และไม่ต้องตั้ง repository secrets สำหรับเทส

ดูขั้นตอนตรวจงานและอัปขึ้น remote ด้วยตัวเองที่ [docs/github-upload.md](docs/github-upload.md)

## ไฟล์ runtime และการเก็บกวาด

- เก็บ `test/`, `.env.example` และ `package-lock.json` ใน Git
- `.gitignore` กัน dependencies, env จริง, runtime data, backups, test output
  และไฟล์ชั่วคราว โดยเว้น `data/.gitkeep` กับ `logs/.gitkeep`
- `.dockerignore` กันเทสและไฟล์ local ออกจาก build context;
  Dockerfile คัดลอก `src/`, `views/`, `public/` และติดตั้ง dependencies
- `DB_PATH` กำหนดฐานข้อมูล และ `LOG_DIR` กำหนดที่เก็บ log (ค่าเริ่มต้น `./logs`)
- Logger ตั้งระยะเก็บ 14 วัน ส่วนประวัติในฐานข้อมูลใช้ `DATA_RETENTION_DAYS`
  ซึ่งเริ่มต้นที่ 30 วัน และ scheduler เรียกเก็บกวาดเมื่อเริ่ม server และทุกวัน
- ก่อนลบ log เก่า ให้ตรวจวันที่และว่าไม่มี process เปิดไฟล์อยู่
  รักษาไฟล์ `*-audit.json` ที่ระบบหมุน log ใช้ติดตามไฟล์
