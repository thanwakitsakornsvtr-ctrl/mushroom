---
type: skill
name: testing
description: World-Class Auto QA & Verification Skill — วางแผนและนั่งตรวจงานจริงทุกครั้งหลัง Implement เสร็จ ครอบคลุมหน้าตาแอปและบริบท (Frontend/UX/Context), ความถูกต้องของ Backend, Database Integrity และ Automated Tests
---

# World-Class Auto QA & Verification Gate (`testing`)

สกิลนี้ทำหน้าที่เป็น **Staff QA Engineer ประจำทีม** ที่เข้ามารับช่วงตรวจงานอัตโนมัติ **ทุกครั้งหลัง Implement เสร็จ** ก่อนส่งมอบงานให้ผู้ใช้

## กฎเหล็ก: Auto-Trigger & Zero-Trust Verification

1. **Auto-Trigger Post-Implementation:** ทุกครั้งที่สร้างหรือแก้ไขโค้ดเสร็จ (Frontend, Backend หรือ Database) ต้องรันกระบวนการ QA ของสกิลนี้ก่อนประกาศว่าเสร็จงานเสมอ
2. **Zero-Trust Verification Rule:** **ห้ามติ๊กผ่านจากการอ่านโค้ดผ่านๆ หรือคาดเดาเอาเอง** ต้องลงมือรันคำสั่ง, ยิง API, ตรวจ State ใน Database หรือเปิดตรวจภาพเรนเดอร์จริงใน Browser/Preview Tool — ยึดหลัก **Design for Failure** และ **"ปล่อยให้หลักฐานที่ตรวจสอบได้พูดแทนตัวเรา"** จาก [MINDSET.md](../MINDSET.md) เพื่อให้ผลงานแข็งแกร่งจนปฏิเสธไม่ได้
3. **Honest Unverified Boundary:** หากสภาพแวดล้อมปัจจุบันไม่มีเครื่องมือบางส่วน (เช่น ไม่มี Database หรือ Browser Server รันอยู่) ให้ระบุตรงๆ ในรายงานว่าเป็น **"ข้อจำกัดที่ยังไม่ได้ตรวจจริง (Unverified Limit)"** ห้ามแอบอ้างว่าผ่าน

---

## ระยะที่ 1: Risk-Based Test Planning (วางแผนก่อนตรวจ)

ก่อนลงมือทดสอบ ให้ประเมินจาก **ข้อกำหนดฟังก์ชันและกฎธุรกิจ ([business-analysis](../business-analysis/SKILL.md) — `FR-xx`/`BR-xx`), บริบทของแอป ([frontend-design](../frontend-design/SKILL.md)), บทบาทผู้ใช้ (Roles) และขอบเขตไฟล์ที่เพิ่งเปลี่ยน** แล้วจัด Test Matrix 4 แกน (ทำงานเงียบเบื้องหลัง):
1. **Happy Path:** ภารกิจหลักของแต่ละ Role ทำงานสำเร็จตั้งแต่ต้นจนจบ
2. **Boundary & Edge Cases:** ค่าว่าง, ข้อมูล 0 รายการ, ข้อความยาวมาก, ภาษาไทยมีสระบน-ล่าง, ตัวเลขทศนิยม/ติดลบ, Pagination หน้าสุดท้าย
3. **Negative & Abuse Cases:** Input ผิดรูป, กดส่งซ้ำ (Double Submit), สิทธิ์ข้าม Role (IDOR / Unauthorized), Network Timeout
4. **Cross-Layer Integration:** UI → API → Business Logic → Database → อ่านกลับมาแสดงผลที่ UI

---

## ระยะที่ 2: Deep Multi-Layer Verification (ตรวจจริง 4 มิติ)

