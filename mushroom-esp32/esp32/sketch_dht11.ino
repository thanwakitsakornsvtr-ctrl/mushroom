// Firmware โรงเห็ด — อ่านค่าจาก 2 เซนเซอร์:
//   - SHT40 (0x44/0x45): วัดอุณหภูมิ (°C) / ความชื้น (%) — ใช้ตัดสินใจเปิด-ปิดปลั๊กเครื่องพ่นน้ำ
//   - SCD40 (0x62)     : วัด CO2 (ppm) / อุณหภูมิ (°C) / ความชื้น (%) — ใช้แจ้งเตือน CO2 และเทียบค่า
//
// ระบบนี้ตัดสินใจ + คุมปลั๊ก Tapo P100 (เครื่องพ่นไอน้ำ) จริงในตัว ESP32 เอง
// (ไม่มี MQTT broker คุยกับ server-ssr ผ่าน HTTP POST ตรงๆ แค่ 2 layer: ESP32 <-> server-ssr)
//
// ── Library ที่ต้องติดตั้งเพิ่ม (Library Manager) ──
//   1. ArduinoJson (by Benoit Blanchon)
//   2. Adafruit SSD1306 (by Adafruit)
//   3. Adafruit GFX Library (by Adafruit)
//   ไม่ต้องลง library ของ SCD40 / SHT40 — ไดรเวอร์ I2C อยู่ใน sensors.h (โฟลเดอร์เดียวกับไฟล์นี้)
//   ไดรเวอร์และเลย์เอาต์จอ OLED อยู่ใน display.h (โฟลเดอร์เดียวกับไฟล์นี้)
//
// ── ไฟล์ Tapo KLAP client & Auto-Discovery: P100.h + tapo_discovery.h (อยู่โฟลเดอร์เดียวกับไฟล์นี้) ──
//   ใช้ mbedtls / WiFiUDP / Preferences / lwIP ที่มากับ ESP32 core อยู่แล้ว ไม่ต้องลง library เพิ่ม
//   ค้นหา IP ปลั๊กอัตโนมัติจาก MAC Address เมื่อไฟดับ/Wi-Fi ดับ/IP เปลี่ยน แล้วจำลง NVS (Flash)
//
// ── Wiring (I2C บัสเดียวกัน: SDA GPIO 21, SCL GPIO 22) ──
//   SCD40 (0x62)       : VCC -> 3.3V, GND -> GND, SDA -> GPIO 21, SCL -> GPIO 22
//   SHT40 (0x44 / 0x45): VCC -> 3.3V, GND -> GND, SDA -> GPIO 21, SCL -> GPIO 22
//   OLED  (0x3C)       : VCC -> 3.3V, GND -> GND, SDA -> GPIO 21, SCL -> GPIO 22
//   (ต่อพ่วงขนานกันได้เลยเนื่องจาก I2C Address ไม่ชนกัน)
//   โมดูลส่วนใหญ่มี pull-up บนบอร์ดแล้ว ถ้าต่อ 3 โมดูลขนานกันควรเช็กค่า pull-up รวมไม่ให้ต่ำเกิน ~1.5kΩ
//   สาย I2C ควรสั้น (< ~50 ซม.) ถ้าต้องลากไกลให้ลด I2C_CLOCK_HZ หรือใช้ตัวขยายสัญญาณ

#include <string.h>
#include <esp_task_wdt.h>
#include <WiFi.h>
#include <HTTPClient.h>
#include <WiFiClientSecure.h>
#include <ArduinoJson.h>
#include <Wire.h>
#include "P100.h"
#include "tapo_discovery.h"
#include "types.h"
#include "sensors.h"
#include "display.h"

// ---------- ตั้งค่าที่ต้องแก้ก่อนอัปโหลด ----------
// รหัส Wi-Fi / Tapo / API key และที่อยู่ปลั๊ก อยู่ใน secrets.h (คัดลอกจาก secrets.example.h)
#include "secrets.h"

// server-ssr บน Railway (HTTPS) — ไม่ต้องมี / ปิดท้าย
// ถ้าจะกลับไปใช้ server ในวง LAN ใส่ "http://192.168.1.50:4100" ได้เลย (http:// ไม่ใช้ใบรับรอง)
const char* SERVER_URL = "https://mushroom.kitsakorn.com";
const char* DEVICE_ID = "esp32-scd40-01";

// TP-Link Tapo account (local KLAP protocol — ไม่ผ่าน cloud) — ต้องเปิด
// "Third-Party Compatibility" ในแอป Tapo ก่อน (Me > Third-Party Services)
// MAC Address ของปลั๊ก Tapo P100 (ดูในแอป Tapo > Device Settings > Device Info)
// ใส่ไว้เพื่อให้ ESP32 ค้นหา IP ใหม่เจออัตโนมัติหลังไฟดับ/Wi-Fi ดับ (รองรับทั้ง AA:BB:... และ AA-BB-...)
// ถ้าเว้นว่าง "" ระบบจะจำ MAC อัตโนมัติเมื่อต่อครั้งแรก หรือสแกนหาปลั๊ก P100 ที่ล็อกอินด้วยบัญชีนี้ได้
// IP เริ่มต้น (ใช้เป็นค่าตั้งต้นครั้งแรก — เมื่อ IP เปลี่ยน ESP32 จะค้นหาใหม่และจำลง Flash เอง)
// ---------------------------------------------------

