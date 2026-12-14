# Production Patterns & Semantic Token Architecture (Tech-Agnostic)

เอกสารฉบับนี้เป็น Blueprint สำเร็จรูปสำหรับ [ux-ui-design/SKILL.md](../SKILL.md) เพื่อให้ AI ประกอบหน้าจอระดับ Production ได้ทันทีกับทุกเทคโนโลยีโดยไม่ต้องเดา และ **ไม่ล็อกสี Default ตายตัว**

---

## 1. Semantic Color Calibration Guide & CSS Variable Contract

> **กฎการสร้างจานสี:** ห้าม Copy ค่าสีตายตัวจากโปรเจกต์หนึ่งไปใช้อีกโปรเจกต์หนึ่งโดยไม่ดูบริบท ให้สกัดค่าสีหลักจาก **โดเมนของแอป / Brand Identity / ไฟล์ธีมเดิมของโปรเจกต์** แล้วตั้งค่าผ่าน Semantic Design Variables ตามหลักการเทียบค่าความสว่าง (Luminance Calibration) ด้านล่าง

### 1.1 หลักการ Calibrate สีให้ดูเป็นระบบจริง (Production Calibration)
1. **Surface Luminance Step (2–4% Rule):** พื้นหลัง Canvas (`--bg-canvas`), พื้นผิวหลัก (`--bg-surface`), และพื้นผิวย่อย (`--bg-inset`) ควรมีระดับความสว่างต่างกันเพียง **2–4%** และตัดเส้นแบ่งด้วย `--border-subtle` (`1px`) แทนการใช้สีตัดกันรุนแรงหรือเงาฟุ้ง
2. **Tinted Neutrals (ลดความกระด้าง):** สีเทาของพื้นหลังและเส้นขอบควรเจือสีโทนอุ่นหรือเย็น (Saturation ~2–6%) ให้เข้ากับ `--accent-primary` ของแบรนด์ แทนการใช้สีเทาบริสุทธิ์ที่ดูแบนเหมือน Wireframe
3. **Subtle Semantic Badges (ป้ายสถานะแบบไม่แปร๋น):** ห้ามใช้สีพื้นทึบสดกับข้อความสีขาวบนตารางข้อมูล ให้ใช้โครงสร้าง `พื้นหลังโปร่งแสง/อ่อนมาก (8–12% ของสีสถานะ) + ขอบ hairline สีสถานะจาง + จุด Status Dot 6px + ข้อความสีเข้มที่อ่านชัด (Contrast ≥ 4.5:1)`
4. **WCAG AA Guardrail:** `--text-primary` และ `--text-secondary` บน `--bg-canvas` / `--bg-surface` ต้องมี Contrast ≥ `4.5:1` เสมอ

### 1.2 CSS Variables Contract (เติมค่าตามโดเมนและแบรนด์ของโปรเจกต์)

```css
:root {
  /* 1. Canvas & Surfaces (60% + Surface Layering) */
  --bg-canvas: /* Base workspace canvas derived from domain/brand polarity */;
  --bg-surface: /* Elevated primary panel/card/table surface */;
  --bg-inset: /* Recessed input, search bar, subtle hover & well surface */;

  /* 2. Hairline Borders & Dividers */
  --border-subtle: /* 1px crisp structural divider */;
  --border-strong: /* Hover border, focused outline base, active tab indicator */;

  /* 3. Typography Hierarchy (WCAG AA calibrated) */
  --text-primary: /* High-contrast heading & primary data (not harsh pure black on light) */;
  --text-secondary: /* Supporting metadata, table headers, form labels */;
  --text-muted: /* Placeholder, disabled hint, subtle timestamp */;

  /* 4. Single Primary Accent (10% quota) */
  --accent-primary: /* Brand/domain primary CTA & active navigation state */;
  --accent-hover: /* Calibrated hover step (8-10% darker/lighter) */;
  --accent-subtle: /* Soft tinted surface for active nav item or selected row */;
  --accent-foreground: /* High-contrast text on --accent-primary */;

  /* 5. Calibrated Semantic Signals */
  --status-success: /* Positive / Verified / Active */;
  --status-success-subtle: /* Soft tint for success badge background */;
  --status-warning: /* Pending / Attention required */;
  --status-warning-subtle: /* Soft tint for warning badge background */;
  --status-danger: /* Destructive / Error / Critical */;
  --status-danger-subtle: /* Soft tint for error badge background */;
  --status-info: /* Neutral informational callout */;
  --status-info-subtle: /* Soft tint for info badge background */;
}

[data-theme="dark"] {
  /* Remap all semantic tokens above preserving 2-4% surface step & WCAG AA contrast */
}
```

