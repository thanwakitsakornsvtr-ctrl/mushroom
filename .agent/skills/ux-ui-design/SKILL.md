---
type: skill
name: ux-ui-design
description: Auto Production-Grade UX/UI Skill (Tech-Agnostic) — ระบบออกแบบ UI พร้อมใช้งานจริงอัตโนมัติด้วย Auto-Execution Protocol, Adaptive Visual Profiles, ระบบสีเชิงความหมายตามโดเมน (ไม่ล็อกสีหรือ Tech เริ่มต้น), กฎวิศวกรรม 6 ข้อ, Anti-AI-Slop Blacklist และ Silent Pre-Delivery Gate
---

# Auto Production-Grade UX/UI Skill

แนวคิดเบื้องหลังเอกสารนี้คือการกำจัดหน้าตาแบบ "Prototype / งาน AI ทั่วไป" และเปลี่ยนการคาดเดาให้เป็น **Pipeline อัตโนมัติระดับ Production** ที่ผลิตหน้าจอพร้อมใช้งานจริง ปรับเข้ากับ Tech Stack และแบรนด์ของโปรเจกต์นั้นๆ โดยไม่ยึดติดกับไลบรารีหรือสี Default ตายตัว

## Auto-Execution Protocol (ทำงานอัตโนมัติทุกครั้งที่ออกแบบหรือสร้าง UI)

เมื่อสกิลนี้ถูกเรียกใช้งาน (ไม่ว่าจะโดยตรงหรือผ่าน Auto-Chaining) ให้ AI เดินตามขั้นตอนเหล่านี้อัตโนมัติและห้ามข้าม:
0. **One-Time Visual Direction Lock *(เฉพาะโปรเจกต์ใหม่ครั้งแรกที่ยังไม่มี Design System)*:** เสนอ Visual Direction สั้นๆ `2–3` แนว (บุคลิก ความโปร่ง และแนวสีที่เหมาะกับโดเมนนั้น) ให้ผู้ใช้เลือก **ครั้งเดียวจบ** แล้วบันทึกเป็นมาตรฐานประจำโปรเจกต์ — งานถัดไปทั้งหมดรัน Auto 100% โดยไม่ถามซ้ำ *(หากโปรเจกต์มี Design System หรือไฟล์ธีมอยู่แล้ว ให้ข้ามขั้นนี้ทันที)*
1. **Auto-Select Visual Profile:** อ่าน App Context จาก [frontend-design](../frontend-design/SKILL.md) (หรือประเมินจากประเภทแอป) เพื่อเลือก `Profile A: Precision Production App` (ค่าเริ่มต้นสำหรับระบบใช้งานจริง) หรือ `Profile B: Editorial & Consumer Showcase` อัตโนมัติ
2. **Derive Domain-Adaptive Semantic Tokens:** วิเคราะห์โดเมน บุคลิกแบรนด์ และระบบธีมเดิมของโปรเจกต์เพื่อสร้างชุด Semantic Tokens (`--bg-canvas`, `--bg-surface`, `--bg-inset`, `--border-subtle`, `--text-primary/secondary/muted`, `--accent-primary`, `--status-*`) รวมถึง Radius, Type และ Shadow Tokens ก่อนเขียน Component ใดๆ (**ห้ามใช้ชุดสี Default ตายตัว**)
3. **Assemble Production Shell & Real Patterns (ตาม Simplicity Budget & Adapt In-Place):** ประกอบ App Shell และเลือกใช้ **เฉพาะ** Pattern ที่จำเป็นกับภารกิจหลักของหน้านั้น โดย **ห้ามยัดทุก Pattern ลงในหน้าเดียว** พร้อมข้อมูลโดเมนสมจริงและครบ 7 Interactive States — **หากโปรเจกต์มีระบบ Styling อยู่แล้ว ให้แปลงค่าสเปกในสกิลนี้และปรับปรุงทับบนระบบ Styling เดิมโดยตรง ห้ามรื้อเปลี่ยนเครื่องมือ Styling ใหม่** (ดู Blueprint ใน [production-patterns-and-tokens.md](./references/production-patterns-and-tokens.md))
4. **Silent Pre-Delivery Production Gate & Art Director Polish:** ตรวจงานตัวเองแบบเงียบด้วย 15-Point Anti-AI-Slop Blacklist, Simplicity Hard Caps, 4-Tier Responsive Navigation และ **Art Director 5-Second Squint Test** (ตรวจภาพเรนเดอร์จริงครบทั้ง `Mobile < 768px` / `Tablet แนวตั้ง 768–1023px` / `Tablet แนวนอน 1024–1279px` / `Desktop ≥ 1280px` หากมี Browser/Preview Tool) แล้วทำ **Visual Polish Pass** แก้จุดที่ยังไม่สวยหรือแออัดให้ผ่านก่อนส่งมอบ — **ห้ามพ่น Checklist ยาวๆ รกแชทเว้นแต่ผู้ใช้ขอ**

## ขอบเขตหน้าที่ (Role Boundary)

- **สกิลนี้ (`ux-ui-design`):** กำกับดูแล **Visual Profile Selection, Domain-Adaptive Semantic Tokens, UI Engineering, Micro-UX, Ergonomics, Accessibility และ Motion Physics** (ปรับใช้และปรับปรุงทับบนทุก UI Framework / Styling System ที่มีอยู่จริงในโปรเจกต์ได้ทันทีโดยไม่รื้อของเดิม)
- **บริบทแอปและเส้นทางข้ามหน้า:** App Context, User Journey, Page Flow, Page States (6 สถานะ), IA และ Terminology ดูใน [frontend-design](../frontend-design/SKILL.md)
- **โครงสร้างโค้ดและ State:** Role-Isolated Client, State Management และสถาปัตยกรรมโค้ด ดูใน [frontend-architecture](../frontend-architecture/SKILL.md)