// ── HTTPS ไป server ──
// ตรวจใบรับรองของ server ด้วย root CA ของ Let's Encrypt (Railway ใช้ Let's Encrypt) — กันคนดักกลางทาง
// ปลอมเป็น server; ฝัง ISRG Root X1 + X2 ไว้ทั้งคู่ (หมดอายุ 2035 / 2040)
// ถ้าวันหนึ่ง POST ล้มเหลวด้วย TLS error (code -1) ทั้งที่ WiFi ปกติ แปลว่า Railway อาจเปลี่ยนผู้ออกใบรับรอง —
// ตั้ง SERVER_TLS_VERIFY = false ชั่วคราว (เข้ารหัสอยู่แต่ไม่ตรวจว่าเป็น server จริง) แล้วอัปเดต root CA
const bool SERVER_TLS_VERIFY = true;
const char* SERVER_ROOT_CA =
  "-----BEGIN CERTIFICATE-----\n"
  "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\n"
  "-----END CERTIFICATE-----\n"
  "-----BEGIN CERTIFICATE-----\n"
  "MIICGzCCAaGgAwIBAgIQQdKd0XLq7qeAwSxs6S+HUjAKBggqhkjOPQQDAzBPMQsw\n"
  "CQYDVQQGEwJVUzEpMCcGA1UEChMgSW50ZXJuZXQgU2VjdXJpdHkgUmVzZWFyY2gg\n"
  "R3JvdXAxFTATBgNVBAMTDElTUkcgUm9vdCBYMjAeFw0yMDA5MDQwMDAwMDBaFw00\n"
  "MDA5MTcxNjAwMDBaME8xCzAJBgNVBAYTAlVTMSkwJwYDVQQKEyBJbnRlcm5ldCBT\n"
  "ZWN1cml0eSBSZXNlYXJjaCBHcm91cDEVMBMGA1UEAxMMSVNSRyBSb290IFgyMHYw\n"
  "EAYHKoZIzj0CAQYFK4EEACIDYgAEzZvVn4CDCuwJSvMWSj5cz3es3mcFDR0HttwW\n"
  "+1qLFNvicWDEukWVEYmO6gbf9yoWHKS5xcUy4APgHoIYOIvXRdgKam7mAHf7AlF9\n"
  "ItgKbppbd9/w+kHsOdx1ymgHDB/qo0IwQDAOBgNVHQ8BAf8EBAMCAQYwDwYDVR0T\n"
  "AQH/BAUwAwEB/zAdBgNVHQ4EFgQUfEKWrt5LSDv6kviejM9ti6lyN5UwCgYIKoZI\n"
  "zj0EAwMDaAAwZQIwe3lORlCEwkSHRhtFcP9Ymd70/aTSVaYgLXTWNLxBo1BfASdW\n"
  "tL4ndQavEi51mI38AjEAi/V3bNTIZargCyzuFJ0nN6T5U6VR5CmD1/iQMVtCnwr1\n"
  "/q4AaOeMSQ+2b1tbFfLn\n"
  "-----END CERTIFICATE-----\n";

// ── I2C / เซนเซอร์ ──
#define I2C_SDA 21
#define I2C_SCL 22
const uint32_t I2C_CLOCK_HZ = 100000;
// ชดเชยความร้อนจากตัว SCD40 เอง (ค่า default ของโรงงาน = 4°C) — มีผลกับอุณหภูมิและความชื้น ไม่มีผลกับ CO2
// อุณหภูมิ/ความชื้นทั้งหมดมาจาก SCD40 แล้ว ค่านี้จึงสำคัญ: วางเทอร์โมมิเตอร์อ้างอิงข้าง SCD40 ทิ้งไว้ ~1 ชม.
// แล้วปรับ offset ใหม่ = offset เดิม + (ค่า SCD40 − ค่าอ้างอิง)  เช่น SCD40 อ่าน 31.0 แต่จริง 29.5 → 4.0 + 1.5 = 5.5
// (ตำแหน่งติดตั้ง/กล่องที่ใส่ทำให้ค่าเปลี่ยน ควรปรับหลังติดตั้งในโรงเรือนจริง)
const float SCD40_TEMP_OFFSET_C = 4.0f;
// หมายเหตุ: SCD40 เปิด Automatic Self-Calibration (ASC) ไว้เป็นค่าเริ่มต้น ซึ่งถือว่าค่าต่ำสุดในรอบ ~7 วัน
// คืออากาศนอก (~400 ppm) — โรงเรือนที่พัดลมระบายอากาศเปิดเป็นระยะใช้ได้ แต่ถ้าโรงปิดทึบ CO2 ไม่เคยลงถึง
// ~400 ppm เลย ค่าที่อ่านได้จะค่อยๆ เพี้ยนต่ำลง ให้เอาเซนเซอร์ออกไปตากอากาศนอกโรงเป็นระยะ

// ── Thresholds (ย้ายมาจาก control-engine/.env เดิม, ค่า default เดิมทุกจุด) ──
const float CO2_NORMAL_MAX = 1000;
const float CO2_DANGER_MAX = 1500;
const float TEMP_NORMAL_MIN = 22;
const float TEMP_NORMAL_MAX = 30;
const float HUMIDITY_NORMAL_MIN = 80;
const float HUMIDITY_NORMAL_MAX = 95;
const float HUMIDITY_OFF_THRESHOLD = 88;

// ── Timing (ms) — ย้ายมาจาก control-engine/.env เดิม ──
const int SMOOTHING_WINDOW_SIZE = 5;
const unsigned long MISTER_MIN_ON_MS = 60000;
const unsigned long MISTER_MIN_OFF_MS = 180000;
const unsigned long SENSOR_STALE_MS = 180000;
const unsigned long DECISION_HEARTBEAT_MS = 60000; // POST เข้า server อย่างน้อยทุกเท่านี้ แม้ไม่มีอะไรเปลี่ยน

