# Page Flow & App Context Starter Kit (`frontend-design/assets/`)

ชุดเทมเพลตพร้อมคัดลอกใช้ก่อนเริ่มออกแบบ UI หรือเขียนโค้ด เพื่อให้ครบทั้ง App Context, Role 7 มิติ, Sitemap, Page Flow และ 6 Page States

---

## 1. App Context & Auto Visual Profile Sheet
```markdown
- **ชื่อระบบ / ฟีเจอร์:** [...]
- **ประเภท App Context:** `[Internal Enterprise | High-Stakes | SaaS Workspace | Consumer Web]`
- **Auto Visual Profile:** `[Profile A: Precision Production | Profile B: Editorial & Consumer]`
- **3 คำถามแกนกลาง:**
  1. ผู้ใช้เข้ามาเพื่ออะไร (User Intent & Goal): [...]
  2. ผู้ใช้ต้องการข้อมูลอะไร (Information Need): [...]
  3. ผู้ใช้ควรทำสิ่งใดต่อไป (Next Logical Action): [...]
```

---

## 2. 7-Dimension Role Matrix Template
| Role | Goals | Core Tasks (Freq/Crit) | Context (Device/Env) | Mental Model | Tech Skill | Pain Points |
| --- | --- | --- | --- | --- | --- | --- |
| `[Role A]` | [...] | [...] | [...] | [...] | [...] | [...] |

---

## 3. Page Flow & 6 Page States Spec Card
```markdown
### Page / Flow: `[ชื่อหน้าจอ]`
- **Entry Points:** [...]
- **Flow Pattern:** `[Single-Page | Multi-Step Wizard | Drawer / Modal]`
- **URL / Deep-Link State:** `[เช่น ?tab=...&q=...&page=...]`
- **Role Guard & Unsaved Changes:** `[สิทธิ์ที่เข้าได้ / Redirect เมื่อ 401-403 / เตือนก่อนปิด]`
- **Post-Action Destination:** `[หลัง Save/Delete สำเร็จไปหน้าใด]`

### 6 Page States
- **Ideal:** [...]
- **Loading:** [Initial Skeleton / Button Pending Lock]
- **Empty:** [(ก) First-Time Empty + Primary CTA / (ข) Zero Search Results + Reset]
- **Error:** [Recoverable Retry + Keep Form Data / Fatal Fallback]
- **Partial / Offline:** [แสดงส่วนที่โหลดได้ + Stale Timestamp + Retry]
- **Restricted:** [เหตุผล + ซ่อน/Disable Action + ทางออก]
```