---

## โครงสร้างพารามิเตอร์ฐาน (Adaptive Visual Profiles & Semantic Color Architecture)

### นโยบายสี: Domain-Adaptive Semantic Colors (ไม่กำหนดสี Default ตายตัว)
สกิลนี้ **ไม่มีชุดสี Default ตายตัว** เพื่อป้องกันไม่ให้ทุกแอปมีหน้าตาซ้ำกันแบบ Template AI — ให้ AI สกัดและปรับเทียบ (Calibrate) จานสีจาก **โดเมนธุรกิจ, Brand Identity หรือ Theme เดิมของโปรเจกต์** แล้วแมปลงใน 4 ชั้นความหมายตามสัดส่วน 60-30-10 และเกณฑ์ WCAG AA:
- **(1) Canvas / Background — 60%:** `--bg-canvas` พื้นหลังหลักที่คุมโทนสงบ สบายตา ไม่แย่งซีนข้อมูล
- **(2) Surface, Inset & Typography — 30%:** `--bg-surface` (พื้นผิวงานหลัก), `--bg-inset` (พื้นผิวย่อย/ช่องค้นหา/บ่อข้อมูล) แยกมิติจาก Canvas อย่างนุ่มนวล ควบคู่ `--text-primary`, `--text-secondary`, `--text-muted` ที่ผ่าน Contrast Ratio ตามมาตรฐาน WCAG AA
- **(3) Hairline Borders & Structure:** `--border-subtle`, `--border-strong` เส้นขอบ `1px` ที่คมชัดสำหรับแบ่งขอบเขตข้อมูลและการ์ดโดยไม่ต้องพึ่งเงาหนา
- **(4) Primary Accent & Semantic Signals — 10%:** `--accent-primary`, `--accent-hover`, `--accent-subtle` เพียงสีหลักเดียวที่เข้ากับโดเมน ร่วมกับ `--status-success`, `--status-warning`, `--status-danger`, `--status-info` ที่ปรับความอิ่มสีให้กลมกลืนกับพื้นหลังของโปรเจกต์ (ไม่ใช้สีนีออนหรือสีรุ้งแปร๋น)

### ตารางเปรียบเทียบ Adaptive Visual Profiles (Tech-Agnostic)

| พารามิเตอร์ | Profile A: Precision Production App *(ค่าเริ่มต้นระบบใช้งานจริง)* | Profile B: Editorial & Consumer Showcase |
| --- | --- | --- |
| **ใช้กับบริบท** | Enterprise, Back-Office, High-Stakes, SaaS Workspace, Dashboard, Admin | Consumer Web, Landing Page, Brand Showcase |
| **Surface & Elevation** | **Surface Tone Layering + 1px Hairline Border** เป็นหลัก (ใช้เงาละเอียดเฉพาะ Popover, Modal, Sticky Header) | Multi-layer Soft Ambient Shadows + พื้นที่ว่าง (White Space) กว้างโปร่ง |
| **Geometry (Radius Scale)** | Controls / Buttons / Inputs / Rows `6–8px`, Panels / Cards / Modals `10–12px`, ทรงแคปซูล (`9999px`) เฉพาะ Avatar, Status Dot, Tag เล็ก | Cards / Squircle `18–20px`, Pill CTA (`9999px`) |
| **Typography & Thai Polish** | เลือกคู่ฟอนต์ Humanist/Geometric หรือ Brand Font ที่คมชัดและรองรับสระไทยครบ; Body `14px`, Table/Controls `13–14px`, Page Title `20–24px` Semibold (`letter-spacing: -0.02em`), **บังคับ `tabular-nums`** สำหรับตัวเลข/วันที่, ภาษาไทย `line-height: 1.55–1.6` | เลือก Brand/Display Font ที่สมดุล; Base `16px`, `line-height: 1.5`, Display Scale กว้างสร้าง Impact |
| **Icons** | ชุดไอคอน Vector ที่มีน้ำหนักเส้นสม่ำเสมอ (`1.75px–2px`; ขนาด `16px` ในปุ่ม/เมนู, `14px` ในตาราง/Tag) | ชุดไอคอน Vector สไตล์เดียวกับ Brand (`2px` สอดคล้องสเกลหัวข้อ) |
| **Motion Policy** | **Snappy & Restrained (`120–200ms`)** ใช้ Standard Ease-Out ผ่าน CSS Transition หรือ Animation Engine ของโปรเจกต์ — **ห้าม Bounce และห้าม Slow Stagger** | **Expressive Showcase:** Motion Tokens (`100–500ms`, Spring Overshoot / Smooth Deceleration, Stagger เฉพาะจุดสำคัญ) |

> **ข้อบังคับร่วมทั้ง 2 Profile:** กฎ **Human-Grade Anti-AI-Slop** ในภาค 2 บังคับใช้กับ **ทั้ง `Profile A` (Dashboard/Overview/Workspace) และ `Profile B` (Landing Page/Consumer)** อย่างเคร่งครัด — ห้ามใช้ `Profile B` เป็นข้ออ้างในการใส่ SaaS Template Slop, ไอคอนตกแต่งทุกหัวข้อ หรือ Gimmick Widgets

---

## ภาค 1: กฎเชิงวิศวกรรม 6 ข้อสำหรับการออกแบบ UI

