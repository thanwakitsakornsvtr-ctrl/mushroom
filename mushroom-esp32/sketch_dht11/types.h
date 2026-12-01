// struct ที่ใช้ใน sketch_dht11.ino — ต้องแยกไว้ใน header เพราะ Arduino IDE สร้าง function
// prototype อัตโนมัติแล้วแทรกไว้ก่อนฟังก์ชันแรกในไฟล์ .ino ซึ่งอยู่ก่อน struct เหล่านี้
// ถ้าประกาศ struct ไว้ใน .ino จะ compile error "'Reading' does not name a type"
#pragma once
#include <Arduino.h>

struct Reading { float co2; float temperature; float humidity; };

// Classification: "normal" | "high" | "low" | "danger"
struct Classification { const char* co2; const char* temperature; const char* humidity; };

struct Decision {
  String situation;
  String reasons[4];
  int reasonCount = 0;
  String mister;
};

struct Actuator {
  String state = "off";          // สถานะที่ ESP32 เชื่อว่าปลั๊กเป็นอยู่ (ซิงก์กับปลั๊กจริงเป็นระยะ)
  unsigned long lastChangedAt = 0;
  bool known = false;            // เคยอ่าน/สั่งปลั๊กสำเร็จแล้วหรือยัง — false = ยังไม่รู้สถานะจริง
  bool reachable = false;        // ติดต่อปลั๊กได้ในครั้งล่าสุดหรือไม่
  String lastError;              // "" = ไม่มี error
  bool commandFailed = false;    // สั่งครั้งล่าสุดล้มเหลว — รอ PLUG_RETRY_MS ก่อนสั่งซ้ำ
  unsigned long lastFailAt = 0;
};