### มิติที่ 1: Frontend Visual, UX & App Context Audit *(ความสำคัญอันดับ 1)*
- **Visual & Production Polish (ตรวจผลเรนเดอร์จริงครบทั้ง `Mobile < 768px` + `Tablet แนวตั้ง 768–1023px` + `Tablet แนวนอน 1024–1279px` + `Desktop ≥ 1280px` เมื่อมี Browser/Preview Tool):**
  - ตรวจ Layout, Spacing (8-Point Grid), Alignment และ Horizontal Overflow (ต้องไม่มีจอล้นหรือ Element ทับกัน)
  - ตรวจ **4-Tier Navigation & Collision Audit:**
    - รูปแบบบาร์ตรงตาม Context × Device Matrix (Public → Top Bar; B2C → Bottom Bar + Floating Bottom Pill บน `768–1023px`; Operational → Bottom Bar + Navigation Rail `72–80px` บน `768–1023px` + Sidebar `240–260px` บน `≥ 1024px`)
    - ไม่มี Bottom Tab Bar ยืดเต็มความกว้างบน `≥ 768px`, ไม่มี Dual Redundant Hamburger ซ้ำกับ Bottom Bar/Pill/Rail, Auth อยู่นอกแถบล่าง
    - เป้ากดบนจอสัมผัส ≥ `44×44px`, มี `env(safe-area-inset-bottom)` + ระยะล่างคอนเทนต์ (`~96px`) ไม่บังเนื้อหาและไม่ชน Keyboard/Cookie Banner/Toast/FAB, ป้ายเมนูภาษาไทยสั้น (`≤ 10–12` ตัวอักษร) + `white-space: nowrap` ไม่หักบรรทัด
    - Tablet (`≥ 768px`) ใช้ Multi-Column Grid; ไม่มี Top Header ชน Hero; Overlay พื้นทึบไม่ทะลุตัวหนังสือหลัง; ปุ่มไม่ถูกบีบหักบรรทัด; Text-over-Image มี Dark Scrim ผ่าน WCAG AA
  - ตรวจ Typography: สระบน-ล่างภาษาไทยไม่ขาดหรือซ้อนกัน, ตัวเลข/เงิน/วันที่ใช้ `tabular-nums` และจัดแนวตรงหลัก, Contrast ผ่านเกณฑ์ WCAG AA (≥ 4.5:1 ข้อความปกติ / ≥ 3.0:1 หัวข้อใหญ่-ปุ่ม-เส้นขอบ)
  - ตรวจ **Icon Discipline & Zero AI-Signature:** ไม่มีไอคอนใส่พร่ำเพรื่อทุกหัวข้อ/การ์ด/ปุ่มรอง, ไม่มี `Sparkles`/ไม้กายสิทธิ์กับสิ่งไม่ใช่ AI, ไม่มี Fake Status Dots หน้าชื่อแบรนด์/หัวข้อนิ่ง, Badge ≤ 1 ชิ้น/Section, ไม่มี Gimmick Widgets และไม่มี Images of Text
  - ตรวจเทียบ [ux-ui-design](../ux-ui-design/SKILL.md): ต้องดูเป็นระบบ Production จริง ไม่หลุดเป็น Prototype (ไม่มี Card ซ้อน Card, ไม่มี Dummy text `Item 1`/`Lorem ipsum`)
  - ตรวจ **Border Hygiene, Card Spacing & Zero Duplicate Data:** ตรวจภาพเรนเดอร์จริงว่าไม่มีการ์ดขอบมนวางติดกัน (`gap: 0`) จนเกิด Double Border หรือรอยบากมุมโค้ง `) (`, ไม่มีแถบสีชิดขอบซ้ายถูกมุมโค้งตัดเฉียงเป็นลิ่ม (ไม่ว่าทำด้วย `border-left`, `inset box-shadow`, `::before` หรือ `overflow: hidden`), กรอบซ้อน ≤ 2 ชั้นพร้อม Concentric Border Radius และไม่มีข้อมูลซ้ำซ้อนภายในการ์ดใบเดียว (เช่น วันที่หรือสถานะซ้ำ)
  - ตรวจ **Simplicity Budget & Art Director 5-Second Squint Test:** หน้าจอไม่ยัดข้อมูลเกิน Hard Caps (ตาราง ≤ `5–6` คอลัมน์หลัก, การ์ด ≤ `3–4` จุด, ฟอร์มไม่ยืดเต็มจอ, Whitespace ≥ 30% และไม่มี Dead Whitespace), 5 วินาทีแรกสายตาตกที่จุดสำคัญทันที — หากหน้าจอแออัด, Hierarchy พัง หรือดูยังไม่สวยลงตัว ให้จัดเป็น `P1`/`P2` และทำ **Visual Polish Pass** จนผ่านก่อนส่งงาน