### 1.3 Color Harmony & Taste Guardrails (สูตรคุมรสนิยมสีโดยไม่ล็อกสี Default)

| บุคลิกโดเมน (Domain Mood) | แนวทางจานสีที่กลมกลืน (Harmonized Direction) |
| --- | --- |
| **Enterprise / Finance / Legal / Ops** | Neutral อมเย็นจางๆ + Accent โทนลึกและสุขุม (Saturation ปานกลาง ไม่แปร๋น) ให้ความรู้สึกมั่นคงและแม่นยำ |
| **Healthcare / Education / Civic** | Warm Off-White Canvas + Accent โทนธรรมชาติที่นุ่มนวล ลดความตึงเครียดทางสายตา |
| **Creative / Commerce / Consumer** | Canvas สะอาดโปร่ง + 1 Crisp Brand Accent ที่เด่นชัดโดยปล่อยพื้นที่รอบข้างให้สงบ |

**ข้อห้าม "กับดักสีที่ทำให้หน้าตาไม่สวย":**
- **ห้าม** ใช้สีดำสนิท 100% บนพื้นหลังขาวจ้า 100% (ลดความกระด้างด้วย Deep Charcoal บน Off-White อ่อนๆ ตาม Surface Step 2–4%)
- **ห้าม** ใช้เส้นขอบสีเทาเข้มจนหน้าตาเหมือนตาราง Excel หรือ Wireframe โบราณ — ขอบ `--border-subtle` ต้องบางและนุ่มตา
- **ห้าม** ใส่สีสถานะสดหลายจุดเต็มตาราง (ใช้ Subtle Badge ตามข้อ 1.1 ข้อ 3) และห้ามใช้ Accent เด่นเกิน 1 สีต่อหน้าจอ

---

## 2. Concrete Scale Tokens (Profile A vs Profile B)

### 2.1 Radius Scale (ความโค้งตามสัดส่วนชิ้นส่วน)

| Token | Profile A (`Precision Production`) | Profile B (`Editorial & Showcase`) | การใช้งาน |
| --- | --- | --- | --- |
| `--radius-xs` | `4px` | `6px` | Checkbox, Tag เล็ก, Code chip, Table inner badge |
| `--radius-sm` | `6px` | `8–10px` | Button, Input, Select, Dropdown item, Table row focus |
| `--radius-md` | `8–10px` | `14–16px` | Metric strip, Toolbar container, Alert banner |
| `--radius-lg` | `12px` | `18–20px` | Main Panel, Card, Modal, Drawer |
| `--radius-full` | `9999px` | `9999px` | Profile A: เฉพาะ Avatar, Status dot, Tag เล็ก / Profile B: CTA & Pill badges |

### 2.2 Shadow Scale (ความลึกแบบประณีต)
- **`shadow-none` (Default ใน Profile A):** Cards และ Panels ใช้ `--border-subtle` (`1px solid`) เป็นตัวแยกชั้น
- **`shadow-xs`:** ใช้เฉพาะปุ่มหรือ Input สำคัญ (`0 1px 2px` เบามาก)
- **`shadow-popover`:** สำหรับ Dropdown, Combobox, Tooltip (`1px border + soft 2-layer shadow`)
- **`shadow-modal`:** สำหรับ Modal, Command Palette (`Cmd+K`), Slide-over Drawer (แยกจาก Backdrop ชัดเจน)

### 2.3 Typography Scale (Production Calibration & Thai Script Safety)
- **Page Title:** `20px–24px`, `font-weight: 600`, `letter-spacing: -0.02em`, `line-height: 1.35` (ภาษาไทย)
- **Section Heading:** `16px`, `font-weight: 600`, `letter-spacing: -0.01em`, `line-height: 1.45`
- **Body / Form Input (Profile A):** `14px`, `font-weight: 400`, `line-height: 1.55–1.6` *(ป้องกันสระบน-ล่างภาษาไทยซ้อนหรือถูกตัด)*
- **Table Cell / Toolbar Control:** `13px–14px`, ตัวเลข/เงิน/รหัส/วันที่ต้องใส่ `font-variant-numeric: tabular-nums`
- **Table Header / Overline / Micro Label:** `12px`, `font-weight: 500`, สี `--text-secondary`

