// ระบบค้นหา IP ของปลั๊ก Tapo P100 อัตโนมัติจาก MAC Address + จำ IP/MAC ล่าสุดลง NVS (Flash)
// แก้ปัญหาไฟดับ / Wi-Fi ดับ / Hotspot มือถือสุ่ม Subnet ใหม่แล้ว IP ปลั๊กเปลี่ยนทุกครั้ง
//
// กลไก 2 ชั้น (ไม่ต้องลง Library เพิ่ม ใช้ของที่มากับ ESP32 core ทั้งหมด):
//   1. UDP Broadcast พอร์ต 20002 (TP-Link TDP discovery — เร็ว < 1.2 วินาที, ใช้ได้ทุกขนาด Subnet)
//   2. ARP Scan บนวง /24 ผ่าน lwIP (ตัวสำรอง ~2.2 วินาที เผื่อ AP บล็อก UDP Broadcast)
#pragma once
#include <Arduino.h>
#include <WiFi.h>
#include <WiFiUdp.h>
#include <Preferences.h>
#include <ArduinoJson.h>
#include <esp_task_wdt.h>
#include <vector>
#include "lwip/etharp.h"
#include "lwip/netif.h"
#include "lwip/tcpip.h"

#if defined(LOCK_TCPIP_CORE) && defined(UNLOCK_TCPIP_CORE)
#define TAPO_LWIP_LOCK()   LOCK_TCPIP_CORE()
#define TAPO_LWIP_UNLOCK() UNLOCK_TCPIP_CORE()
#else
#define TAPO_LWIP_LOCK()   ((void)0)
#define TAPO_LWIP_UNLOCK() ((void)0)
#endif

namespace tapo_disc {

inline int hexValue(char c) {
  if (c >= '0' && c <= '9') return c - '0';
  if (c >= 'a' && c <= 'f') return c - 'a' + 10;
  if (c >= 'A' && c <= 'F') return c - 'A' + 10;
  return -1;
}

// แปลง MAC string ("AA:BB:CC:DD:EE:FF", "AA-BB-...", หรือ "AABBCCDDEEFF") เป็น 6 ไบต์
inline bool parseMac(const char* str, uint8_t out[6]) {
  if (!str) return false;
  uint8_t nibbles[12];
  int count = 0;
  for (const char* p = str; *p != '\0'; ++p) {
    if (*p == ':' || *p == '-' || *p == ' ' || *p == '\t') continue;
    int v = hexValue(*p);
    if (v < 0 || count >= 12) return false;
    nibbles[count++] = (uint8_t)v;
  }
  if (count != 12) return false;

  bool allZero = true, allFF = true;
  for (int i = 0; i < 6; ++i) {
    out[i] = (uint8_t)((nibbles[i * 2] << 4) | nibbles[i * 2 + 1]);
    if (out[i] != 0x00) allZero = false;
    if (out[i] != 0xFF) allFF = false;
  }
  return !allZero && !allFF;
}

inline String formatMac(const uint8_t mac[6]) {
  char buf[18];
  snprintf(buf, sizeof(buf), "%02X:%02X:%02X:%02X:%02X:%02X",
           mac[0], mac[1], mac[2], mac[3], mac[4], mac[5]);
  return String(buf);
}

inline bool isOnSameSubnet(const String& ipStr, IPAddress localIp, IPAddress mask) {
  IPAddress candidate;
  if (ipStr.length() == 0 || !candidate.fromString(ipStr)) return false;
  if (candidate == IPAddress(0, 0, 0, 0) || candidate == localIp) return false;
  return (static_cast<uint32_t>(candidate) & static_cast<uint32_t>(mask)) ==
         (static_cast<uint32_t>(localIp) & static_cast<uint32_t>(mask));
}

inline bool containsIgnoreCase(const char* haystack, const char* needle) {
  if (!haystack || !needle) return false;
  String h(haystack), n(needle);
  h.toUpperCase();
  n.toUpperCase();
  return h.indexOf(n) >= 0;
}

} // namespace tapo_disc

