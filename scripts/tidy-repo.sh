#!/usr/bin/env bash
# จัดระเบียบไฟล์ระดับบนสุดของ repo — รันครั้งเดียวจาก root ของ mushroom-web แล้วลบสคริปต์นี้ทิ้งได้
set -euo pipefail
cd "$(dirname "$0")/.."
test -f package.json && test -d .git || { echo "รันจาก root ของ mushroom-web เท่านั้น"; exit 1; }

# 1) เอกสาร deploy/GitHub ไปไว้ใน docs/ (git mv เก็บประวัติไฟล์ไว้)
mkdir -p docs
git mv VPS_DEPLOY.md     docs/deploy-vps.md
git mv RAILWAY_DEPLOY.md docs/deploy-railway.md
git mv GITHUB_UPLOAD.md  docs/github-upload.md
sed -i 's#\[VPS_DEPLOY.md\](VPS_DEPLOY.md)#[deploy-vps.md](deploy-vps.md)#g; s#\[RAILWAY_DEPLOY.md\](RAILWAY_DEPLOY.md)#[deploy-railway.md](deploy-railway.md)#g' docs/github-upload.md

# 2) config PM2 ไปไว้ใน deploy/ — ชี้ cwd กลับมาที่ root ให้ path เดิมยังใช้ได้
mkdir -p deploy
git mv ecosystem.config.js deploy/ecosystem.config.js
cat > deploy/ecosystem.config.js <<'JS'
// PM2: pm2 start deploy/ecosystem.config.js
const path = require('node:path');

const root = path.join(__dirname, '..');

module.exports = {
  apps: [
    {
      name: 'mushroom-dashboard',
      cwd: root,
      script: 'src/server.js',
      instances: 1,
      exec_mode: 'fork',
      env: {
        NODE_ENV: 'production',
      },
      max_memory_restart: '300M',
      out_file: path.join(root, 'logs', 'pm2-out.log'),
      error_file: path.join(root, 'logs', 'pm2-error.log'),
      time: true,
    },
  ],
};
JS

# 3) รูปต้นฉบับซ้ำ — ย้ายไปเก็บใน backups/ (อยู่ใน .gitignore) แทนการลบ
if [ -f public/img/greenhouse-backdrop.orig.jpg ]; then
  mkdir -p backups
  mv public/img/greenhouse-backdrop.orig.jpg backups/
fi

# 4) ไฟล์ที่เว็บต้องใช้แต่ยังไม่เคยอยู่ใน Git + ตัวจำลอง ESP32 (npm run simulate อ้างถึง)
git add views/partials/status-summary.ejs views/partials/greenhouse-2d.ejs \
        views/partials/actuator-card.ejs views/partials/health-matrix.ejs \
        public/img/greenhouse-backdrop.jpg scripts/simulate-esp32.js \
        README.md .gitignore .dockerignore

npm test
echo
git status --short
echo
echo "ตรวจรายการข้างบน แล้ว commit ด้วย:  git add -A && git commit -m 'Tidy repo layout'"
echo "ถ้า mushroom-esp32/ โผล่ในรายการ อย่า commit"
