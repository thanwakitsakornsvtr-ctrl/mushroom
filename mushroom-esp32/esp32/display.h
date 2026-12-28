// โมดูลควบคุมจอ OLED SSD1306 (I2C 128x64) สำหรับระบบฟาร์มเห็ด
// แสดงผลค่า CO2 (ppm), อุณหภูมิ (°C), ความชื้น (%) พร้อมสถานะเครื่องพ่นหมอก
#pragma once
#include <Arduino.h>
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>

#define SCREEN_WIDTH 128
#define SCREEN_HEIGHT 64
#define OLED_RESET -1
#define OLED_ADDR_PRIMARY 0x3C
#define OLED_ADDR_SECONDARY 0x3D

class DisplayManager {
public:
  DisplayManager() : oled_(SCREEN_WIDTH, SCREEN_HEIGHT, &Wire, OLED_RESET), found_(false) {}

  // เริ่มต้นการทำงานของจอ 0.96" OLED (SSD1306 128x64)
  // ค้นหา address 0x3C ก่อน (ค่าเริ่มต้นของจอ 0.96" ส่วนใหญ่) ถ้าไม่พบจะลอง 0x3D
  bool begin() {
    found_ = false;
    if (oled_.begin(SSD1306_SWITCHCAPVCC, OLED_ADDR_PRIMARY)) {
      found_ = true;
    } else if (oled_.begin(SSD1306_SWITCHCAPVCC, OLED_ADDR_SECONDARY)) {
      found_ = true;
    }

    if (found_) {
      oled_.clearDisplay();
      oled_.setTextColor(SSD1306_WHITE);
      oled_.display();
    }
    return found_;
  }

  bool isAvailable() const { return found_; }

  // หน้าจอ Splash Screen ตอนเปิดเครื่อง
  void showSplash() {
    if (!found_) return;
    oled_.clearDisplay();
    oled_.drawRect(0, 0, 128, 64, SSD1306_WHITE);
    oled_.setTextSize(2);
    oled_.setTextColor(SSD1306_WHITE);
    oled_.setCursor(16, 14);
    oled_.print(F("MUSHROOM"));

    oled_.setTextSize(1);
    oled_.setCursor(20, 36);
    oled_.print(F("Smart Farm ESP32"));
    oled_.setCursor(22, 48);
    oled_.print(F("SCD40+SHT40+Tapo"));
    oled_.display();
  }

  // หน้าจอแสดงสถานะระหว่างบูตระบบ (WiFi / Sensor / Plugs)
  void showBootStatus(const char* step, const char* detail = nullptr) {
    if (!found_) return;
    oled_.clearDisplay();
    oled_.setTextSize(1);
    oled_.setTextColor(SSD1306_WHITE);

    oled_.setCursor(2, 2);
    oled_.print(F("SYSTEM STARTING..."));
    oled_.drawFastHLine(0, 12, 128, SSD1306_WHITE);

    oled_.setCursor(2, 20);
    oled_.print(F("Step: "));
    oled_.println(step);

    if (detail && strlen(detail) > 0) {
      oled_.setCursor(2, 36);
      oled_.println(detail);
    }

    oled_.drawFastHLine(0, 50, 128, SSD1306_WHITE);
    oled_.setCursor(2, 54);
    oled_.print(F("Please wait..."));
    oled_.display();
  }

  // หน้าจอ Dashboard หลัก — แสดงผลค่าจาก SCD40 และ SHT40 พร้อมสถานะเครื่องพ่นหมอก
  void updateDashboard(float co2, float temperature, float humidity,
                       const String& misterState,
                       bool wifiConnected, const char* situation = nullptr,
                       bool hasSht40 = false, float shtTemperature = -999.0f, float shtHumidity = -1.0f) {
    if (!found_) return;
    oled_.clearDisplay();
    oled_.setTextColor(SSD1306_WHITE);
    oled_.setTextSize(1);

    // ── Header (Y: 0-10) ──
    oled_.setCursor(2, 1);
    oled_.print(F("FARM"));

    if (situation && strlen(situation) > 0 && strcmp(situation, "IDLE") != 0) {
      oled_.print(F(" ["));
      char sitBuf[8];
      strncpy(sitBuf, situation, 7);
      sitBuf[7] = '\0';
      oled_.print(sitBuf);
      oled_.print(F("]"));
    }

    oled_.setCursor(82, 1);
    oled_.print(wifiConnected ? F("WiFi:OK") : F("WiFi:--"));
    oled_.drawFastHLine(0, 11, 128, SSD1306_WHITE);

    // ── 1. ค่า CO2 จาก SCD40 (Y: 14) ──
    oled_.setCursor(2, 14);
    oled_.print(F("CO2:"));
    if (co2 > 0) {
      oled_.print((int)(co2 + 0.5f));
      oled_.print(F("ppm"));
      if (co2 >= 1500) oled_.print(F(" !DNG"));
      else if (co2 > 1000) oled_.print(F(" !HI"));
    } else {
      oled_.print(F("-- ppm"));
    }

    // ── 2. SCD40 อุณหภูมิ / ความชื้น (Y: 25) ──
    oled_.setCursor(2, 25);
    oled_.print(F("SCD:"));
    if (temperature > -40.0f && humidity >= 0.0f) {
      oled_.print(temperature, 1);
      oled_.print((char)247);
      oled_.print(F("C "));
      oled_.print(humidity, 1);
      oled_.print(F("%"));
    } else {
      oled_.print(F("--.-C --.-%"));
    }

    // ── 3. SHT40 อุณหภูมิ / ความชื้น (Y: 36) ──
    oled_.setCursor(2, 36);
    oled_.print(F("SHT:"));
    if (hasSht40 && shtTemperature > -40.0f && shtHumidity >= 0.0f) {
      oled_.print(shtTemperature, 1);
      oled_.print((char)247);
      oled_.print(F("C "));
      oled_.print(shtHumidity, 1);
      oled_.print(F("%"));
    } else {
      oled_.print(F("--.-C --.-%"));
    }

    // ── Footer: สถานะเครื่องพ่นหมอก (Y: 48-63) ──
    oled_.drawFastHLine(0, 48, 128, SSD1306_WHITE);
    oled_.setCursor(2, 53);
    oled_.print(F("MISTER: "));
    oled_.print(misterState == "on" ? F("[ON ]") : F("[OFF]"));

    oled_.display();
  }

  // หน้าจอเตือนเมื่ออ่านค่าเซนเซอร์ไม่ได้นานเกินเกณฑ์ (Sensor Stale Fail-Safe)
  void showStaleAlert(const String& misterState) {
    if (!found_) return;
    oled_.clearDisplay();
    oled_.setTextColor(SSD1306_WHITE);
    oled_.setTextSize(1);

    oled_.setCursor(16, 2);
    oled_.print(F("! SENSOR STALE !"));
    oled_.drawFastHLine(0, 12, 128, SSD1306_WHITE);

    oled_.setCursor(2, 18);
    oled_.print(F("No data from SHT40"));
    oled_.setCursor(2, 29);
    oled_.print(F("Fail-safe activated:"));
    oled_.setCursor(2, 40);
    oled_.print(F("Mister FORCED OFF"));

    oled_.drawFastHLine(0, 50, 128, SSD1306_WHITE);
    oled_.setCursor(2, 54);
    oled_.print(F("MISTER: "));
    oled_.print(misterState == "on" ? F("[ON ]") : F("[OFF]"));

    oled_.display();
  }

private:
  Adafruit_SSD1306 oled_;
  bool found_;
};