### 2.4 Layout Proportion, 3-Tier Spacing & Simplicity Hard Caps
- **Whitespace Ratio:** รักษาพื้นที่ว่างอย่างน้อย `30–40%` ของมุมมองเพื่อให้สายตาพักและเกิด Hierarchy
- **Content Width Caps:** หน้าฟอร์ม, ตั้งค่า, หรือหน้าอ่านเนื้อหา ต้องคุม `max-width: 600px–760px` (ห้ามยืดช่องกรอกเต็มจอ `1280px`!)
- **3-Tier Spacing Hierarchy:** แยกความห่างชัดเจน: **Tier 1 (`4–8px`)** ภายในชิ้นเดียวกัน (Label↔Input, Icon↔Text) | **Tier 2 (`16px`)** ระหว่างองค์ประกอบในกลุ่ม | **Tier 3 (`32–48px`)** ระหว่าง Section ต่างเรื่อง

| องค์ประกอบ | เพดานสูงสุด (Hard Cap) | วิธีจัดการเมื่อข้อมูลมีมากกว่านี้ |
| --- | --- | --- |
| **Page Sections** | ≤ `2–3` โซนหลัก/หน้า | ย้ายส่วนรองไป Tab อื่นหรือหน้าถัดไป |
| **Table Columns** | ≤ `5–6` คอลัมน์/ตาราง | ซ่อนฟิลด์ละเอียดไว้ใน **Detail Drawer** เมื่อคลิกแถว |
| **Card Data Points** | ≤ `3–4` จุด/การ์ด | ตัด Meta รองออกหรือเปิดดูต่อใน Drawer/Modal |
| **Visible Filters** | ≤ `2–3` ตัวกรองนอก | รวมตัวกรองเพิ่มเติมไว้ใน Popover `ตัวกรองเพิ่มเติม` |
| **Form Fields / Section** | ≤ `5–7` ฟิลด์/กลุ่ม | แบ่ง Section ชัดเจนหรือซ่อนใต้ `ตั้งค่าเพิ่มเติม` |

---

## 3. Production Component Blueprints (โครงสร้างระดับใช้งานจริง)

### 3.1 App Shell Anatomy (โครงแอปหลัก)
```text
┌───────────────────┬─────────────────────────────────────────────────────────┐
│ Sidebar (240px)   │ Sticky Page Header (56–64px)                            │
│ - Brand / Switcher│ [Breadcrumb / Page Title]          [Secondary] [Primary]│
│ - Grouped Nav     ├─────────────────────────────────────────────────────────┤
│   (Max 2 levels)  │ Dedicated Toolbar Strip (48px)                          │
│ - Role Badge      │ [Search Input] [Status Filter] [Date]    [Sort] [Export]│
│ - User Menu       ├─────────────────────────────────────────────────────────┤
│   (Bottom pinned) │ Main Workspace Canvas (max-width ~1280px, padding 24px) │
│                   │ - Compact Metric Strip (Optional)                       │
│                   │ - Primary View (Data Table / Form / Master-Detail)      │
└───────────────────┴─────────────────────────────────────────────────────────┘
```
- **Mobile Adaptation:** ยุบ Sidebar เป็น Slide-out Drawer, คง Sticky Page Header, ปรับ Filter เป็น Horizontal Scroll หรือ Filter Sheet, ย้าย Primary Action ลง Thumb Zone เมื่อเหมาะกับงานภาคสนาม
- **Z-Index Layer Scale & Drawer Contract:**
  - `Content (0)` < `Sticky Header (20)` < `Drawer Backdrop (30)` < `Slide Drawer (40)` < `Confirmation Modal (50)`
  - Sidebar Header สูง `56–64px` ตรงระดับเดียวกับ Sticky Header — Expanded (`240–260px`): โลโก้ (`24–32px`) + Wordmark ชิดซ้ายตรงแกนเมนู; Collapsed (`72–80px`): ซ่อน Wordmark เหลือ Brand Mark กึ่งกลาง; Mobile: แสดงโลโก้บน Top Bar คู่ปุ่ม Hamburger (`44×44px`) เฉพาะตอนที่ Drawer ปิด *(ห้ามแสดงซ้ำถ้ามี Bottom Bar/Rail หลักอยู่แล้ว)*
  - ปิด Drawer ได้ครบ 4 ทาง (ปุ่ม `X`, Backdrop, `Esc`, คลิกลิงก์เปลี่ยนหน้า) พร้อม Auto-Reset State เมื่อขยาย/ย่อข้าม Breakpoint และปิดเมื่อ `pointer-events: none` / unmounted เสมอ

