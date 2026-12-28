// ไดรเวอร์ I2C แบบเบาสำหรับเซนเซอร์ Sensirion (SCD40 + SHT40)
// เขียนเองด้วย Wire ตรงๆ ตาม datasheet — ไม่ต้องลง library เพิ่ม
//
// ทุก word ที่อ่านจากเซนเซอร์ Sensirion มี CRC-8 ต่อท้าย (poly 0x31, init 0xFF) — ตรวจทุกครั้ง
// ค่าที่ CRC ไม่ผ่านจะถูกทิ้ง ไม่ส่งค่าขยะเข้าระบบตัดสินใจ
#pragma once
#include <Arduino.h>
#include <Wire.h>

namespace sensirion {

inline uint8_t crc8(const uint8_t* data, size_t len) {
  uint8_t crc = 0xFF;
  for (size_t i = 0; i < len; i++) {
    crc ^= data[i];
    for (int b = 0; b < 8; b++) crc = (crc & 0x80) ? (uint8_t)((crc << 1) ^ 0x31) : (uint8_t)(crc << 1);
  }
  return crc;
}

inline bool writeCmd8(uint8_t addr, uint8_t cmd) {
  Wire.beginTransmission(addr);
  Wire.write(cmd);
  return Wire.endTransmission() == 0;
}

inline bool writeCmd16(uint8_t addr, uint16_t cmd) {
  Wire.beginTransmission(addr);
  Wire.write((uint8_t)(cmd >> 8));
  Wire.write((uint8_t)(cmd & 0xFF));
  return Wire.endTransmission() == 0;
}

// อ่าน n word (แต่ละ word = 2 byte + 1 byte CRC) — false ถ้าได้ byte ไม่ครบหรือ CRC ไม่ผ่าน
inline bool readWords(uint8_t addr, uint16_t* words, size_t n) {
  size_t len = n * 3;
  if (Wire.requestFrom(addr, (uint8_t)len) != len) {
    while (Wire.available()) Wire.read();
    return false;
  }
  for (size_t i = 0; i < n; i++) {
    uint8_t buf[3];
    for (int j = 0; j < 3; j++) buf[j] = Wire.read();
    if (crc8(buf, 2) != buf[2]) return false;
    words[i] = ((uint16_t)buf[0] << 8) | buf[1];
  }
  return true;
}

inline bool present(uint8_t addr) {
  Wire.beginTransmission(addr);
  return Wire.endTransmission() == 0;
}

} // namespace sensirion

// ─────────────────────────── SCD40 (0x62) ───────────────────────────
// ใช้โหมด periodic measurement — เซนเซอร์วัดเองทุก 5 วินาที เราแค่เช็ก data ready แล้วดึงค่า
class SCD40 {
public:
  static const uint8_t ADDR = 0x62;

  // stop -> (ตั้ง temperature offset) -> start periodic. เรียกซ้ำได้ (ใช้ตอน recover หลังอ่านไม่ได้นาน)
  bool begin(float tempOffsetC) {
    ok_ = false;
    // ถ้า ESP32 รีบูตแต่เซนเซอร์ไม่ได้ดับไฟ มันจะยังอยู่ในโหมด periodic ซึ่งไม่รับคำสั่งตั้งค่า — สั่ง stop ก่อนเสมอ
    sensirion::writeCmd16(ADDR, 0x3F86); // stop_periodic_measurement
    delay(500);
    if (!sensirion::present(ADDR)) return false;

    // set_temperature_offset (0x241D): ชดเชยความร้อนจากตัวเซนเซอร์เอง — มีผลกับอุณหภูมิ/ความชื้น
    // ไม่มีผลกับค่า CO2
    uint16_t word = (uint16_t)(tempOffsetC * 65535.0f / 175.0f + 0.5f);
    uint8_t buf[5] = { 0x24, 0x1D, (uint8_t)(word >> 8), (uint8_t)(word & 0xFF), 0 };
    buf[4] = sensirion::crc8(&buf[2], 2);
    Wire.beginTransmission(ADDR);
    Wire.write(buf, 5);
    Wire.endTransmission();
    delay(1);

    if (!sensirion::writeCmd16(ADDR, 0x21B1)) return false; // start_periodic_measurement
    ok_ = true;
    return true;
  }

  bool started() const { return ok_; }

  // true = ได้ค่าใหม่ (ค่าแรกจะพร้อมประมาณ 5 วินาทีหลัง begin)
  bool read(uint16_t& co2, float& temperature, float& humidity) {
    if (!ok_) return false;
    if (!sensirion::writeCmd16(ADDR, 0xE4B8)) return false; // get_data_ready_status
    delay(1);
    uint16_t status;
    if (!sensirion::readWords(ADDR, &status, 1)) return false;
    if ((status & 0x07FF) == 0) return false; // ยังไม่มีค่าใหม่

    if (!sensirion::writeCmd16(ADDR, 0xEC05)) return false; // read_measurement
    delay(1);
    uint16_t w[3];
    if (!sensirion::readWords(ADDR, w, 3)) return false;
    if (w[0] == 0) return false; // datasheet: CO2 = 0 คือค่าไม่ถูกต้อง
    co2 = w[0];
    temperature = -45.0f + 175.0f * w[1] / 65535.0f;
    humidity = 100.0f * w[2] / 65535.0f;
    return true;
  }

private:
  bool ok_ = false;
};

// ─────────────────────────── SHT40 (0x44 / 0x45) ───────────────────────
// เซนเซอร์วัดอุณหภูมิและความชื้นความแม่นยำสูง (Single-shot high precision)
class SHT40 {
public:
  static const uint8_t ADDR_PRIMARY = 0x44;
  static const uint8_t ADDR_SECONDARY = 0x45;

  bool begin() {
    ok_ = false;
    addr_ = 0;
    if (sensirion::present(ADDR_PRIMARY)) addr_ = ADDR_PRIMARY;
    else if (sensirion::present(ADDR_SECONDARY)) addr_ = ADDR_SECONDARY;
    if (addr_ == 0) return false;

    sensirion::writeCmd8(addr_, 0x94); // soft reset
    delay(2);
    ok_ = true;
    return true;
  }

  bool started() const { return ok_; }
  uint8_t address() const { return addr_; }

  // วัด 1 ครั้งแบบ High Precision (0xFD) ใช้เวลาสูงสุด 8.3 ms
  bool read(float& temperature, float& humidity) {
    if (!ok_ || addr_ == 0) return false;
    if (!sensirion::writeCmd8(addr_, 0xFD)) {
      ok_ = false;
      return false;
    }
    delay(10);
    uint16_t w[2];
    if (!sensirion::readWords(addr_, w, 2)) return false;

    float t = -45.0f + 175.0f * (w[0] / 65535.0f);
    float rh = -6.0f + 125.0f * (w[1] / 65535.0f);
    if (rh < 0.0f) rh = 0.0f;
    if (rh > 100.0f) rh = 100.0f;

    temperature = t;
    humidity = rh;
    return true;
  }

private:
  bool ok_ = false;
  uint8_t addr_ = 0;
};