class TapoDiscovery {
public:
  // โหลด MAC ที่ตั้งค่าไว้ + IP/MAC ล่าสุดจาก NVS (ไม่เขียน Flash จนกว่าค่าจะเปลี่ยนจริง)
  void begin(const char* configuredMac, const char* fallbackIp) {
    hasTargetMac_ = false;
    macLockedByConfig_ = false;
    memset(targetMac_, 0, sizeof(targetMac_));

    if (tapo_disc::parseMac(configuredMac, targetMac_)) {
      hasTargetMac_ = true;
      macLockedByConfig_ = true;
    }

    Preferences prefs;
    if (prefs.begin(NVS_NAMESPACE, true)) {
      savedIp_ = prefs.getString(KEY_IP, "");
      savedMac_ = prefs.getString(KEY_MAC, "");
      prefs.end();
    }
    if (!hasTargetMac_ && tapo_disc::parseMac(savedMac_.c_str(), targetMac_)) {
      hasTargetMac_ = true;
    }
    initialIp_ = savedIp_.length() > 0 ? savedIp_ : String(fallbackIp ? fallbackIp : "");
  }

  const String& initialIp() const { return initialIp_; }
  bool hasTargetMac() const { return hasTargetMac_; }
  String targetMacString() const {
    return hasTargetMac_ ? tapo_disc::formatMac(targetMac_) : String("(auto-learn)");
  }

  bool isOnCurrentSubnet(const String& ipStr) const {
    if (WiFi.status() != WL_CONNECTED) return false;
    return tapo_disc::isOnSameSubnet(ipStr, WiFi.localIP(), WiFi.subnetMask());
  }

  // เรียกเมื่อเชื่อมต่อ/อ่านสถานะปลั๊กสำเร็จ เพื่อจำ IP และ MAC ล่าสุดลง NVS
  void recordSuccess(const String& ip, const String& learnedMac) {
    bool writeIp = ip.length() > 0 && ip != savedIp_;
    bool writeMac = false;
    String canonicalMac;

    if (!macLockedByConfig_ && learnedMac.length() > 0) {
      uint8_t parsed[6];
      if (tapo_disc::parseMac(learnedMac.c_str(), parsed)) {
        canonicalMac = tapo_disc::formatMac(parsed);
        if (!hasTargetMac_ || memcmp(parsed, targetMac_, 6) != 0) {
          memcpy(targetMac_, parsed, 6);
          hasTargetMac_ = true;
        }
        writeMac = (canonicalMac != savedMac_);
      }
    }
    if (!writeIp && !writeMac) return;

    Preferences prefs;
    if (!prefs.begin(NVS_NAMESPACE, false)) return;
    if (writeIp) {
      prefs.putString(KEY_IP, ip);
      savedIp_ = ip;
      Serial.printf("TapoDiscovery: saved IP %s to NVS\n", ip.c_str());
    }
    if (writeMac) {
      prefs.putString(KEY_MAC, canonicalMac);
      savedMac_ = canonicalMac;
      Serial.printf("TapoDiscovery: learned plug MAC %s (saved to NVS)\n", canonicalMac.c_str());
    }
    prefs.end();
  }

  // ชั้นที่ 1: ยิง UDP Broadcast พอร์ต 20002 (TP-Link TDP)
  bool discoverViaUdp20002(String& matchedIp, std::vector<String>& unverifiedCandidates) {
    matchedIp = "";
    unverifiedCandidates.clear();
    if (WiFi.status() != WL_CONNECTED) return false;

    WiFiUDP udp;
    if (!udp.begin(0)) { Serial.println("TapoDiscovery: UDP socket init failed"); return false; }

    String selfIp = WiFi.localIP().toString();
    sendUdpProbe(udp);
    unsigned long startMs = millis();
    bool secondBurstSent = false;
    char pktBuf[1024];

    while (millis() - startMs < UDP_LISTEN_MS) {
      esp_task_wdt_reset();
      if (WiFi.status() != WL_CONNECTED) break;
      if (!secondBurstSent && millis() - startMs >= UDP_SECOND_BURST_MS) {
        sendUdpProbe(udp);
        secondBurstSent = true;
      }
      int pktSize = udp.parsePacket();
      if (pktSize <= 0) { delay(10); continue; }
      if (pktSize <= 16) continue;
      int toRead = pktSize < (int)(sizeof(pktBuf) - 1) ? pktSize : (int)(sizeof(pktBuf) - 1);
      int readLen = udp.read(pktBuf, toRead);
      if (readLen <= 16) continue;
      pktBuf[readLen] = '\0';
      if (parseTdpPacket(pktBuf + 16, udp.remoteIP().toString(), selfIp, matchedIp, unverifiedCandidates)) {
        udp.stop();
        return true;
      }
    }
    udp.stop();
    return false;
  }