### 3.2 Compact Metric Strip (แทน KPI 4 กล่องพาสเทล)
- ใช้ Container เดียวแบ่งคอลัมน์เท่ากันด้วยเส้นคั่นแนวตั้ง `1px` บนพื้น `--bg-surface` และขอบ `--border-subtle` (กินความสูงรวมไม่เกิน ~15% ของ Viewport)
- แต่ละช่องประกอบด้วย: **Label (`12px`, `--text-secondary`) → ตัวเลขหลัก (`20–24px`, `font-weight: 600`, `tabular-nums`) → Delta เล็ก (`12px` + ไอคอนลูกศร `12px`)** — ไม่มีไอคอนวงกลมสีขนาดใหญ่

### 3.3 Production Data Table
- **Header Row:** Sticky ด้านบน, ความสูง `36–40px`, พื้น `--bg-inset`, ตัวอักษร `12px` (Medium `500`)
- **Data Row:** ความสูง `40–44px`, เส้นคั่นล่าง `1px`, Hover เปลี่ยนเป็น `--bg-inset` (`120ms`)
- **Alignment:** ข้อความและชื่อรายการ **ชิดซ้าย** (`text-overflow: ellipsis` + Tooltip เมื่อยาวเกิน); ตัวเลข จำนวนเงิน เปอร์เซ็นต์ และวันที่ **ชิดขวา + `tabular-nums`**
- **Actions & Footer:** Row Actions ชิดขวาเป็น Icon Button หรือ Ghost Menu (`...`), ด้านล่างมี Summary Count (`แสดง 1–20 จาก 148 รายการ`) + Pagination Controls

### 3.4 Sectioned Form & Slide-Over Drawer
- แบ่งกลุ่มฟิลด์ตามความหมายด้วย Section Title + คำอธิบายสั้นด้านซ้าย (หรือด้านบน) และเส้นคั่น `1px` ระหว่าง Section (ห้ามใส่ฟิลด์ยาว 20 ช่องติดกันในกล่องเดียว)
- Label อยู่เหนือ Input เสมอ, แสดง Helper Text / Inline Validation Error ใต้ Field ทันที
- **Sticky Action Footer:** ตรึงแถบปุ่มด้านล่าง (`Cancel` Ghost/Secondary + `Save` Primary เพียงปุ่มเดียว)

### 3.5 List & Card Separation + Border Hygiene Blueprint (แก้ปัญหาการ์ดติดกันและขอบบิด)
ห้ามผสมสไตล์ List กับ Card จนเกิด Double Border และรอยบาก `) (` — ให้เลือกใช้ชัดเจนเพียงแบบเดียว:
- **Pattern 1: Divided Flat List *(แนะนำสำหรับรายการงาน / Activity / Notifications)*:**
  - มี **1 กรอบนอก** (`border: 1px solid var(--border-subtle)`, `--radius-lg`) เท่านั้น
  - แถวด้านใน **ห้ามมีกรอบล้อมรอบและห้ามมี `border-radius`** — ใช้ `border-bottom: 1px solid var(--border-subtle)` คั่นระหว่างแถว (ยกเว้นแถวสุดท้าย)
- **Pattern 2: Separated Cards *(เมื่อแต่ละรายการต้องยืนเดี่ยวแยกจากกัน)*:**
  - **ห้ามใส่กรอบนอกครอบซ้ำอีกชั้น** ถ้าการ์ดแต่ละใบมีขอบของตัวเองอยู่แล้ว และต้องเว้นระยะห่างระหว่างการ์ด **`gap: 12px–16px`** เสมอ
  - จำกัดความลึกของเส้นกรอบทั้งหมดไม่เกิน **2 ชั้น** (ส่วนควบคุมย่อยด้านในให้ใช้ `--bg-inset` แทนการตีกรอบเพิ่ม) และหากมีมุมโค้งซ้อน 2 ชั้นต้องใช้ **Concentric Border Radius (`R_inner = max(0, R_outer - padding)`)**
