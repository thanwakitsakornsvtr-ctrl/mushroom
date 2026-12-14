# Test Plan, Defect Log & Executive QA Report Templates (`testing/assets/`)

ชุดเทมเพลตพร้อมใช้สำหรับสกิล [testing/SKILL.md](../SKILL.md)

---

## 1. Risk-Based Test Plan Template
```markdown
## Test Plan: [ชื่อฟีเจอร์ / ระบบ]
- **App Context & Roles:** [...]
- **API Contract Reference:** `api-contract/[module]/README.md` (ถ้ามี)
- **Changed Layers:** `[Frontend | Backend | Database]`

| ID | Layer | Case Type (`Happy/Boundary/Negative/Cross-Role`) | Scenario | Expected Outcome | Actual / Status |
| --- | --- | --- | --- | --- | --- |
| T1 | FE+Context | Happy | [Flow หลัก + Desktop/Mobile] | [ผ่าน 6 States & Anti-AI Gate] | [ ] |
| T2 | Backend | Negative | [AuthZ ข้าม Role / Payload ผิด] | [403/400 ตาม api-contract] | [ ] |
| T3 | Database | Integrity | [Transaction fail กลางคัน] | [Rollback 100% ไม่มี Partial] | [ ] |
```

---

## 2. Defect Log Template (`P0`–`P3`)
```markdown
- **[P0/P1/P2/P3]** `[Layer]` — **อาการ:** [...] | **วิธีทำซ้ำ:** [...] | **สาเหตุและผลหลังแก้:** [...]
```

---

## 3. Executive QA Summary Template
```markdown
### QA Verification Summary
- **Frontend / UX & App Context:** [ผลตรวจ Render, Responsive, 6 States, Flow & Context]
- **Backend & API Contract:** [ผลตรวจ Logic, Validation, AuthZ ข้าม Role และความตรงกับ api-contract/]
- **Database Integrity:** [ผลตรวจ Schema, Constraints, Atomic Rollback และ Persistence]
- **Automated Tests:** [คำสั่งที่รันจริง และจำนวนผ่าน/ทั้งหมด]
- **Fixed Issues:** [รายการบั๊กที่พบและแก้ไขจนผ่าน Re-test]
- **Unverified Limits:** [ระบุเฉพาะส่วนที่ตรวจไม่ได้เนื่องจากข้อจำกัด Environment]
```