  // ชั้นที่ 2 (Fallback): ARP Scan ไล่หา MAC บนวง /24 ผ่าน lwIP (ใช้เมื่อ UDP 20002 ไม่เจอ)
  bool discoverViaArpScan(String& matchedIp) {
    matchedIp = "";
    if (WiFi.status() != WL_CONNECTED || !hasTargetMac_) return false;

    IPAddress mask = WiFi.subnetMask();
    if (mask != IPAddress(255, 255, 255, 0)) {
      Serial.printf("TapoDiscovery(ARP): skip scan (subnet %s is not /24)\n", mask.toString().c_str());
      return false;
    }

    IPAddress localIp = WiFi.localIP();
    uint32_t localRaw = static_cast<uint32_t>(localIp);
    uint8_t selfHost = localIp[3];
    Serial.printf("TapoDiscovery(ARP): scanning %u.%u.%u.1-254 for MAC %s...\n",
                  localIp[0], localIp[1], localIp[2], tapo_disc::formatMac(targetMac_).c_str());

    // ยิงทีละชุดเล็ก (6 IP) เพื่อไม่ให้ ARP table ของ lwIP เต็ม (default ~10 ช่อง) และไม่ชน Watchdog
    static const int BATCH_SIZE = 6;
    ip4_addr_t batch[BATCH_SIZE];

    for (int host = 1; host <= 254; ) {
      if (WiFi.status() != WL_CONNECTED) return false;
      int count = 0;
      while (host <= 254 && count < BATCH_SIZE) {
        if (host != selfHost) {
          IPAddress candidate(localIp[0], localIp[1], localIp[2], (uint8_t)host);
          batch[count++].addr = static_cast<uint32_t>(candidate);
        }
        ++host;
      }
      if (count == 0) break;

      if (!sendArpBatch(localRaw, batch, count)) return false;
      delay(ARP_BATCH_WAIT_MS);
      esp_task_wdt_reset();

      uint32_t foundRaw = findTargetInArpBatch(localRaw, batch, count);
      if (foundRaw != 0) {
        matchedIp = IPAddress(foundRaw).toString();
        Serial.printf("TapoDiscovery(ARP): matched MAC %s at %s\n",
                      tapo_disc::formatMac(targetMac_).c_str(), matchedIp.c_str());
        return true;
      }
    }
    return false;
  }

private:
  static const uint16_t TDP_PORT = 20002;
  static const unsigned long UDP_LISTEN_MS = 1200;
  static const unsigned long UDP_SECOND_BURST_MS = 400;
  static const unsigned long ARP_BATCH_WAIT_MS = 50;
  static constexpr const char* NVS_NAMESPACE = "tapo";
  static constexpr const char* KEY_IP = "mister_ip";
  static constexpr const char* KEY_MAC = "mister_mac";

  static void sendUdpProbe(WiFiUDP& udp) {
    static const uint8_t TDP_QUERY[16] = {
      0x02, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x00,
      0x00, 0x00, 0x00, 0x00, 0x46, 0x3c, 0xb5, 0xd3
    };
    IPAddress globalBcast(255, 255, 255, 255);
    IPAddress subnetBcast = WiFi.broadcastIP();

    udp.beginPacket(globalBcast, TDP_PORT);
    udp.write(TDP_QUERY, sizeof(TDP_QUERY));
    udp.endPacket();

    if (subnetBcast != globalBcast && subnetBcast != IPAddress(0, 0, 0, 0)) {
      udp.beginPacket(subnetBcast, TDP_PORT);
      udp.write(TDP_QUERY, sizeof(TDP_QUERY));
      udp.endPacket();
    }
  }