const unsigned long WIFI_RETRY_INTERVAL_MS = 20000;
const unsigned long WIFI_CONNECT_TIMEOUT_MS = 15000; // รอ WiFi ตอนบูตก่อนเริ่ม login ปลั๊ก
const unsigned long SENSOR_POLL_MS = 1000;      // เช็กรอบอ่านเซนเซอร์ทุก 1 วิ (SCD40 วัดเองทุก 5 วิ)
const unsigned long SHT40_STANDALONE_MS = 5000; // ถ้า SCD40 ขาดหาย ให้อ่าน SHT40 มาตัดสินใจคุมปลั๊กทุก 5 วิแทน
const unsigned long SCD40_RECOVER_MS = 30000;   // SCD40 ไม่มีค่าใหม่นานเท่านี้ — สั่ง stop/start periodic ใหม่
const unsigned long SHT40_RECOVER_MS = 30000;   // SHT40 อ่านไม่สำเร็จ/ยังไม่พบ — ลอง begin() ใหม่ทุกเท่านี้
const uint32_t WDT_TIMEOUT_SEC = 60;            // Hardware watchdog: ถ้าโค้ดค้างเกิน 60 วิ จะรีบูตบอร์ดอัตโนมัติ
const unsigned long WIFI_REBOOT_AFTER_MS = 300000UL; // WiFi ขาดติดต่อกันนานเกิน 5 นาที (เช่น เราเตอร์เพิ่งฟื้น) — รีบูตตัวเองอัตโนมัติ
const unsigned long PLUG_POLL_MS = 30000;  // อ่านสถานะจริงของปลั๊กแล้วรายงานเข้า server ทุกเท่านี้
const unsigned long PLUG_RETRY_MS = 15000; // สั่งปลั๊กไม่สำเร็จ — รอเท่านี้ก่อนสั่งซ้ำ (สั่งพลาดแต่ละครั้ง block ~3-5 วิ)
const unsigned long PLUG_DISCOVER_COOLDOWN_MS = 30000; // เว้นระยะก่อนสแกนหา IP ปลั๊กใหม่ (กันสแกนรัวตอนปลั๊กถูกถอด)
unsigned long lastWifiAttempt = 0;
unsigned long lastWifiConnectedAt = 0;
uint32_t lastWifiSubnet = 0;
unsigned long lastPollAt = 0;
unsigned long lastReadOkAt = 0;  // เวลาล่าสุดที่ได้ค่าจาก SHT40 สำหรับควบคุม (stale -> ปิดปลั๊กนิรภัย)
unsigned long lastScdOkAt = 0;   // ได้ค่าใหม่จาก SCD40 ครั้งล่าสุด (หรือเวลาที่ begin ล่าสุด)
unsigned long lastShtOkAt = 0;   // ได้ค่าใหม่จาก SHT40 ครั้งล่าสุด (หรือเวลาที่ begin ล่าสุด)
unsigned long lastControlCycleAt = 0;
unsigned long lastDecisionPostAt = 0;
bool sensorStaleTriggered = false;
bool everPostedDecision = false;
unsigned long lastPlugPollAt = 0;
bool plugsEverPolled = false;
unsigned long lastTapoDiscoverAt = 0;
bool tapoDiscoverEverTried = false;

SCD40 scd40;
SHT40 sht40;
DisplayManager displayMgr;
P100 tapoMister(TAPO_MISTER_IP, TAPO_USERNAME, TAPO_PASSWORD);
TapoDiscovery tapoDiscovery;

// ค้นหา IP ใหม่ของปลั๊ก Tapo P100 บนวง LAN ปัจจุบัน (UDP 20002 -> Fallback ARP Scan)
// แล้วอัปเดต IP + login + บันทึกลง NVS ให้พร้อมใช้งานทันที
bool rediscoverTapoPlug(P100& plug, bool force) {
  if (WiFi.status() != WL_CONNECTED) return false;
  unsigned long now = millis();
  if (!force && tapoDiscoverEverTried && now - lastTapoDiscoverAt < PLUG_DISCOVER_COOLDOWN_MS) {
    return false;
  }
  lastTapoDiscoverAt = now;
  tapoDiscoverEverTried = true;
  esp_task_wdt_reset();

  String prevIp = plug.getAddress();
  Serial.printf("Tapo: rediscovering plug (target MAC=%s, prev IP=%s)...\n",
                tapoDiscovery.targetMacString().c_str(), prevIp.c_str());

  String foundIp;
  std::vector<String> candidates;
  bool matchedByMac = tapoDiscovery.discoverViaUdp20002(foundIp, candidates);

  if (!matchedByMac && tapoDiscovery.hasTargetMac()) {
    matchedByMac = tapoDiscovery.discoverViaArpScan(foundIp);
  }

  if (matchedByMac && foundIp.length() > 0) {
    plug.setAddress(foundIp);
    if (plug.login()) {
      bool on = false;
      String mac;
      if (plug.getStatusAndMac(on, mac)) tapoDiscovery.recordSuccess(foundIp, mac);
      else tapoDiscovery.recordSuccess(foundIp, "");
      Serial.printf("Tapo: reconnected on new IP %s\n", foundIp.c_str());
      return true;
    }
    Serial.printf("Tapo: found MAC at %s but KLAP login failed (check credentials / Third-Party Compatibility)\n",
                  foundIp.c_str());
    return false;
  }

  // โหมด Auto-Learn (ยังไม่ได้กำหนด MAC): ลองล็อกอินปลั๊ก P100 ที่ตอบ UDP 20002 ด้วยบัญชีของเราเพื่อยืนยันตัวตน
  if (!tapoDiscovery.hasTargetMac() && !candidates.empty()) {
    for (const auto& candIp : candidates) {
      esp_task_wdt_reset();
      plug.setAddress(candIp);
      if (!plug.login()) continue;
      bool on = false;
      String mac;
      if (plug.getStatusAndMac(on, mac)) {
        tapoDiscovery.recordSuccess(candIp, mac);
        Serial.printf("Tapo: auto-discovered and bound plug at %s (MAC=%s)\n",
                      candIp.c_str(), mac.c_str());
        return true;
      }
    }
    plug.setAddress(prevIp);
  }

  Serial.println("Tapo: plug not found on current LAN (will retry after cooldown)");
  return false;
}