- **Status Indicator & Zero-Duplicate Hygiene (Zero Edge-Flush Accent Stripe):**
  - **ห้ามทำแถบสีชิดขอบซ้ายเต็มความสูงบนกล่องที่มี `border-radius` ไม่ว่าวิธีใด** (`border-left` หนา, `box-shadow: inset`, `::before`, หรือแท่งสีชิดซ้ายภายใต้ `overflow: hidden`) เพราะมุมโค้งจะตัดหัว-ท้ายแถบสีเป็นรูปลิ่ม — ให้สื่อสถานะด้วย **Subtle Status Badge (Dot + ข้อความ)** ด้านใน หรือใช้ **Floating Vertical Pill** ที่เว้นระยะห่างจากขอบซ้าย-บน-ล่างเข้ามา `8–12px` และมีมุมมนสมมาตร
  - ข้อมูลแต่ละอย่าง (เช่น วันที่, สถานะ) แสดงเพียง **1 ตำแหน่ง** ต่อการ์ด ห้ามแสดงซ้ำทั้งหัวการ์ดและท้ายการ์ด

### 3.6 Landing Page & Dashboard/Overview Anti-Slop Blueprint (กำจัดลายเซ็น AI 80–90%)
1. **Icon Discipline Decision Matrix (กฎการใช้ไอคอน):**
   - **ใส่ได้ (Functional Signifiers):** หน้าแรก, ค้นหา, แผนที่, โทรศัพท์, แจ้งเตือน, ปิด, ย้อนกลับ, แก้ไข/ลบ, และสถานะระบบจริง (สำเร็จ/เตือน/ผิดพลาด)
   - **ห้ามใส่:** หน้าหัวข้อ Section, หน้า Eyebrow, หน้าการ์ดฟีเจอร์ทุกใบ, ปุ่มข้อมูลรอง และ **ห้ามใช้ `Sparkles`/ไม้กายสิทธิ์/ดาว กับสิ่งที่ไม่ใช่ฟีเจอร์ AI**
2. **Landing Page Human-Grade Formula:**
   - เลิกสูตรสำเร็จ SaaS (Hero ยักษ์ + Stats 4 ช่อง + การ์ดฟีเจอร์ + Eyebrow Pill); ดันเนื้อหา/ช่องค้นหาที่ใช้จริงขึ้น Above-the-Fold (จำกัด Carousel ≤ `3` สไลด์)
   - ข้อความ/ปุ่มต้องเป็น DOM จริง (ห้าม Images of Text); หากวางทับภาพต้องจำกัด `max-width ~512px` และปู **Dark Scrim/Gradient** คลุมทั้งข้อความและปุ่มทั้งหมด
3. **Dashboard / Overview Human-Grade Formula:**
   - แสดงข้อมูลจริงที่ใช้ตัดสินใจได้ทันทีพร้อม **Timestamp**; จัดการค่า `0` ตามบริบทโดเมน (ซ่อนในโดเมนร้านค้า/คอนเทนต์, แสดงเป็นสัญญาณปกติในโดเมนเฝ้าระวัง/ปฏิบัติการ)
   - ใช้ Smart Default โหลดค่าเริ่มต้นทันที ไม่ซ้อนกล่อง Empty State เกิน 1 จุด, จำกัด Pill/Badge ≤ `1` ชิ้น/Section และห้ามใส่ Gimmick Widgets ที่ไม่ผูกข้อมูลจริง
4. **Overlay, Affordance & Tablet Breakpoint Guardrails:**
   - Top Header ห้ามชนเนื้อหา Hero; Banner/Modal ใช้พื้นทึบ (หรือ Blur เข้มข้น) กันข้อความหลังทะลุ และกันปุ่มถูกบีบหักบรรทัด
   - ป้ายข้อมูลคงที่ (เช่น ชื่อสถานที่) ห้ามแต่งเหมือนปุ่มลอย; Tablet แนวตั้ง (`768–1023px`) เลือกบาร์ตามบริบท (Top Bar / Floating Pill / Navigation Rail `72–80px`) + Multi-Column Grid (`≥ 2` คอลัมน์) ไม่ใช้ Bottom Bar เต็มจอ