  bool parseTdpPacket(const char* payloadAfterHeader, const String& remoteIp, const String& selfIp,
                      String& matchedIp, std::vector<String>& unverifiedCandidates) const {
    const char* jsonStart = strchr(payloadAfterHeader, '{');
    if (!jsonStart) return false;

    JsonDocument doc;
    if (deserializeJson(doc, jsonStart) != DeserializationError::Ok) return false;

    JsonObject res = doc["result"].as<JsonObject>();
    if (res.isNull()) return false;

    const char* respMac = res["mac"] | "";
    const char* respIp = res["ip"] | "";
    const char* model = res["device_model"] | "";
    const char* devType = res["device_type"] | "";

    String ip = (respIp[0] != '\0') ? String(respIp) : remoteIp;
    if (ip.length() == 0 || ip == "0.0.0.0" || ip == selfIp) return false;

    if (hasTargetMac_) {
      uint8_t parsedMac[6];
      if (!tapo_disc::parseMac(respMac, parsedMac) || memcmp(parsedMac, targetMac_, 6) != 0) return false;
      matchedIp = ip;
      Serial.printf("TapoDiscovery(UDP): matched MAC %s at %s (%s)\n",
                    tapo_disc::formatMac(parsedMac).c_str(), ip.c_str(), model);
      return true;
    }

    if (!tapo_disc::containsIgnoreCase(model, "P100") &&
        !tapo_disc::containsIgnoreCase(devType, "TAPOPLUG")) return false;
    for (const auto& c : unverifiedCandidates) {
      if (c == ip) return false;
    }
    unverifiedCandidates.push_back(ip);
    Serial.printf("TapoDiscovery(UDP): candidate %s (%s, MAC=%s)\n", ip.c_str(), model, respMac);
    return false;
  }

  // ต้องเรียกขณะถือ TAPO_LWIP_LOCK() อยู่เท่านั้น
  static struct netif* findStaNetifLocked(uint32_t localIpRaw) {
    for (struct netif* n = netif_list; n != nullptr; n = n->next) {
      if (netif_is_up(n) && ip4_addr_get_u32(netif_ip4_addr(n)) == localIpRaw) return n;
    }
    return nullptr;
  }

  static bool sendArpBatch(uint32_t localRaw, const ip4_addr_t* batch, int count) {
    TAPO_LWIP_LOCK();
    struct netif* staNetif = findStaNetifLocked(localRaw);
    if (!staNetif) { TAPO_LWIP_UNLOCK(); return false; }
    for (int i = 0; i < count; ++i) etharp_request(staNetif, &batch[i]);
    TAPO_LWIP_UNLOCK();
    return true;
  }

  uint32_t findTargetInArpBatch(uint32_t localRaw, const ip4_addr_t* batch, int count) const {
    uint32_t foundRaw = 0;
    TAPO_LWIP_LOCK();
    struct netif* staNetif = findStaNetifLocked(localRaw);
    if (staNetif) {
      for (int i = 0; i < count; ++i) {
        struct eth_addr* ethRet = nullptr;
        const ip4_addr_t* ipRet = nullptr;
        s8_t idx = etharp_find_addr(staNetif, &batch[i], &ethRet, &ipRet);
        if (idx >= 0 && ethRet && memcmp(ethRet->addr, targetMac_, 6) == 0) {
          foundRaw = batch[i].addr;
          break;
        }
      }
    }
    TAPO_LWIP_UNLOCK();
    return foundRaw;
  }

  uint8_t targetMac_[6] = {0};
  bool hasTargetMac_ = false;
  bool macLockedByConfig_ = false;
  String savedIp_;
  String savedMac_;
  String initialIp_;
};