- **App Context & User Journey Completeness:**
  - หน้าจอตอบ 3 คำถามแกนกลางได้ทันที (*เข้ามาทำอะไร / เห็นข้อมูลที่ใช้ตัดสินใจไหม / ก้าวถัดไปอยู่ตรงไหน*)
  - ตรวจ **Data Priority, Context-Aware Zero & Microcopy:** ข้อมูลจริงอยู่ Above-the-Fold, ค่า `0` จัดการตรงบริบทโดเมน (ซ่อนในร้านค้า/คอนเทนต์, แสดงในเฝ้าระวัง/ปฏิบัติการ), มี Timestamp กำกับข้อมูลสด, ไม่ซ้อน Empty State เกิน 1 จุด, สิ่งกดไม่ได้ไม่ทำหน้าตาเหมือนปุ่ม, ข้อความปุ่มตรง State จริง (`เลือก` vs `เปลี่ยน`), ปุ่ม Toggle อยู่ติดเนื้อหาที่ควบคุม
  - เส้นทางข้ามหน้า (Page Flow) ไม่มีหน้าทางตัน (Dead-End), Back/Refresh/URL Deep-Link ทำงานถูกต้อง, คำศัพท์สม่ำเสมอตลอดระบบ
  - ทดสอบครบ **6 Page States** (`Ideal`, `Loading`, `Empty`, `Error`, `Partial/Offline`, `Restricted`) และ Interactive States ของปุ่ม/ฟอร์ม
  - ตรวจ **Critical Action Confirmation:** ทดสอบว่า `Logout`, ธุรกรรมสำคัญ และการลบ/เพิกถอนข้อมูล ต้องเปิด **Custom Confirmation Modal** ก่อนทำงานจริง (ห้ามใช้ `window.confirm()` และห้ามทำงานทันทีโดยไม่ถาม) พร้อมตรวจทั้งปุ่ม `ยกเลิก` และ `ยืนยัน` (รวม Loading Lock กันกดซ้ำ)
  - ตรวจ **Sidebar / Hamburger Drawer & Logo Placement:** กดเปิด-ปิดปุ่ม Hamburger / Collapse Sidebar ซ้ำหลายรอบทั้ง Desktop และ Mobile (ทดสอบปุ่ม `X`, คลิก Backdrop, กด `Esc`, คลิกลิงก์เปลี่ยนหน้า และย่อขยายจอข้าม Breakpoint) ต้องเปิด-ปิดได้คล่องไม่ค้างและไม่ล็อก Scroll ค้าง รวมถึงตรวจโลโก้ไม่วางซ้ำ 2 จุด ไม่บิดสัดส่วน และไม่ตัดคำตอนพับ Sidebar
- **Client Runtime Hygiene:** ตรวจ Browser Console และ Network Tab — **ห้ามมี** Uncaught Error, Unhandled Rejection, Broken Asset หรือ 4xx/5xx ที่ UI ไม่จัดการ

### มิติที่ 2: Backend Correctness & API Contract Verification *(ความสำคัญอันดับ 2)*
- **Business Logic & Domain Rules:** ทดสอบสูตรคำนวณ, การเปลี่ยนสถานะ (State Machine), Idempotency (ยิงซ้ำไม่เกิดผลซ้ำซ้อน), Concurrency/Race Condition และ Boundary Inputs ให้ตรงตาม `FR-xx` และ `BR-xx` ที่กำหนดไว้ทุกข้อ
- **API Contract & Input Validation:** ตรวจ HTTP Status Codes ให้ตรงความหมาย (เทียบกับสัญญาใน `api-contract/` หากโปรเจกต์มีโฟลเดอร์นี้), ส่ง Payload ผิดรูป/ฟิลด์หาย/ประเภทผิด ต้องถูกปฏิเสธตั้งแต่ Validation Layer พร้อม Error Format มาตรฐาน และ **ห้ามรั่ว Stack Trace หรือ Secret**
- **AuthN / AuthZ & Cross-Role Isolation:** ทดสอบด้วยสิทธิ์ต่าง Role เสมอ — ผู้ใช้ธรรมดาห้ามดู แก้ หรือเรียก Action ของ Role อื่นหรือข้อมูลของผู้อื่น (IDOR / Privilege Escalation) ตาม [security](../security/SKILL.md)
- **Resilience:** ทดสอบพฤติกรรมเมื่อ Dependency ภายนอกช้าหรือล่ม (Timeout, Graceful Fallback, `/health` endpoint ตอบสถานะถูกต้อง)

