# QA Checklists, Test Plan & Report Templates

เอกสารประกอบสำหรับ [testing/SKILL.md](../SKILL.md) ใช้สำหรับวางแผนทดสอบและตรวจงานจริงหลัง Implement เสร็จแบบครบวงจร (Tech-Agnostic)

---

## 1. Risk-Based Test Plan Template (วางแผนก่อนลงมือตรวจ)

```markdown
### Test Plan: [ชื่อฟีเจอร์ / งานที่ Implement]
- **App Context & Roles:** [ประเภทแอป] | Roles ที่เกี่ยวข้อง: [Role A, Role B]
- **Changed Surface:** [Frontend / Backend / Database]
- **High-Risk Areas:** [จุดเสี่ยง เช่น คำนวณเงิน, สิทธิ์ข้าม Role, Transaction, Responsive]

| # | Layer | Scenario / Case | Expected Result | Method (Browser / API / DB / Auto Test) |
| --- | --- | --- | --- | --- |
| 1 | FE+Context | [Happy path + 6 Page States] | [ผลที่ต้องเห็นจริง] | [เครื่องมือตรวจ] |
| 2 | Backend | [Validation + Business rule + Cross-role AuthZ] | [Status code + Payload] | [เครื่องมือตรวจ] |
| 3 | Database | [Persistence + Rollback on failure] | [Row state ใน DB] | [เครื่องมือตรวจ] |
```

---

## 2. Detailed Multi-Layer QA Checklists

### A. Frontend Visual, UX & App Context Checklist
- [ ] **Zero AI-Slop & Icon Discipline:** ไม่มีไอคอนใส่พร่ำเพรื่อทุกหัวข้อ/การ์ด, ไม่มี `Sparkles`/เวทมนตร์กับสิ่งไม่ใช่ AI, ไม่มี Fake Status Dots, Badge ≤ 1 ชิ้น/Section, ไม่มี Gimmick Widgets และไม่มี Images of Text
- [ ] **Visual Craftsmanship & Border Hygiene:** ไม่มี Card ซ้อน Card (> 2 ชั้น), ไม่มีรอยบากการ์ดติดกัน `) (`, ไม่มีแถบสีชิดขอบตัดเฉียง, ไม่มี KPI พาสเทล 4 กล่องปลอม, ปุ่ม Primary เด่น 1 ปุ่มต่อโซน
- [ ] **Data Priority, Context-Aware Zero & Microcopy:** ข้อมูลจริงอยู่ Above-the-Fold พร้อม Timestamp, ค่า `0` ตรงบริบทโดเมน, ไม่ซ้อน Empty State, สิ่งกดไม่ได้ไม่หน้าตาเหมือนปุ่ม, ข้อความปุ่มตรง State (`เลือก` vs `เปลี่ยน`)
- [ ] **4-Tier Responsive Navigation & Collision (`< 768px` / `768–1023px` / `1024–1279px` / `≥ 1280px`):** รูปแบบบาร์ตรง Context × Device Matrix (Public Top Bar / B2C Floating Pill / Operational Nav Rail `72–80px`), ไม่มี Bottom Bar เต็มจอบน `≥ 768px`, ไม่มี Dual Hamburger ซ้ำซ้อน, Auth นอกแถบล่าง, เป้ากด ≥ `44×44px`, มี Safe-Area + `padding-bottom ~96px` ไม่ชน Keyboard/Cookie/Toast/FAB, ป้ายภาษาไทยไม่หักบรรทัด (`white-space: nowrap`), Tablet ใช้ Multi-Column Grid, Overlay ทึบไม่ทะลุ, Text-over-Image มี Dark Scrim ผ่าน WCAG AA
- [ ] **Typography & Thai Script:** ภาษาไทยแสดงครบไม่ตัดสระบน-ล่าง, ตัวเลข/เงิน/วันที่ใช้ `tabular-nums` และจัดชิดขวาในตาราง
- [ ] **App Context & User Journey:** ตอบ 3 คำถามแกนกลางชัดเจน, ไม่มี Dead-End Page, กด Back/Refresh/URL Deep-Link แล้วยังอยู่บริบทเดิม, คำศัพท์ตรงกันทุกหน้า, Confirmation Modal & Sidebar/Hamburger เปิด-ปิดไม่ค้าง
- [ ] **6 Page States & 7 Interactive States:** ทดสอบ `Ideal`, `Loading`, `Empty` (First-time & Zero search), `Error`, `Partial/Offline`, `Restricted` และ Hover/Focus/Disabled/Validation
- [ ] **Runtime Hygiene:** Browser Console ปลอด Error/Warning ร้ายแรง และไม่มี Network Request ที่ Failed แบบเงียบๆ