| # | กฎ | หมวด | ใจความสำคัญ |
| --- | --- | --- | --- |
| 1 | **8-Point Grid** | Spacing | ล็อกระยะห่างเป็นพหุคูณของ `8px` (อนุญาต `4px` เฉพาะ Micro-spacing ใน Control) |
| 2 | **60-30-10 Rule** | Color | คุมพื้นที่สงบ 90%+ ใน Profile A และใช้ Accent เดียวตามโดเมนอย่างประหยัด |
| 3 | **Hick-Hyman Law** | UX / Cognition | จัดกลุ่มข้อมูล (Chunking) และจำกัด Primary CTA ไม่เกิน 1 จุดต่อโซน |
| 4 | **Modular Scale** | Typography | Ratio `1.2–1.25` (Profile A) / `1.25–1.333` (Profile B) + `tabular-nums` |
| 5 | **Accessibility / a11y** | A11y | WCAG 2.1 AA Contrast (≥4.5:1 / ≥3:1), Focus Ring, Keyboard Nav, Reduced Motion |
| 6 | **Motion & Kinetic Physics** | Motion | แยก Mode A (Productivity Snappy) กับ Mode B (Expressive Showcase) ชัดเจน |

### รายละเอียดกฎทั้ง 6 ข้อ
1. **8-Point Grid:** กำหนด Padding, Margin, Gap และความสูงขององค์ประกอบเป็นพหุคูณของ `8px` (8, 16, 24, 32, 40, 48px) และอนุญาต `4px` เฉพาะช่องว่างระดับย่อยภายในปุ่ม, Badge หรือ Cell ตาราง เพื่อความแน่นกระชับแบบระบบจริง
2. **60-30-10 Rule (Domain-Calibrated):** ใช้ `--bg-canvas` และ `--bg-surface` คุมโทนเป็นฐานส่วนใหญ่ของหน้าจอ ลดการปนเปื้อนของสีพื้นหลังฉูดฉาดเพื่อให้สถานะและ Primary Action (`--accent-primary`) สื่อสารได้ทันที
3. **Hick-Hyman Law (ระดับหน้าจอ/คอมโพเนนต์):** ใช้สูตร `T = a + b·log₂(n)` ลดตัวเลือกที่มองเห็นพร้อมกันต่อกลุ่ม ใช้ Progressive Disclosure และจำกัด Action หลักให้เด่นชัดเพียง 1 จุดต่อบริบท *(สำหรับ Flow ข้ามหน้า ดูใน [frontend-design](../frontend-design/SKILL.md))*
4. **Modular Scale & Numeric Precision:** ใช้ Ratio คงที่สร้างลำดับหัวข้อที่คาดเดาได้ โดยใน Profile A ไม่ขยายหัวข้อจนเทอะทะ (`20–24px` สำหรับ Page Title) บังคับ `font-variant-numeric: tabular-nums` กับคอลัมน์ตัวเลข เงิน เวลา และตั้ง `line-height` ภาษาไทยไม่ต่ำกว่า `1.55` เพื่อไม่ให้สระบน-ล่างขาดหรือซ้อนทับ
5. **Accessibility / a11y:** บังคับ 4 ข้อ: (1) Contrast ≥ `4.5:1` สำหรับข้อความปกติ และ ≥ `3:1` สำหรับข้อความใหญ่/ไอคอนสำคัญ (2) ทุก Interactive Element ต้องเข้าถึงด้วยคีย์บอร์ด (`Tab`/`Enter`/`Space`/`Esc`) พร้อม Focus-Visible Ring ชัดเจน (3) ใช้ Semantic Markup และ ARIA เท่าที่จำเป็น (4) เคารพ `prefers-reduced-motion: reduce`
6. **Motion & Kinetic Physics (แยก 2 โหมดตาม Profile — ไม่ผูกติดไลบรารี):**
   - **Mode A — Productivity Snappy (`Profile A`):** เน้นความไวและนิ่ง (`120–200ms`, Standard Ease-Out เช่น `cubic-bezier(0.22, 1, 0.36, 1)`) เพื่อไม่ให้รบกวนการทำงานซ้ำทุกวัน **ห้ามใช้ Spring Bounce หรือ Stagger ช้าๆ**
   - **Mode B — Expressive Showcase (`Profile B`):** ใช้ Duration Tokens (`instant: 100ms`, `fast: 200ms`, `normal: 350ms`, `deliberate: 500–700ms`) ร่วมกับ Physics Easing Curves (Spring Overshoot สำหรับไอคอน/การ์ด, Smooth Deceleration Ease-Out สำหรับการเข้าหน้าจอ, Swift Exit Ease-In สำหรับการปิด/ออก, Standard Ease-Out สำหรับ State ทั่วไป) ผ่าน CSS/Web Animations/Animation Engine ที่โปรเจกต์ใช้ เพื่อรักษา Spatial Continuity

---

## ภาค 2: Human-Grade Anti-AI-Slop Blacklist (15 ข้อห้ามเด็ดขาด — บังคับทั้ง Landing Page และ Dashboard)