// P100::turnOn()/turnOff() log in lazily on first use but don't auto-retry a dropped
// session — wrap with relogin + auto-discovery fallback so IP changes recover automatically.
bool tapoCommand(P100& plug, bool turnOn) {
  // ห้ามเปิด TCP ตอน WiFi ยังไม่ต่อ — ถ้า network stack ยังไม่ถูก init จะ crash
  // (assert failed: xQueueSemaphoreTake) แล้วรีบูตวน
  if (WiFi.status() != WL_CONNECTED) return false;

  if (!tapoDiscovery.isOnCurrentSubnet(plug.getAddress())) {
    if (!rediscoverTapoPlug(plug, false)) return false;
    return turnOn ? plug.turnOn() : plug.turnOff();
  }

  if (turnOn ? plug.turnOn() : plug.turnOff()) return true;
  if (plug.login() && (turnOn ? plug.turnOn() : plug.turnOff())) return true;
  if (!rediscoverTapoPlug(plug, false)) return false;
  return turnOn ? plug.turnOn() : plug.turnOff();
}

// อ่านสถานะจริงจากปลั๊ก (relogin + auto-discovery ถ้า session หลุดหรือ IP เปลี่ยน) — false = ติดต่อปลั๊กไม่ได้
bool readPlug(P100& plug, bool& on) {
  if (WiFi.status() != WL_CONNECTED) return false;

  if (!tapoDiscovery.isOnCurrentSubnet(plug.getAddress())) {
    if (!rediscoverTapoPlug(plug, false)) return false;
  }

  String mac;
  if (plug.getStatusAndMac(on, mac)) {
    tapoDiscovery.recordSuccess(plug.getAddress(), mac);
    return true;
  }
  if (plug.login() && plug.getStatusAndMac(on, mac)) {
    tapoDiscovery.recordSuccess(plug.getAddress(), mac);
    return true;
  }
  if (!rediscoverTapoPlug(plug, false)) return false;
  if (plug.getStatusAndMac(on, mac)) {
    tapoDiscovery.recordSuccess(plug.getAddress(), mac);
    return true;
  }
  return false;
}

// ── Smoothing window (moving average ของ N reading ล่าสุด) ──
Reading window[32]; // เผื่อไว้เกิน SMOOTHING_WINDOW_SIZE พอสมควร
int windowCount = 0;

void pushReading(float co2, float temperature, float humidity) {
  if (windowCount < SMOOTHING_WINDOW_SIZE) {
    window[windowCount++] = { co2, temperature, humidity };
  } else {
    for (int i = 1; i < SMOOTHING_WINDOW_SIZE; i++) window[i - 1] = window[i];
    window[SMOOTHING_WINDOW_SIZE - 1] = { co2, temperature, humidity };
  }
}

Reading smooth() {
  Reading sum = { 0, 0, 0 };
  for (int i = 0; i < windowCount; i++) {
    sum.co2 += window[i].co2;
    sum.temperature += window[i].temperature;
    sum.humidity += window[i].humidity;
  }
  return { sum.co2 / windowCount, sum.temperature / windowCount, sum.humidity / windowCount };
}

// ── Classification: "normal" | "high" | "low" | "danger" ──
Classification classify(const Reading& s) {
  Classification c;
  c.co2 = s.co2 >= CO2_DANGER_MAX ? "danger" : s.co2 > CO2_NORMAL_MAX ? "high" : "normal";
  c.temperature = s.temperature > TEMP_NORMAL_MAX ? "high" : s.temperature < TEMP_NORMAL_MIN ? "low" : "normal";
  c.humidity = s.humidity < HUMIDITY_NORMAL_MIN ? "low" : s.humidity > HUMIDITY_NORMAL_MAX ? "high" : "normal";
  return c;
}

// ── Decision matrix (คุมเฉพาะเครื่องพ่นไอน้ำจากความชื้น; CO2 และอุณหภูมิอ่านแสดงผลอย่างเดียว) ──
void addReason(Decision& d, const char* r) {
  if (d.reasonCount < 4) d.reasons[d.reasonCount++] = r;
}

Decision decide(const Classification& c) {
  Decision d;
  d.mister = "off";
  d.situation = "IDLE";

  if (strcmp(c.humidity, "low") == 0) {
    d.mister = "on";
    d.situation = "MISTING";
    addReason(d, "humidity_low");
  } else if (strcmp(c.humidity, "high") == 0) {
    d.mister = "off";
    addReason(d, "humidity_high_skip_mist");
  }

  return d;
}

// ── Stateful actuator engine ──
Actuator misterActuator;

// ── จอ OLED: แคชค่าล่าสุดสำหรับรีเฟรชหน้าจอ ──
float currentCo2 = 0;
float currentTemperature = -999.0f;
float currentHumidity = -1.0f;
bool currentHasSht40 = false;
float currentShtTemperature = -999.0f;
float currentShtHumidity = -1.0f;
String currentSituation = "IDLE";

void refreshDisplay(const char* situation = nullptr) {
  if (situation) currentSituation = situation;
  displayMgr.updateDashboard(currentCo2, currentTemperature, currentHumidity,
                             misterActuator.state,
                             WiFi.status() == WL_CONNECTED, currentSituation.c_str(),
                             currentHasSht40, currentShtTemperature, currentShtHumidity);
}

String applyDwell(Actuator& a, const String& target, unsigned long now, unsigned long minOnMs, unsigned long minOffMs) {
  if (target == a.state) return target;
  unsigned long elapsed = now - a.lastChangedAt;
  unsigned long minRequired = (a.state == "on") ? minOnMs : minOffMs;
  if (elapsed < minRequired) return a.state; // ยังไม่ครบเวลาขั้นต่ำ — คงสถานะเดิมไว้ก่อน
  return target;
}

String resolveMister(const Reading& s, const Decision& raw, unsigned long now) {
  String target;
  if (raw.mister == "on") {
    target = "on";
  } else if (misterActuator.state == "on") {
    bool stillDry = s.humidity < HUMIDITY_OFF_THRESHOLD;
    target = stillDry ? "on" : "off";
  } else {
    target = "off";
  }

  return applyDwell(misterActuator, target, now, MISTER_MIN_ON_MS, MISTER_MIN_OFF_MS);
}