### B. Backend Correctness & API Contract Checklist
- [ ] **Business Logic Accuracy:** ค่าคำนวณ เงื่อนไขส่วนลด/ภาษี และ State Machine transitions ถูกต้องตามสเปก
- [ ] **Boundary & Concurrency:** ทดสอบค่า 0, ค่าติดลบ, ค่าสูงสุด, และยิง Request ซ้ำ/พร้อมกันไม่เกิด Double Action หรือข้อมูลติดลบ
- [ ] **Input Validation & Error Contract:** Payload ผิดประเภท/ขาดฟิลด์/ค่าเกินขอบเขต ถูกปฏิเสธด้วย 4xx พร้อมข้อความเข้าใจง่าย และ **ไม่รั่ว Stack Trace / DB Schema / Secret**
- [ ] **AuthN / AuthZ & Cross-Role Isolation:** Token หมดอายุ/ไม่มี Token ได้ 401; ผู้ใช้ Role ต่ำหรือคนละเจ้าของข้อมูลเข้าถึง Endpoint/Resource ไม่ได้ (403)
- [ ] **Resilience & Health:** Endpoint ตรวจสอบสถานะระบบทำงานถูกต้อง และจัดการ Timeout เมื่อ Downstream ล่มได้

### C. Database & Data Integrity Checklist
- [ ] **Constraints & Migrations:** Foreign Key, Unique, NOT NULL และ Index ครบถ้วน; Migration รันได้จริงไม่ทำข้อมูลเดิมพัง
- [ ] **Atomic Transaction & Rollback:** เมื่อ Step หลังพังกลาง Transaction ข้อมูลใน Step ก่อนหน้าถูก Rollback 100%
- [ ] **Persistence Fidelity:** บันทึกข้อมูลภาษาไทย อักขระพิเศษ ทศนิยม และ Timestamp ลง DB แล้วอ่านกลับมาแสดงที่ UI ได้ตรงกัน 100%
- [ ] **Query Safety & Efficiency:** ใช้ Parameterized Queries ทั้งหมด ไม่มี String Interpolation ใน Query และไม่มี N+1 Query ร้ายแรงใน List Endpoint

---

## 3. Standard Defect Report & Executive QA Summary

### Defect Report (ใช้ภายในเมื่อพบ P0–P2 เพื่อแก้ให้จบก่อนส่ง)
- **Severity:** `[P0 | P1 | P2]` — **Layer:** `[Frontend/UX | Backend | Database]`
- **Steps to Reproduce:** ขั้นตอนที่ทำให้เกิดปัญหา
- **Expected vs Actual:** สิ่งที่ควรเป็น เทียบกับ สิ่งที่เกิดขึ้นจริง (แนบ Error/Screenshot/Response)
- **Root Cause & Fix Verification:** สาเหตุ + ผลหลัง Re-test

### Executive QA Summary (แสดงท้ายคำตอบให้ผู้ใช้แบบกระชับ)

```markdown
### QA Verification Summary
- **Frontend / UX & App Context:** [สรุปผลตรวจภาพรวม, Flow, 6 States, Responsive — ระบุสิ่งที่ตรวจจริง]
- **Backend & Security:** [สรุปผลตรวจ Business Logic, Validation, AuthZ/Cross-Role]
- **Database Integrity:** [สรุปผลตรวจ Constraints, Transactions, Persistence]
- **Automated Tests:** [คำสั่งที่รันและผลลัพธ์จริง เช่น X/X passed]
- **Fixed Issues:** [บั๊กที่พบและแก้ไขเรียบร้อยก่อนส่งมอบ (ถ้ามี)]
- **Unverified Limits:** [ระบุเฉพาะส่วนที่ตรวจไม่ได้เนื่องจากข้อจำกัด Environment (ถ้ามี)]
```