ห้ามปล่อยให้รูปแบบต่อไปนี้หลุดรอดเข้าสู่โค้ดหรือหน้าจอที่ส่งมอบ:
1. **ห้าม Card ซ้อน Card & ห้ามกรอบเส้นขอบซ้อนเกิน 2 ชั้น (พร้อม Concentric Radius):** อย่าห่อทุกส่วนด้วยการ์ดขอบมนใหญ่ (`20px+`) และห้ามวาง Outer Card → Inner Card → Bordered Sub-box → Bordered Controls ซ้อนกัน — ให้ใช้ Surface Tone Layering (`--bg-inset`), Whitespace และ Hairline Divider แทน *(หากจำเป็นต้องซ้อนกรอบ 2 ชั้น มุมโค้งด้านในต้องคำนวณแบบ Concentric: `R_inner = max(0, R_outer - padding)` เพื่อให้ขอบขนานกันไม่บีบ)*
2. **ห้าม KPI 4 กล่องยักษ์ + ไอคอนวงกลมสีพาสเทล:** อย่าเปิดหน้า Dashboard ด้วยการ์ดสี่เหลี่ยมใหญ่ 4 ใบเรียงแถวพร้อมวงกลมสีรุ้ง — ให้ใช้ **Compact Metric Strip** ที่กระชับและเน้นตัวเลข `tabular-nums`
3. **ห้าม Gradient ม่วง-ฟ้า / Neon / Glassmorphism พร่ำเพรื่อ / Hero Banner ใน Workspace:** หน้าทำงานจริงต้องเข้าถึงข้อมูลและ Action ทันที ไม่ใช่หน้าโฆษณา
4. **ห้ามปุ่มทรงแคปซูล (`9999px`) ใน Toolbar, Form หรือ Table ของ Profile A:** ปุ่มควบคุมระดับ Production ใช้มุมโค้ง `6–8px` เพื่อความเป็นระเบียบเมื่อจัดวางเรียงกัน
5. **ห้ามหัวข้อใหญ่เกินจริงหรือ Body ล้นจอ:** ห้ามใช้หัวข้อระดับ Hero Display (`30px+`) เป็น Page Title ในหน้า Workspace หรือใช้ `16px` ในตารางข้อมูลหนาแน่น
6. **ห้ามวางตัวเลข/เงิน/วันที่แบบไม่จัดแนว:** ตารางและรายการตัวเลขต้องใส่ `tabular-nums` และจัดชิดขวาเสมอเพื่อให้สแกนเปรียบเทียบแนวตั้งได้ทันที
7. **ห้ามใช้ Bounce Animation หรือ Stagger ช้าๆ (`500ms+`) ในหน้างานประจำวัน:** แอนิเมชันที่เด้งหรือหน่วงทำให้ระบบจริงดูช้าและเหมือนเดโม
8. **ห้ามใช้ Dummy Mock Data แบบ Prototype:** ห้ามใส่ `Item 1`, `Lorem ipsum`, `John Doe`, `Test 123` — ต้องใช้ข้อมูลโดเมนจริงที่ทดสอบทั้งความยาวข้อความ ภาษาไทย ตัวเลขทศนิยม และสถานะหลากหลาย
9. **ห้ามส่งหน้าจอขาดบริบทที่จำเป็น — และห้ามยัด Chrome/Widget ส่วนเกิน:** ทุกหน้าต้องมีเฉพาะ App Chrome ที่รับใช้ภารกิจของหน้านั้น (เช่น Page Header, Search/Pagination เมื่อมีรายการมาก, States ครบ) และห้ามยัด Metric Strip, Sidebar ซ้ำซ้อน หรือ Widget ที่ไม่จำเป็นลงในหน้าที่ควรเรียบง่าย
10. **ห้ามมี Primary CTA แย่งซีนกันหรือปล่อยข้อความล้นกรอบ:** 1 โซนมี Primary Button เด่นได้เพียง 1 ปุ่ม ส่วนปุ่มรองใช้ Secondary/Ghost และต้องคุม Truncation + Tooltip หรือ Line Wrap ให้เรียบร้อยเมื่อเจอข้อความยาว
11. **ห้ามการ์ดขอบมนวางชนกัน (`gap: 0`) และห้ามแถบสีชิดขอบการ์ดทุกวิธี (Zero Edge-Flush Accent Stripe):**
    - **เลือก 1 ใน 2 รูปแบบเท่านั้น:** (ก) **Separated Cards** ต้องเว้น `gap: 12–16px` ระหว่างการ์ดชัดเจน ห้ามวางติดกันจนเกิด Double Border และรอยบากมุมโค้ง `) (`; หรือ (ข) **Divided Flat List** ใช้กรอบนอกเพียงชั้นเดียว แล้วคั่นแถวด้านในด้วยเส้นแบ่ง `1px` เส้นเดียวโดยไม่ใส่กรอบหรือ `border-radius` ให้แต่ละแถว
    - **ห้ามแถบสีชิดขอบซ้ายเต็มความสูงบนกล่องที่มี `border-radius` ไม่ว่าจะทำด้วยวิธีใด** (ทั้ง `border-left` หนา, `box-shadow: inset`, `::before`, หรือ `div` ชิดซ้ายภายใต้ `overflow: hidden`) เพราะมุมโค้งจะตัดหัว-ท้ายแถบสีเป็นรูปลิ่มแหลม — ให้สื่อสถานะด้วย **Subtle Status Badge (Dot + ข้อความ)** ด้านในเนื้อหา หรือหากจำเป็นต้องมีขีดแนวตั้งต้องใช้ **Floating Vertical Pill** ที่เว้นห่างจากขอบซ้าย-บน-ล่างเข้ามาด้านใน `8–12px` พร้อมหัวท้ายมนสมมาตร และห้ามแสดงข้อมูลซ้ำ 2 จุดในการ์ดใบเดียว (เช่น วันที่หรือสถานะซ้ำ)
12. **กฎเหล็กเรื่องไอคอน (Zero Icon-on-Everything & Ban Sparkles/Wand) *(เน้นหนักเพื่อกำจัดลายเซ็น AI)*:**
    - **ห้ามใส่ไอคอนทุกที่:** ห้ามแปะไอคอนหน้าทุกหัวข้อ Section, หน้า Eyebrow, หน้าทุกการ์ดฟีเจอร์, หน้ารายการทั่วไป หรือปุ่มข้อมูลรอง (**เกณฑ์ตัดสิน:** ถ้าตัดไอคอนออกแล้วผู้ใช้ยังอ่านเข้าใจทันที = **ห้ามใส่ไอคอนนั้น**)
    - **แบนไอคอนประกายดาว/เวทมนตร์เด็ดขาด:** ห้ามใช้ไอคอน `Sparkles`, ไม้กายสิทธิ์ (`Wand`), รูปดาว หรือเวทมนตร์ กับฟีเจอร์ที่ไม่ใช่ AI, หัวข้อ, คู่มือ หรือปุ่มทั่วไป
    - **Functional Signifiers Only:** ใส่ไอคอนเฉพาะจุดที่ช่วยให้แยกแยะคำสั่งมาตรฐานได้เร็วขึ้น (เช่น หน้าแรก, ค้นหา, แผนที่, โทรศัพท์, แจ้งเตือน, ปิด, ย้อนกลับ, แก้ไข/ลบ) หรือแสดงสถานะระบบจริง (สำเร็จ, เตือน, ผิดพลาด)