// ซิงก์ state ในหน่วยความจำกับสถานะจริงของปลั๊ก ถ้าไม่ตรงกัน (มีคนสั่งผ่านแอป Tapo เอง, ESP32
// รีบูตตอนปลั๊กเปิดอยู่, สั่งพลาดแบบไม่รู้ตัว) ให้เชื่อสถานะจริง แล้วนับ dwell ใหม่จากตอนนี้ —
// ระบบจะกลับมาคุมตามเซนเซอร์เองเมื่อครบเวลาขั้นต่ำ
void syncPlug(P100& plug, Actuator& a, const char* name, unsigned long now) {
  bool on = false;
  if (!readPlug(plug, on)) {
    a.reachable = false;
    a.lastError = "unreachable";
    Serial.printf("%s: read status FAILED (unreachable)\n", name);
    return;
  }
  String actual = on ? "on" : "off";
  if (a.known && actual != a.state) {
    Serial.printf("%s: actual state %s differs from expected %s — adopting actual\n",
                  name, actual.c_str(), a.state.c_str());
    a.lastChangedAt = now;
  }
  a.state = actual;
  a.known = true;
  a.reachable = true;
  a.lastError = "";
  Serial.printf("%s: actual state %s\n", name, actual.c_str());
}

// สั่งปลั๊กให้เป็น target — ถ้าสั่งไม่สำเร็จจะไม่เปลี่ยน a.state (loop รอบถัดไปจะสั่งซ้ำหลัง
// PLUG_RETRY_MS) ป้องกันกรณีเดิมที่ ESP32 เชื่อว่าปิดแล้วแต่ปลั๊กจริงยังเปิดค้าง
// คืนค่า true = มีการพยายามสั่งในรอบนี้ (ผลอยู่ใน applied/err)
bool applyTarget(P100& plug, Actuator& a, const char* name, const String& target, unsigned long now,
                 bool& applied, const char*& err) {
  applied = true;
  err = nullptr;
  if (a.known && target == a.state) return false;
  if (a.commandFailed && now - a.lastFailAt < PLUG_RETRY_MS) return false;

  unsigned long t = millis();
  applied = tapoCommand(plug, target == "on");
  if (applied) {
    a.state = target;
    a.known = true;
    a.reachable = true;
    a.lastError = "";
    a.commandFailed = false;
    a.lastChangedAt = now;
  } else {
    a.reachable = false;
    a.lastError = "tapo_command_failed";
    a.commandFailed = true;
    a.lastFailAt = now;
    err = "tapo_command_failed";
  }
  Serial.printf("%s -> %s %s (%lu ms)\n", name, target.c_str(),
                applied ? "(ok)" : "(FAILED, will retry)", millis() - t);
  return true;
}

// ── HTTP(S): POST ไป server-ssr ──
// ใช้ connection เดิมซ้ำ (keep-alive) — TLS handshake แต่ละครั้งกิน ~1-2 วิ และ RAM ช่วงสั้นๆ ถ้าเปิดใหม่
// ทุก POST (ทุก ~5 วิ) loop จะช้าลงมาก
WiFiClientSecure serverTls;
WiFiClient serverPlain;
HTTPClient serverHttp;

void setupServerClient() {
  // ซิงก์เวลา (SNTP ทำงานเบื้องหลัง รอ WiFi เองได้) — ESP32 core บางเวอร์ชันตรวจวันหมดอายุใบรับรอง
  // ถ้านาฬิกายังเป็นปี 1970 อาจตรวจไม่ผ่านในช่วงแรกหลังบูต
  configTime(7 * 3600, 0, "pool.ntp.org", "time.google.com");
  if (SERVER_TLS_VERIFY) serverTls.setCACert(SERVER_ROOT_CA);
  else serverTls.setInsecure();
  serverHttp.setReuse(true);
}

bool postJson(const String& path, const String& body) {
  if (WiFi.status() != WL_CONNECTED) return false;

  bool https = strncmp(SERVER_URL, "https://", 8) == 0;
  WiFiClient& client = https ? (WiFiClient&)serverTls : serverPlain;
  if (!serverHttp.begin(client, String(SERVER_URL) + path)) {
    Serial.println("HTTP: invalid SERVER_URL");
    return false;
  }
  serverHttp.addHeader("Content-Type", "application/json");
  serverHttp.addHeader("X-API-Key", DEVICE_API_KEY);
  serverHttp.setConnectTimeout(8000);
  serverHttp.setTimeout(8000);

  int code = serverHttp.POST(body);
  serverHttp.end(); // ไม่ปิด connection (setReuse) — POST ครั้งต่อไปใช้ต่อได้เลย

  if (code < 200 || code >= 300) {
    // code < 0 = ต่อไม่ติด/TLS ล้มเหลว/connection ค้าง — ปิดทิ้ง ครั้งหน้าเปิดใหม่
    if (code < 0) client.stop();
    Serial.print("HTTP POST ");
    Serial.print(path);
    Serial.print(" failed, code=");
    Serial.print(code);
    if (code == 401) Serial.print(" (DEVICE_API_KEY does not match server)");
    else if (code < 0) Serial.print(" (" + HTTPClient::errorToString(code) + ")");
    Serial.println();
    return false;
  }
  return true;
}

void postReading(bool hasScd, int co2, float temperature, float humidity,
                 bool hasSht40, float shtTemperature, float shtHumidity) {
  if (!hasScd && !hasSht40) return;
  JsonDocument doc;
  doc["deviceId"] = DEVICE_ID;
  if (hasScd) {
    doc["co2"] = co2;
    doc["temperature"] = temperature;
    doc["humidity"] = humidity;
  }
  if (hasSht40) {
    doc["sht40Temperature"] = shtTemperature;
    doc["sht40Humidity"] = shtHumidity;
  }
  String payload;
  serializeJson(doc, payload);
  postJson("/api/sensors/readings", payload);
}