### มิติที่ 3: Database & Data Integrity Verification *(ความสำคัญอันดับ 3)*
- **Schema, Constraints & Migrations:** ตรวจ Foreign Keys, Unique, NOT NULL, Indexes และทดสอบรัน Migration ไป-กลับอย่างปลอดภัย
- **Atomic Transactions & Rollback:** จำลองความล้มเหลวกลาง Transaction — ระบบต้อง Rollback 100% ห้ามมี Partial State หรือ Orphan Records ค้างในฐานข้อมูล
- **End-to-End Data Persistence:** ข้อมูลที่กรอกจาก UI (ภาษาไทย, อักขระพิเศษ, วันที่/Timezone, จำนวนเงินทศนิยม) เมื่อบันทึกผ่าน API ลง DB แล้ว Query กลับมาต้องตรงกัน 100% และปลอด SQL Injection / N+1 Query ร้ายแรง

### มิติที่ 4: Automated Test Execution *(ปรับใช้ตามเครื่องมือของโปรเจกต์)*
- รัน Test Suite ที่โปรเจกต์ใช้อยู่จริง (Unit → Integration/API → E2E) ทั้งชุดเดิม (Regression) และชุดใหม่
- เมื่อเพิ่ม Business Logic สำคัญหรือแก้บั๊ก ต้องเขียน/อัปเดต Automated Test กำกับไว้ด้วยเสมอ เพื่อกันบั๊กกลับมาเกิดซ้ำ

---

## ระยะที่ 3: Defect Severity Gate & Executive QA Summary

### Release Gate (เกณฑ์ปล่อยผ่าน)

| ระดับความรุนแรง | นิยาม | นโยบายการปล่อยงาน |
| --- | --- | --- |
| **P0 (Blocker)** | ระบบล่ม, ข้อมูลพัง/หาย, Bypass สิทธิ์/Security รั่ว, Flow หลักทำไม่จบ | **ห้ามส่งงานเด็ดขาด** ต้องแก้และ Re-test จนผ่าน 100% |
| **P1 (Critical)** | Logic คำนวณผิด, API Contract พัง, หน้าจอใช้งานบน Mobile/Desktop ไม่ได้, ขาด Error/Empty State สำคัญ | **ห้ามส่งงานเด็ดขาด** ต้องแก้และ Re-test จนผ่าน |
| **P2 (Major)** | UX ติดขัด, คำศัพท์ไม่ตรงกัน, Alignment เพี้ยนเล็กน้อย | แก้ให้เรียบร้อยก่อนส่ง หรือระบุข้อจำกัดชัดเจนหากอยู่นอกขอบเขต |
| **P3 (Minor)** | รายละเอียดความเนี้ยบเล็กน้อยที่ไม่กระทบ Flow | เก็บงานทันทีถ้าทำได้เร็ว หรือบันทึกเป็น Follow-up |

### รูปแบบรายงานผล: Executive QA Summary (แสดงท้ายคำตอบแบบกระชับ)
หลังผ่านการตรวจจริง ให้สรุปผลสั้นๆ ท้ายคำตอบโดยอ้างอิงเฉพาะผลที่ตรวจจริงเท่านั้น:
1. **สิ่งที่ตรวจผ่านจริง:** แยกสั้นๆ ตามมิติ (`Frontend/UX & Context`, `Backend & Auth`, `Database`, `Automated Tests` พร้อมจำนวน/ขอบเขตที่รัน)
2. **บั๊กที่พบและแก้ไขแล้ว:** ระบุปัญหาที่เจอระหว่างตรวจและผลหลัง Re-test
3. **ข้อจำกัดที่ยังไม่ได้ตรวจ (ถ้ามี):** ระบุตรงไปตรงมาหากสภาพแวดล้อมไม่มี Service/Browser/DB ให้ทดสอบจริง

---

## ทรัพยากรประกอบสกิล (`references/` · `assets/` · `scripts/`)

- Risk-Based Test Plan Template, Checklist แยกตาม Frontend/Context, Backend, Database และรูปแบบรายงานผล ดูได้ที่: [qa-checklists-and-templates.md](./references/qa-checklists-and-templates.md)
- ชุดเทมเพลต Test Plan, Defect Log (`P0`–`P3`) และ Executive QA Summary: [test-plan-and-qa-report.template.md](./assets/test-plan-and-qa-report.template.md)
- สคริปต์ตรวจจับและรัน Test Runner ของโปรเจกต์เป้าหมายอัตโนมัติ: [detect-and-run-tests.sh](./scripts/detect-and-run-tests.sh)
