// ตัวอย่าง: คัดลอกไฟล์นี้เป็น secrets.h แล้วใส่ค่าจริง (secrets.h ไม่ขึ้น GitHub)
#pragma once

// Wi-Fi 2.4 GHz ของโรงเรือน (ปลั๊ก Tapo ต้องอยู่วงเดียวกัน)
const char* WIFI_SSID = "your-wifi-name";
const char* WIFI_PASSWORD = "your-wifi-password";
// ต้องตรงกับ DEVICE_API_KEY ของ server
const char* DEVICE_API_KEY = "same-as-server-DEVICE_API_KEY";
// บัญชี Tapo ที่ผูกกับปลั๊ก
const char* TAPO_USERNAME = "you@example.com";
const char* TAPO_PASSWORD = "your-tapo-password";
// MAC ของปลั๊ก เว้นว่างได้ ระบบจะค้นหาเอง
const char* TAPO_MISTER_MAC = "";
// IP เริ่มต้นของปลั๊ก
const char* TAPO_MISTER_IP = "192.168.1.100";