void postDecision(const Decision& d, const Reading& smoothed, const Classification& c,
                   bool misterChanged, bool misterApplied, const char* misterError) {
  JsonDocument doc;
  doc["situation"] = d.situation;
  JsonArray reasons = doc["reasons"].to<JsonArray>();
  for (int i = 0; i < d.reasonCount; i++) reasons.add(d.reasons[i]);

  JsonObject targets = doc["targets"].to<JsonObject>();
  targets["mister"] = misterActuator.state;

  JsonObject sm = doc["smoothed"].to<JsonObject>();
  sm["co2"] = smoothed.co2;
  sm["temperature"] = smoothed.temperature;
  sm["humidity"] = smoothed.humidity;

  JsonObject cl = doc["classification"].to<JsonObject>();
  cl["co2"] = c.co2;
  cl["temperature"] = c.temperature;
  cl["humidity"] = c.humidity;

  JsonObject changed = doc["changed"].to<JsonObject>();
  changed["mister"] = misterChanged;

  JsonObject outcomes = doc["outcomes"].to<JsonObject>();
  JsonObject misterOutcome = outcomes["mister"].to<JsonObject>();
  misterOutcome["applied"] = misterApplied;
  if (misterError) misterOutcome["error"] = misterError; else misterOutcome["error"] = nullptr;

  String payload;
  serializeJson(doc, payload);
  postJson("/api/system/decisions", payload);
}

void addPlugJson(JsonObject o, const Actuator& a) {
  o["state"] = a.known ? a.state.c_str() : "unknown";
  o["reachable"] = a.reachable;
  if (a.lastError.length()) o["error"] = a.lastError; else o["error"] = nullptr;
}

// รายงานสถานะจริงของปลั๊กให้ dashboard (server-ssr) — ตอนบูต, ทุก PLUG_POLL_MS และหลังสั่งสำเร็จ
void postPlugs() {
  JsonDocument doc;
  doc["deviceId"] = DEVICE_ID;
  addPlugJson(doc["mister"].to<JsonObject>(), misterActuator);
  String payload;
  serializeJson(doc, payload);
  postJson("/api/system/plugs", payload);
}

void pollPlugs(unsigned long now) {
  lastPlugPollAt = now;
  plugsEverPolled = true;
  syncPlug(tapoMister, misterActuator, "Mister", now);
  postPlugs();
  refreshDisplay();
}

// ── WiFi ──
void onWiFiDisconnected(WiFiEvent_t event, WiFiEventInfo_t info) {
  (void)event;
  uint8_t r = info.wifi_sta_disconnected.reason;
  Serial.printf("WiFi disconnected (reason=%u: ", r);
  if (r == 201) Serial.print("NO_AP_FOUND - ตรวจชื่อ SSID/คลื่น 2.4GHz");
  else if (r == 202 || r == 203 || r == 204) Serial.print("AUTH/ASSOC_FAIL - เช็กการเข้ารหัส WPA2/WPA3");
  else if (r == 15 || r == 205) Serial.print("HANDSHAKE_TIMEOUT - รหัสผิดหรือ Router บังคับ PMF/WPA3");
  else Serial.print("check AP/signal");
  Serial.println(")");
}

void scanNearbyWiFi() {
  Serial.println("WiFi scan (2.4 GHz):");
  int n = WiFi.scanNetworks();
  if (n <= 0) {
    Serial.println("  (no 2.4 GHz networks found)");
    return;
  }
  bool targetFound = false;
  for (int i = 0; i < n; i++) {
    String s = WiFi.SSID(i);
    if (s == WIFI_SSID) targetFound = true;
    Serial.printf("  - %s (RSSI=%d dBm, ch=%d, auth=%d)\n",
                  s.c_str(), WiFi.RSSI(i), WiFi.channel(i), (int)WiFi.encryptionType(i));
  }
  if (!targetFound) {
    Serial.printf("  [!] '%s' not seen on 2.4 GHz (may be 5 GHz only or hidden SSID)\n", WIFI_SSID);
  }
  WiFi.scanDelete();
}

void setupWatchdog() {
#if defined(ESP_ARDUINO_VERSION_MAJOR) && ESP_ARDUINO_VERSION_MAJOR >= 3
  esp_task_wdt_config_t wdt_config = {
    .timeout_ms = WDT_TIMEOUT_SEC * 1000,
    .idle_core_mask = 0,
    .trigger_panic = true,
  };
  if (esp_task_wdt_reconfigure(&wdt_config) == ESP_ERR_INVALID_STATE) {
    esp_task_wdt_init(&wdt_config);
  }
#else
  esp_task_wdt_init(WDT_TIMEOUT_SEC, true);
#endif
  esp_task_wdt_add(NULL);
}

// ปลดล็อกบัส I2C (กรณีไฟกระพริบแล้วเซนเซอร์ดึงขา SDA ค้าง LOW) ก่อนสั่ง Wire.begin ใหม่
void recoverI2cBus() {
  Wire.end();
  pinMode(I2C_SDA, INPUT_PULLUP);
  pinMode(I2C_SCL, OUTPUT);
  digitalWrite(I2C_SCL, HIGH);
  for (int i = 0; i < 9; i++) {
    digitalWrite(I2C_SCL, LOW);
    delayMicroseconds(10);
    digitalWrite(I2C_SCL, HIGH);
    delayMicroseconds(10);
  }
  Wire.begin(I2C_SDA, I2C_SCL);
  Wire.setClock(I2C_CLOCK_HZ);
  Wire.setTimeOut(50);
}

void connectWiFi() {
  unsigned long now = millis();
  if (WiFi.status() == WL_CONNECTED) {
    lastWifiConnectedAt = now;
    uint32_t currentSubnet = static_cast<uint32_t>(WiFi.localIP()) & static_cast<uint32_t>(WiFi.subnetMask());
    if (lastWifiSubnet != 0 && currentSubnet != lastWifiSubnet) {
      Serial.printf("WiFi: subnet changed (new IP=%s) — arming immediate Tapo rediscovery\n",
                    WiFi.localIP().toString().c_str());
      tapoDiscoverEverTried = false;
    }
    lastWifiSubnet = currentSubnet;
    return;
  }
  if (lastWifiConnectedAt != 0 && now - lastWifiConnectedAt >= WIFI_REBOOT_AFTER_MS) {
    Serial.println("WiFi disconnected > 5 min — auto-restarting ESP32...");
    delay(100);
    ESP.restart();
  }
  // lastWifiAttempt == 0 = ยังไม่เคยลอง — ต้องลองทันที ไม่งั้นตอน setup() (millis() ~1000)
  // จะไม่ได้เรียก WiFi.begin() เลย
  if (lastWifiAttempt != 0 && now - lastWifiAttempt < WIFI_RETRY_INTERVAL_MS) return;
  if (lastWifiAttempt != 0) WiFi.disconnect(false);
  lastWifiAttempt = now;
  Serial.println("WiFi: connecting...");
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
}