### 3.7 Responsive Navigation Architecture Specs (4 Breakpoints × 5 Bars — Tech-Agnostic)
*(หมายเหตุ: เมื่อปรับปรุงโปรเจกต์ที่มีระบบ Styling อยู่แล้ว ให้แปลงค่าสเปกนี้เข้ากับระบบ Styling เดิมโดยตรง ห้ามรื้อเปลี่ยนเครื่องมือ Styling ใหม่)*

#### A. 4-Tier Viewport Breakpoints (อ้างอิง Material Design 3 Window Size Classes)
| ระดับอุปกรณ์ | ช่วงความกว้าง (CSS px) | อ้างอิง MD3 Window Class | ตัวอย่างจอจริง | ท่าจับและ Ergonomics |
| --- | --- | --- | --- | --- |
| **Mobile** | `< 768px` *(เน้น `360–430px`)* | Compact (`< 600dp`) | iPhone `375–430px`, Android `360–412px` | มือเดียว นิ้วโป้งอยู่ **ขอบล่างจอ** |
| **Tablet แนวตั้ง** | `768px–1023px` *(iPad Mini `744px` ปรับจุดตัดที่ `740px` ได้)* | Medium (`600–839dp`) | iPad Mini `744px`, Air `820px`, Pro 11" `834px` | สองมือ นิ้วโป้งอยู่ **ขอบซ้าย-ขวา** |
| **Tablet แนวนอน / Small Laptop** | `1024px–1279px` | Expanded (`840–1199dp`) | iPad Pro 13" `1024px`, iPad แนวนอน `1180px` | วางบนโต๊ะ คีย์บอร์ด/เมาส์ หรือสองมือ |
| **Desktop** | `≥ 1280px` | Large (`≥ 1200dp`) | Laptop `1280–1440px`, Monitor `1920px+` | เมาส์/คีย์บอร์ด กวาดสายตาบนซ้าย→ล่างขวา |

#### B. สเปกบาร์ 5 รูปแบบ & กฎป้องกันการชน
- **Top Navigation Bar:** สูง `56px` (Mobile) / `64px` (Tablet+Desktop), โลโก้ซ้าย, เมนู `5–7` รายการ, Search/Auth ชิดขวา, พื้นทึบหรือ Blur เข้ม + ขอบล่าง `1px`
- **Bottom Tab Bar (`< 768px` เท่านั้น):** สูง `56–64px` + `padding-bottom: env(safe-area-inset-bottom)`, `3–5` ปลายทางหลัก, **ห้าม Auth**, **ห้ามยืดเต็มความกว้างบน `≥ 768px`**
- **Floating Bottom Pill (เฉพาะ B2C บน `768–1023px`):** `width: fit-content; max-width: 448–520px`, จัดกึ่งกลาง (`margin-inline: auto`), สูง `56–64px`, ขอบมนเต็ม (`9999px`), ยกลอย `16–24px` + Safe Area, พื้นหลังทึบ/Blur ที่ข้อความ Contrast ≥ `4.5:1` + ขอบบาง `1px`
- **Navigation Rail (เฉพาะ Operational บน `768–1023px`):** `position: fixed; left: 0; top: 0; height: 100dvh; width: 72–80px;`, ขอบขวา `1px`; โลโก้บนสุด, เมนู `3–7` รายการ (ไอคอน `20–24px` + ป้ายสั้น `11–12px` + Active Pill Highlight สีอ่อนรองหลังไอคอน), ตั้งค่า/โปรไฟล์ชิดล่างซ้าย
- **Persistent Sidebar (`≥ 1024px`):** กว้าง `240–260px` พับเหลือ `72–80px` ได้, แบ่งหมวดตามสิทธิ์ RBAC (ซ่อนรายการไม่มีสิทธิ์)
- **Collision & Thai Text Guard:** เป้ากด ≥ `44×44px`; ป้ายภาษาไทย ≤ `10–12` ตัวอักษร + `white-space: nowrap`; คอนเทนต์หลักเว้นระยะล่าง `padding-bottom: ~96px` + Z-Index ชัดเจน และซ่อน/ปรับตำแหน่งแถบล่างเมื่อเปิดคีย์บอร์ดบนจอ ไม่ชน Cookie Banner, Toast หรือ FAB; **ห้ามมี Hamburger ซ้ำซ้อนกับ Bottom Bar/Pill/Rail**