13. **ห้าม Fake Status Dots, จำกัด Badge ≤ 1 ชิ้น/Section และห้าม Gimmick Widgets:**
    - **ห้ามใส่จุดสีตกแต่ง** หน้าชื่อแบรนด์ หัวข้อการ์ด หรือคำโปรย — จุดสีสงวนไว้สำหรับสถานะแบบ Real-time จริงเท่านั้น (เช่น กำลังออนไลน์, กำลังถ่ายทอดสด, ระบบกำลังทำงาน)
    - **คุมโควตา Badge/Pill:** ห้ามมี Pill หรือ Badge เกิน **1 ชิ้นต่อ 1 Section** เพื่อลดความรกสะสม
    - **ห้าม Gimmick Widgets:** ห้ามสร้างภาพจำลอง แอนิเมชันตกแต่ง หรือวิดเจ็ตโต้ตอบเล่นๆ ที่ไม่ได้ผูกกับข้อมูลจริงของระบบ
14. **ห้าม Images of Text, ห้าม Dead Whitespace และแยก Affordance ให้ขาด:**
    - **Text-First DOM Hierarchy:** ข้อความหลักและปุ่มกดต้องเป็น HTML/DOM จริงบนพื้นสีเรียบคอนทราสต์สูง ห้ามฝังข้อความหรือปุ่มไว้ในไฟล์รูปภาพ
    - **No Dead Whitespace:** ห้ามปล่อยพื้นที่ว่างโหว่ผิดสัดส่วนจากการล็อกความสูงหรือ Margin ตายตัวโดยไม่ปรับตาม Breakpoint
    - **Affordance Separation:** ข้อมูลกำกับแบบคงที่ (เช่น ชื่อสถานที่บนภาพ) **ห้าม** ตกแต่งเป็นปุ่มหรือ Chip สีขาวมีเงาลอย — ทุกองค์ประกอบที่หน้าตาเหมือนปุ่มต้องกดได้จริงพร้อม Hover/Focus State
15. **Contrast ทับภาพ, Solid Overlays และ Zero Collision:**
    - หากวางข้อความทับภาพ **ต้อง** จำกัดความกว้างกล่องข้อความ (`max-width ~512px`) และรองหลังด้วย **Dark Scrim/Gradient** ที่คลุมพื้นที่ข้อความและปุ่มทั้งหมด (**ห้าม** วางปุ่มโปร่งแสงทับภาพสว่างหรือมีรายละเอียดรก)
    - Top Header **ต้อง** แยกพื้นที่หรือมีพื้นหลังรองรับ ไม่ให้โลโก้/เมนูชนข้อความ Hero; Banner/Cookie/Modal **ต้อง** ใช้พื้นหลังทึบ (หรือ Blur เข้มข้น) ไม่ให้ตัวอักษรข้างหลังทะลุ และปุ่มด้านในต้องมีความกว้างพอ ไม่บีบจนคำสั้นๆ หักลงมาหลายบรรทัด

---

## ภาค 3: หลักการรับรู้ทางสายตา, งานคราฟต์ และ Responsive Ergonomics

### 3.1 Visual Hierarchy, Gestalt & White Space
- **Visual Hierarchy:** คุมจุดโฟกัสผ่าน 4 ปัจจัย — ขนาดตาม Modular Scale, สี/คอนทราสต์ตาม 60-30-10, ตำแหน่งกวาดสายตา (F-Pattern สำหรับข้อมูลหนาแน่น / Z-Pattern สำหรับ Landing), และน้ำหนักฟอนต์ (Semibold/Medium/Regular)
- **Gestalt Principles:** **Proximity** (ข้อมูลกลุ่มเดียวกันเว้น Gap แคบกว่าต่างกลุ่ม), **Similarity** (หน้าที่เดียวกันใช้รูปทรง/สไตล์เดียวกัน), **Common Region** (ใช้ `--border-subtle` หรือ `--bg-inset` ล้อมกลุ่มข้อมูล)
- **Purposeful White Space & Progressive Disclosure:** ใช้พื้นที่ว่างแทนเส้นกรอบหนา และซ่อนรายละเอียดเชิงลึกไว้ใน Drawer/Accordion โดย **ห้ามซ่อนข้อมูลที่ใช้ตัดสินใจก่อนกดยืนยัน**
- **5 เสาหลัก Premium Craftsmanship:** Exquisite Restraint (ไม่มีองค์ประกอบส่วนเกิน), High-Fidelity Assets, Uncompromising Focal Point, Visual Rhythm & Consistency, และ Restrained Purposeful Kinetics