void initScd40(unsigned long now) {
  lastScdOkAt = now; // นับเวลา recover ใหม่จากตอนนี้ ไม่งั้นจะสั่ง begin ซ้ำทุกรอบ
  if (scd40.begin(SCD40_TEMP_OFFSET_C)) {
    Serial.println("SCD40: periodic measurement started (first value in ~5 s)");
  } else {
    recoverI2cBus();
    if (scd40.begin(SCD40_TEMP_OFFSET_C)) {
      Serial.println("SCD40: recovered after I2C bus reset");
    } else {
      Serial.println("SCD40: NOT FOUND at 0x62 (check wiring/power) — will retry");
    }
  }
}

void initSht40(unsigned long now) {
  lastShtOkAt = now;
  if (sht40.begin()) {
    Serial.printf("SHT40: ready at 0x%02X\n", sht40.address());
  } else {
    recoverI2cBus();
    if (sht40.begin()) {
      Serial.printf("SHT40: recovered at 0x%02X after I2C bus reset\n", sht40.address());
    } else {
      Serial.println("SHT40: NOT FOUND at 0x44/0x45 (check wiring/power) — will retry");
    }
  }
}

// เรียกเมื่ออ่านเซนเซอร์ไม่สำเร็จติดต่อกันนานเกิน SENSOR_STALE_MS (นับจากบูตถ้ายังไม่เคยอ่านได้เลย)
// บังคับ mister=off — เรียกทุกรอบ loop ระหว่างที่ stale เพื่อให้สั่งซ้ำได้ถ้ารอบแรกสั่งปลั๊กไม่สำเร็จ
void applyStaleFailSafe(unsigned long now) {
  if (now - lastReadOkAt <= SENSOR_STALE_MS) return;

  bool misterApplied;
  const char* misterErr;
  bool misterChanged = applyTarget(tapoMister, misterActuator, "Mister", "off", now, misterApplied, misterErr);

  displayMgr.showStaleAlert(misterActuator.state);

  if (sensorStaleTriggered && !misterChanged) return;
  if (!sensorStaleTriggered) Serial.println("Sensor data stale — applying fail-safe defaults (mister off)");
  sensorStaleTriggered = true;

  Decision d;
  d.situation = "SENSOR_STALE";
  addReason(d, "sensor_stale");
  Reading empty = { 0, 0, 0 };
  Classification cl = { "unknown", "unknown", "unknown" };
  postDecision(d, empty, cl, misterChanged, misterApplied, misterErr);
  lastDecisionPostAt = now;
  if (misterChanged && misterApplied) postPlugs();
}

void setup() {
  Serial.begin(115200);
  delay(1000);
  setupWatchdog();
  lastWifiConnectedAt = millis();

  recoverI2cBus();

  if (displayMgr.begin()) {
    Serial.println("OLED: SSD1306 initialized (128x64)");
    displayMgr.showSplash();
    delay(1200);
  } else {
    Serial.println("OLED: NOT FOUND at 0x3C/0x3D (check wiring)");
  }

  // พัก SCD40 ชั่วคราวก่อนเปิด Wi-Fi (กรณีเพิ่งรีบูต SCD40 อาจยังวัดและดึงกระแสพีคค้างอยู่)
  sensirion::writeCmd16(SCD40::ADDR, 0x3F86); // stop_periodic_measurement
  delay(200);

  displayMgr.showBootStatus("Connecting WiFi...", WIFI_SSID);
  WiFi.mode(WIFI_STA);
  WiFi.onEvent(onWiFiDisconnected, ARDUINO_EVENT_WIFI_STA_DISCONNECTED);
  WiFi.setTxPower(WIFI_POWER_17dBm); // ลดกระแสพีคตอนส่ง Wi-Fi ลงเล็กน้อย ช่วยลดไฟตก (Brownout)
  WiFi.setAutoReconnect(true);
  connectWiFi();
  unsigned long wifiStart = millis();
  while (WiFi.status() != WL_CONNECTED && millis() - wifiStart < WIFI_CONNECT_TIMEOUT_MS) {
    esp_task_wdt_reset();
    delay(250);
  }
  esp_task_wdt_reset();

  tapoDiscovery.begin(TAPO_MISTER_MAC, TAPO_MISTER_IP);
  if (tapoDiscovery.initialIp().length() > 0) {
    tapoMister.setAddress(tapoDiscovery.initialIp());
  }

  if (WiFi.status() == WL_CONNECTED) {
    lastWifiConnectedAt = millis();
    lastWifiSubnet = static_cast<uint32_t>(WiFi.localIP()) & static_cast<uint32_t>(WiFi.subnetMask());
    Serial.print("WiFi connected, IP=");
    Serial.print(WiFi.localIP());
    Serial.print(" RSSI=");
    Serial.println(WiFi.RSSI());

    displayMgr.showBootStatus("WiFi Connected", WiFi.localIP().toString().c_str());
    delay(400);

    Serial.printf("Tapo config: IP=%s, MAC=%s\n",
                  tapoMister.getAddress().c_str(), tapoDiscovery.targetMacString().c_str());

    displayMgr.showBootStatus("Login Tapo...", tapoMister.getAddress().c_str());
    Serial.println("Connecting to Tapo mister plug (KLAP)...");
    bool tapoReady = false;
    if (tapoDiscovery.isOnCurrentSubnet(tapoMister.getAddress())) {
      tapoReady = tapoMister.login();
    } else {
      Serial.println("Tapo: cached IP is on a different subnet — skipping directly to auto-discovery");
    }
    if (!tapoReady) {
      displayMgr.showBootStatus("Discover Tapo...", tapoDiscovery.targetMacString().c_str());
      if (!rediscoverTapoPlug(tapoMister, true)) {
        Serial.println("Tapo mister: initial connect/discovery failed, will retry automatically in loop()");
      }
    }
    // อ่านสถานะจริงตอนบูต — ห้ามสมมติว่าปิดอยู่ ไม่งั้นถ้ารีบูตตอนปลั๊กเปิด ปลั๊กจะเปิดค้างตลอด
    pollPlugs(millis());
  } else {
    Serial.println("WiFi not connected yet — skip Tapo login, will retry in loop()");
    scanNearbyWiFi();
    displayMgr.showBootStatus("WiFi Timeout", "Continuing offline...");
    delay(400);
  }

  // เปิดเซนเซอร์หลังจาก Wi-Fi ผ่านช่วง Calibration กินไฟสูงไปแล้ว
  displayMgr.showBootStatus("Init Sensors...", "SCD40(0x62) + SHT40");
  initScd40(millis());
  initSht40(millis());
  setupServerClient();

  displayMgr.showBootStatus("Ready", "Reading SHT40 + SCD40");
  delay(500);

  Serial.println("Sensors: SHT40 (Temp + RH -> control) & SCD40 (CO2 + Temp + RH)");
  Serial.println("Decision engine (SHT40) + Tapo control running on-device (no MQTT/backend services)");
  Serial.println("--------------------------------");
}