---

## 4. ตารางเทียบ: AI Prototype vs Real Production System

| องค์ประกอบ | AI Prototype / AI Slop (ต้องกำจัด) | Real Production System (มาตรฐานใหม่) |
| --- | --- | --- |
| **App Shell** | กล่องลอยกลางหน้าจอ ไม่มี Header/Nav/Filter | Sidebar/Topbar + Sticky Header + Toolbar + Footer ครบ |
| **KPI / Summary** | การ์ดใหญ่ 4 ใบ + ไอคอนวงกลมสีพาสเทล 4 สี | Compact Metric Strip แถบเดียวเส้นคั่นบาง + `tabular-nums` |
| **Icons & Sparkles** | แปะไอคอนหน้าทุกหัวข้อ/การ์ด + `Sparkles`/เวทมนตร์พร่ำเพรื่อ | Functional Signifiers เท่าที่ช่วยแยกคำสั่งได้จริงเท่านั้น |
| **Badges & Status Dots** | จุดสีตกแต่งหน้าหัวข้อนิ่ง + Pill ลอยหลายชิ้นต่อ Section | จุดสีเฉพาะ Real-time จริง + จำกัด Badge ≤ `1` ชิ้น/Section |
| **Zero & Empty States** | แสดง `0 โปรโมชั่น` หรือซ้อน Empty State หลายกล่อง | Context-Aware Zero Handling + Smart Default + Timestamp |
| **Affordance & Microcopy** | ป้ายคงที่หน้าตาเหมือนปุ่ม + ปุ่มเขียนไม่ตรง State (`เปลี่ยน` ทั้งที่ยังไม่เลือก) | แยกสิ่งกดได้/ไม่ได้ขาด + ข้อความปุ่มตรง State + Single Primary CTA |
| **Tablet (`≥ 768px`) & Nav** | ยืดคอลัมน์เดียว, Bottom Bar เต็มจอ, หรือมี Hamburger ซ้ำซ้อน | เลือกตาม Context × Device Matrix (Top Bar / Floating Pill / Nav Rail `72–80px`) + Multi-Column Grid (`≥ 2`) + No Dual Nav |
| **Borders & Depth** | การ์ดขอบมน `24px` + เงาฟุ้งหนาซ้อนการ์ดหลายชั้น | Surface Tone Layering (2–4%) + `1px` Hairline Border (ซ้อน ≤ 2 ชั้น) |
| **List & Card Spacing** | การ์ดขอบมนติดกัน `gap: 0` เกิดรอยบาก `) (` + แถบสีชิดขอบถูกมุมโค้งตัดเป็นลิ่ม | **Divided Flat List** (คั่น `1px`) หรือ **Separated Cards** (`gap: 12–16px` + Concentric Radius) + Badge สะอาด |
| **Buttons & Controls** | ปุ่มทรงแคปซูล (`9999px`) หลายปุ่มสีสดแย่งซีนกัน | ปุ่มมุมโค้ง `6–8px`, มี Primary เด่น 1 ปุ่มต่อบริบท |
| **Data Table** | ตัวเลขชิดซ้ายไม่ตรงหลัก ไม่มี Search/Sort/Pagination | `tabular-nums` ชิดขวา, Sticky header, Toolbar + Pagination |
| **Mock Content** | `Item 1`, `John Doe`, `Lorem ipsum`, ชื่อสั้นเท่ากันหมด | ข้อมูลโดเมนจริง ภาษาไทย+อังกฤษปนความยาวสั้น-ยาวสมจริง |
| **Color Usage** | Gradient ม่วง-ฟ้า, ใช้สี Default ซ้ำทุกแอป | Domain-Adaptive Semantic Tokens ปรับตามแบรนด์/โดเมน |
| **Motion** | เด้ง (Bounce) และ Stagger ช้าๆ ทุก Element | Snappy `120–200ms` ใน Profile A; Expressive Physics เฉพาะ Profile B |