### 3.1.1 Proportion, Breathing Space & Subtraction Rules (กฎสัดส่วน พื้นที่หายใจ และการตัดทอน)
ความสวยและดูเรียบง่ายแบบมืออาชีพเกิดขึ้นจาก **สัดส่วนและช่องไฟ** ไม่ใช่การเติมลูกเล่น:
- **Whitespace Ratio ≥ 30–40%:** ต้องเหลือพื้นที่ว่างให้สายตาพัก ห้ามถมทุกตารางนิ้วด้วยกรอบเส้นและตัวหนังสือ
- **Content Width Caps:** หน้าฟอร์ม, หน้าตั้งค่า หรือหน้าอ่านข้อมูล ต้องล็อกความกว้างที่ `600–760px` (**ห้ามยืดช่อง Input เต็มความกว้างหน้าจอ `1280px`**); ใช้เต็มหน้าจอเฉพาะตารางข้อมูลหรือ Workspace Canvas เท่านั้น
- **3-Tier Spacing Hierarchy:** บังคับแยกช่องไฟ 3 ระดับชัดเจน — `4–8px` ภายในชิ้นเดียวกัน (Label↔Input, Icon↔Text), `16px` ระหว่างองค์ประกอบในกลุ่ม, `32–48px` ระหว่าง Section ที่เปลี่ยนเรื่อง
- **Simplicity Hard Caps & Subtraction Pass:** ยึดเพดานความจุจาก [frontend-design](../frontend-design/SKILL.md) (โซนหลัก ≤ `2–3`, คอลัมน์ตาราง ≤ `5–6`, การ์ด ≤ `3–4` จุดข้อมูล, ตัวกรองหลัก ≤ `2–3`) และ **ย้ายรายละเอียดเชิงลึกเข้า Detail Drawer** แทนการยัดไว้ในหน้าหลักทั้งหมด

### 3.2 Responsive Ergonomics & 4-Tier Breakpoint System
ยึดเกณฑ์ความกว้างหน้าจอ CSS Pixels (อ้างอิง Material Design 3 Window Size Classes) เพื่อกำหนดโครงสร้างให้ตรงท่าจับอุปกรณ์จริง:
- **Mobile (`< 768px`, เน้น `360–430px`):** จับมือเดียว นิ้วโป้งอยู่ขอบล่าง — ใช้ Bottom Tab Bar เฉพาะแอป B2C/Operational (`3–5` ปลายทางหลัก; Public Web ใช้ Top Header + Drawer), **ห้ามวาง Auth ในแถบล่าง**, วาง Action สำคัญใน Thumb Zone, ใช้ Bottom Sheets และ Touch Targets ≥ `44×44px`
- **Tablet แนวตั้ง (`768px–1023px` *(หากต้องการรองรับ iPad Mini `744px` ปรับจุดตัดเป็น `740px` ได้)*):** จับสองมือ นิ้วโป้งอยู่ขอบซ้าย-ขวา — **ห้ามยืด Bottom Bar เต็มความกว้าง (`100%`) และห้ามยืด Layout คอลัมน์เดียว**; ใช้ **Multi-Column Grid (≥ 2 คอลัมน์)** + เลือกบาร์ตามบริบท (Public Web → Top Bar | B2C App → **Floating Bottom Pill** | Operational Workspace → **Navigation Rail `72–80px`**)
- **Tablet แนวนอน / Small Laptop (`1024px–1279px`):** วางบนโต๊ะ ใช้คีย์บอร์ด/เมาส์หรือสองมือ — ใช้ Top Navigation Bar หรือ Persistent Sidebar (`240–260px` พับเหลือ `72–80px` ได้)
- **Desktop (`≥ 1280px`):** กวาดสายตาบนซ้ายลงล่างขวา — ใช้ High Information Density, Multi-column Workspace, Keyboard Shortcuts (`Cmd+K`) และ Hover States (ควบคู่ Content Width Cap `600–760px` สำหรับหน้าฟอร์ม/อ่านเนื้อหา)

### 3.3 Component Interactive States (มาตรฐาน 7 สถานะด้วย Semantic Tokens)
ทุก Interactive Component ต้องรองรับครบ 7 สถานะ เพื่อให้สอดคล้องกับ 6 Page States ใน [frontend-design](../frontend-design/SKILL.md):

| สถานะ (State) | มาตรฐานการแสดงผลและการตอบสนอง (Semantic Tokens) | Motion Physics |
| --- | --- | --- |
| **Default** | ใช้ `--bg-surface` / `--accent-primary`, ขอบ `--border-subtle`, Contrast ≥ `4.5:1` | Static baseline |
| **Hover** *(Desktop)* | เปลี่ยนพื้นเป็น `--bg-inset` หรือ `--accent-hover`, เน้น `--border-strong` (`cursor: pointer`) | `120–180ms`, Ease-Out |
| **Focus-Visible** | Focus Ring จาก `--accent-primary` คมชัด (Contrast ≥ `3:1`) แยกจาก Hover เพื่อ Keyboard Nav | `100ms` |
| **Active / Pressed** | ลด Scale เล็กน้อย (`0.98`) หรือเข้มระดับพื้นผิวเพื่อ Tactile Feedback | `100ms`, Ease-Out |
| **Disabled** | ลด Opacity ชัดเจน, ปิดการโต้ตอบ (`cursor: not-allowed`), ไม่อ้างอิงสีเข้ม | No animation |
| **Loading (Pending)** | ใช้ **Skeleton** ตามรูปทรงจริงสำหรับ Layout และ **Spinner + Lock** เฉพาะปุ่ม Action เพื่อกันกดซ้ำ | Subtle pulse / shimmer |
| **Validation** | ใช้ `--status-danger` / `--status-success` คู่กับไอคอนและข้อความกำกับใต้ Field (ห้ามใช้สีอย่างเดียว) | `150–200ms`, Ease-Out |