void loop() {
  esp_task_wdt_reset();
  connectWiFi();

  unsigned long now = millis();

  applyStaleFailSafe(now);

  if (!plugsEverPolled || now - lastPlugPollAt >= PLUG_POLL_MS) {
    pollPlugs(now);
    esp_task_wdt_reset();
  }

  if (now - lastPollAt < SENSOR_POLL_MS) return;
  lastPollAt = now;

  // เช็ก SCD40 ทุก 1 วิ (ได้ค่าใหม่ทุก ~5 วิ); ถ้า SCD40 ขาดหาย ให้ SHT40 คุมปลั๊กต่อได้เองทุก 5 วิ
  uint16_t co2 = 0;
  float temperature = -999.0f;
  float humidity = -1.0f;
  bool hasScd = scd40.read(co2, temperature, humidity);
  if (hasScd) {
    lastScdOkAt = now;
  } else if (now - lastScdOkAt >= SCD40_RECOVER_MS) {
    Serial.println("SCD40: no new data for too long — restarting measurement");
    initScd40(now);
  }

  if (!hasScd && (now - lastControlCycleAt < SHT40_STANDALONE_MS)) return;
  lastControlCycleAt = now;

  float shtTemp = -999.0f;
  float shtHum = -1.0f;
  bool hasSht40 = sht40.read(shtTemp, shtHum);
  if (hasSht40) {
    lastShtOkAt = now;
  } else if (now - lastShtOkAt >= SHT40_RECOVER_MS) {
    initSht40(now);
    hasSht40 = sht40.read(shtTemp, shtHum);
    if (hasSht40) lastShtOkAt = now;
  }

  if (hasScd) {
    currentCo2 = co2;
    currentTemperature = temperature;
    currentHumidity = humidity;
  }
  currentHasSht40 = hasSht40;
  if (hasSht40) {
    currentShtTemperature = shtTemp;
    currentShtHumidity = shtHum;
  }

  if (hasScd) {
    Serial.print("[SCD40] CO2: "); Serial.print(co2); Serial.println(" ppm");
    Serial.print("[SCD40] Temperature: "); Serial.print(temperature, 2); Serial.println(" °C");
    Serial.print("[SCD40] Humidity: "); Serial.print(humidity, 2); Serial.println(" %");
  } else {
    Serial.println("[SCD40] Waiting / unavailable");
  }
  if (hasSht40) {
    Serial.print("[SHT40] Temperature: "); Serial.print(shtTemp, 2); Serial.println(" °C");
    Serial.print("[SHT40] Humidity: "); Serial.print(shtHum, 2); Serial.println(" %");
  } else {
    Serial.println("[SHT40] Unavailable (control paused; fail-safe armed)");
  }

  if (hasScd || hasSht40) {
    postReading(hasScd, co2, temperature, humidity, hasSht40, shtTemp, shtHum);
  }

  // ใช้ข้อมูลจาก SHT40 เป็นตัวตัดสินใจเปิด-ปิดปลั๊กเครื่องพ่นน้ำ
  if (!hasSht40) {
    refreshDisplay();
    Serial.println("--------------------------------");
    return;
  }

  lastReadOkAt = now;
  sensorStaleTriggered = false;

  float co2ForWindow = hasScd ? (float)co2 : (currentCo2 > 0 ? currentCo2 : 0.0f);
  pushReading(co2ForWindow, shtTemp, shtHum);
  Reading smoothed = smooth();
  Classification c = classify(smoothed);
  Decision raw = decide(c);

  String misterTarget = resolveMister(smoothed, raw, now);

  bool misterApplied;
  const char* misterErr;
  bool misterChanged = applyTarget(tapoMister, misterActuator, "Mister", misterTarget, now, misterApplied, misterErr);
  if (misterChanged && misterApplied) postPlugs();

  // อัปเดตข้อมูลบนจอ OLED
  refreshDisplay(raw.situation.c_str());

  bool heartbeatDue = !everPostedDecision || (now - lastDecisionPostAt >= DECISION_HEARTBEAT_MS);
  if (misterChanged || heartbeatDue) {
    postDecision(raw, smoothed, c, misterChanged, misterApplied, misterErr);
    lastDecisionPostAt = now;
    everPostedDecision = true;
  }

  Serial.println("--------------------------------");
}