### 3.4 Confirmation Modal Standard *(บังคับสำหรับ Logout, ธุรกรรม และ Action สำคัญ/ลบ)*
ทุก Action ที่เปลี่ยนสถานะสำคัญ, เกี่ยวข้องกับธุรกรรม, ออกจากระบบ (`Logout`), หรือลบ/เพิกถอนข้อมูล **ต้องแสดง Custom Confirmation Modal** (ห้ามใช้ `window.confirm()` / `alert()` ของเบราว์เซอร์):
- **ข้อความชัดเจน:** หัวข้อบอกชื่อ Action จริง + คำอธิบายผลกระทบ 1–2 บรรทัดที่ผู้ใช้เข้าใจทันที
- **ปุ่มกริยาเฉพาะเจาะจง:** ปุ่มรอง `ยกเลิก` (Secondary/Ghost) คู่กับปุ่มยืนยันที่ระบุกริยาจริง เช่น `ออกจากระบบ`, `ยืนยันธุรกรรม`, `ลบรายการ` *(ใช้ `--status-danger` สำหรับ Destructive action)*
- **Safety & A11y:** รองรับ Loading/Pending Lock บนปุ่มยืนยันเพื่อกันกดซ้ำ, ปิดด้วย `Esc` หรือคลิก `ยกเลิก`, และมี Focus Trap ภายใน Modal เสมอ

### 3.5 Navigation Bars, Collapsible Sidebar & Logo Placement Standards
1. **สเปก 5 รูปแบบ Navigation Bar & Hard Constraints (เลือกตามบริบทใน `frontend-design`):**
   - **Top Navigation Bar:** สูง `56px` (Mobile) / `64px` (Tablet+Desktop); โลโก้ชิดซ้าย, เมนูหลัก `5–7` รายการ, ช่องค้นหาและ Auth/บัญชีชิดขวา; ใช้พื้นทึบหรือ Blur เข้ม + ขอบล่าง `1px`
   - **Bottom Tab Bar (`< 768px` เท่านั้น):** สูง `56–64px` + `padding-bottom: env(safe-area-inset-bottom)`; บังคับ `3–5` รายการ; **ห้ามยืดเต็มความกว้างบน `≥ 768px`** และ **ห้ามใส่ Auth**
   - **Floating Bottom Pill (เฉพาะ B2C บน Tablet แนวตั้ง `768–1023px`):** `width: fit-content; max-width: 448–520px`, จัดกึ่งกลางจอ, สูง `56–64px`, ขอบมนเต็ม (`9999px`), ยกลอยจากขอบล่าง `16–24px` + Safe Area, Contrast ≥ `4.5:1` + ขอบบาง `1px`
   - **Navigation Rail (เฉพาะ Operational บน Tablet แนวตั้ง `768–1023px`):** ตรึงชิดซ้ายสูงเต็มจอ (`100dvh`), กว้างคงที่ **`72–80px`**, ขอบขวา `1px`; โลโก้ด้านบนสุด, เมนูหลัก `3–7` รายการ (ไอคอน `20–24px` + ป้ายสั้น `11–12px` + Active Pill Highlight สีอ่อนรองหลังไอคอน), เมนูตั้งค่า/โปรไฟล์ชิดล่างซ้าย
   - **Persistent Sidebar (`≥ 1024px`):** กางเต็ม **`240–260px`** พับเหลือขนาด Navigation Rail (**`72–80px`**) ได้; จัดกลุ่มตามสิทธิ์ (RBAC) โดยซ่อนรายการที่ไม่มีสิทธิ์
   - **Hard Navigation Constraints:** ห้ามมีปุ่ม Hamburger ที่ซ้ำซ้อนกับ Bottom Bar/Floating Pill/Navigation Rail (**No Dual Redundant Nav**); เป้ากดบนจอสัมผัส ≥ `44×44px`; ป้ายชื่อภาษาไทยสั้น (`≤ 10–12` ตัวอักษร) + `white-space: nowrap` ไม่หักบรรทัด; คอนเทนต์หลักเว้นระยะล่าง (`padding-bottom: ~96px`) และจัดการ Z-Index/Visibility ไม่ให้แถบล่างชนกับ Virtual Keyboard, Cookie Banner, Toast หรือ FAB
2. **Hamburger / Slide Sidebar & Drawer Contract (แก้ปัญหาเปิด-ปิดไม่ได้หรือค้าง):**
   - **Single Source of Truth & Breakpoint Reset:** แยก State ระหว่าง **Desktop Rail Collapse** (`240–260px ↔ 72–80px`) กับ **Mobile Off-Canvas Drawer** (`isMobileDrawerOpen`) ให้ขาดจากกัน และต้อง Auto-Reset Drawer + คืน Body Scroll Lock ทันทีเมื่อเปลี่ยน Breakpoint หรือเปลี่ยน Route
   - **Z-Index & Pointer Safety:** จัดลำดับชั้นชัดเจน (`Content < Sticky Header < Backdrop < Slide Drawer < Confirmation Modal`) — Backdrop ห้ามทับตัว Drawer และเมื่อ Drawer ปิดอยู่ต้องปิดการรับคลิก (`pointer-events: none` / `inert` / unmount) เพื่อไม่ให้ขวางปุ่ม Hamburger
   - **4 ช่องทางปิดบังคับ:** (1) ปุ่ม Toggle / `X` ที่มี Hit Area ≥ `44×44px` และไม่ถูกบัง, (2) คลิก Backdrop, (3) กดปุ่ม `Esc`, (4) Auto-Close อัตโนมัติเมื่อคลิกลิงก์เปลี่ยนหน้าบน Mobile
   - **Smooth Slide Physics:** ใช้ `transform: translateX(...)` (`180–220ms`, Ease-Out) สำหรับ Off-Canvas Drawer แทนการ Animate ตำแหน่งแบบกระตุก
3. **Brand & Logo Placement Standards (กฎการวางตำแหน่งโลโก้):**
   - **Single Anchor Rule (ห้ามวางโลโก้ซ้ำ 2 จุด):** หากแอปมี Sidebar ให้วางโลโก้มุมซ้ายบนของ **Sidebar Header** (ความสูง `56–64px` ตรงระดับเดียวกับ Sticky Top Bar) และ **ห้ามวางซ้ำบน Desktop Top Bar** (แสดงบน Top Bar เฉพาะ Mobile ตอน Sidebar ซ่อนอยู่); หากเป็น Top-Nav ให้วางซ้ายสุดตรงแนวกริดเนื้อหา; หน้า Auth วางเหนือหัวข้อฟอร์มพร้อมระยะหายใจ `24–32px`
   - **Proportional Sizing & Collapse Behavior:** ความสูงโลโก้ใน App Shell `24–32px`, รักษาสัดส่วนจริง (`object-fit: contain` ห้ามยืดบีบ), จัดแนวซ้ายตรงกับแกนไอคอนเมนูด้านล่าง; เมื่อพับ Sidebar แคบ (`72–80px`) ให้ซ่อน Wordmark เหลือเฉพาะ Brand Mark กึ่งกลาง (ห้ามตัดคำแหว่ง)
   - **Interactive & Theme-Safe:** โลโก้ต้องคลิกกลับหน้าหลักของ Role ปัจจุบันได้ และมองเห็นชัดทั้ง Light/Dark Mode

---

## ภาค 4: Silent Pre-Delivery Production Gate & Art Director Polish

ก่อนส่งมอบผลลัพธ์ทุกครั้ง ให้ AI ตรวจสอบตัวเองแบบเงียบครบทั้ง **5 ด่าน + Art Director Squint Test** โดยไม่ต้องแสดงรายการ Checklist ในคำตอบ เว้นแต่ผู้ใช้สั่งให้รายงาน (และส่งไม้ต่อเข้า [testing](../testing/SKILL.md) เมื่อ Implement เสร็จ):
1. **Zero Slop & Icon Discipline Gate:** ไม่มีไอคอนใส่พร่ำเพรื่อทุกหัวข้อ/การ์ด/ปุ่มรอง, ไม่มี `Sparkles`/เวทมนตร์กับสิ่งไม่ใช่ AI, ไม่มี Fake Status Dots, Badge ≤ 1 ชิ้น/Section, ไม่มี Gimmick Widgets และไม่มี Images of Text
2. **Data & Context-Aware Zero Gate:** ข้อมูลจริงอยู่ Above-the-Fold, ค่า `0` ตรงบริบทโดเมน (ซ่อนในร้านค้า/คอนเทนต์, แสดงในเฝ้าระวัง/ปฏิบัติการ), มี Timestamp กำกับข้อมูลสด และไม่ซ้อน Empty States เกิน 1 จุด
3. **Hierarchy, Affordance & Microcopy Gate:** Single Dominant Primary CTA ต่อโซน, สิ่งกดไม่ได้ไม่แต่งหน้าตาเหมือนปุ่ม, ข้อความปุ่มตรง State จริง (`เลือก` vs `เปลี่ยน`), และมี **Custom Confirmation Modal** ครบสำหรับ `Logout`/ธุรกรรม/ลบ
4. **Responsive, Nav & Shell Gate (`< 768px` / `768–1023px` / `1024–1279px` / `≥ 1280px`):** บาร์นำทางตรงตาม Context × Device Matrix (Public vs B2C Floating Pill vs Operational Navigation Rail `72–80px`), ไม่มี Bottom Bar ยืดเต็มความกว้างบน `≥ 768px`, ไม่มี Dual Redundant Hamburger, Auth อยู่นอก Bottom Bar, เป้ากด ≥ `44×44px`, เว้น `env(safe-area-inset-bottom)` + ระยะล่างคอนเทนต์ (`~96px`) ไม่ชน Keyboard/Toast/Cookie/FAB, ป้ายภาษาไทยใส่ `white-space: nowrap` ไม่หักบรรทัด, Sidebar/Hamburger เปิด-ปิดไม่ค้าง, โลโก้เป็น Single Anchor ไม่ซ้ำไม่ตัดคำ
5. **Contrast, Collision, Border Hygiene & Art Director 5-Second Squint Test:** ตรวจภาพเรนเดอร์จริงครบทั้ง `Mobile (< 768px)`, `Tablet แนวตั้ง (768–1023px)`, `Tablet แนวนอน (1024–1279px)` และ `Desktop (≥ 1280px)` — ผ่าน WCAG AA (≥ 4.5:1 / ≥ 3.0:1) + Dark Scrim ทับภาพ, ไม่มี Header ชน Hero, Banner/Modal ทึบไม่ทะลุ, ไม่มีปุ่มบีบหักบรรทัด, ไม่มีการ์ดขอบมนติดกัน/แถบสีชิดขอบ/กรอบซ้อน > 2 ชั้น, 5 วินาทีแรกสายตาตกที่จุดสำคัญทันทีพร้อม Whitespace ≥ 30% — **หากยังไม่ผ่าน บังคับทำ Visual Polish Pass รอบที่ 2** แบบเงียบๆ จนลงตัวก่อนส่งมอบ

---

## ทรัพยากรประกอบสกิล (`references/` · `assets/` · `scripts/`)

- Blueprint การประกอบ Production UI, โครงสร้าง CSS Semantic Variables และตารางเทียบ Prototype vs Production ดูได้ที่: [production-patterns-and-tokens.md](./references/production-patterns-and-tokens.md)
- งานวิจัยเชิงวิชาการ มาตรฐานอุตสาหกรรม และแหล่งอ้างอิงฉบับเต็มสำหรับกฎทั้ง 6 ข้อ ดูได้ที่: [research-and-standards.md](./references/research-and-standards.md)
- เทมเพลต CSS Semantic Tokens (ไร้สี Default ตายตัว พร้อม `prefers-reduced-motion`): [semantic-tokens.template.css](./assets/semantic-tokens.template.css)
- สคริปต์สแกนหา Dummy Text, Focus Outline Trap และ Reduced-Motion: [audit-ui-slop.sh](./scripts/audit-ui-slop.sh)
