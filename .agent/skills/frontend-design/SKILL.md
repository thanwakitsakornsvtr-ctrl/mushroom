---
type: skill
name: frontend-design
description: สถาปัตยกรรมประสบการณ์หน้าบ้าน: บริบทของแอป (App Context), User Journey, Page Flow, Page States, IA และ Content Design
---

# สถาปัตยกรรมประสบการณ์หน้าบ้าน (App Context, User Journey & Page Flow)

> **หัวใจสำคัญ:** การออกแบบหน้าบ้านที่ดีไม่ควรเริ่มต้นจากการหยิบ Component สำเร็จรูป (Navbar, Sidebar, Card) หรือปรับสีและแอนิเมชันทันที แต่ต้องเริ่มจาก **บริบทของแอปพลิเคชัน บทบาทผู้ใช้ เป้าหมายของภารกิจ เส้นทางข้ามหน้า (Page Flow) และสถานะของหน้าจอ** ก่อนส่งต่อให้ระบบภาพและสถาปัตยกรรมโค้ด

## บทบาทและขอบเขต (Scope & Boundary)

สกิลนี้ทำงาน **ก่อน** ขั้นตอนการออกแบบ Visual UI และการวางโครงสร้างโค้ด:
1. **`frontend-design` (สกิลนี้):** กำหนด *ใครใช้แอป ในบริบทแบบไหน หน้าจอเชื่อมโยงกันอย่างไร มี State อะไรบ้าง และใช้ภาษาสื่อสารอย่างไร*
2. **[ux-ui-design](../ux-ui-design/SKILL.md):** รับโครงสร้างหน้าจอและ Flow จากสกิลนี้ไปออกแบบ *สีเชิงความหมาย ฟอนต์ กริด ลำดับการมองเห็น สถานะคอมโพเนนต์ Responsive Ergonomics และ Motion Physics*
3. **[frontend-architecture](../frontend-architecture/SKILL.md):** รับทั้งบริบทสิทธิ์ผู้ใช้ (Role) และ Design System ไปวาง *Role-Isolated Client, State/API Layer และโครงสร้างโค้ด*

---

## ภาค 1: Purpose-Driven Design & App Context Blueprint

### 1.1 ก้าวข้าม Component-First & Template-First Anti-Pattern
ความผิดพลาดที่พบบ่อยที่สุดคือการเปิดไฟล์แล้ววาง Top Navbar, Sidebar ยาวเหยียด, Hero Banner หรือเอาโครงสร้าง **SaaS Landing Template** (Hero + Stats 4 ช่อง + การ์ดฟีเจอร์ + Badge) มาครอบทับทุกโปรเจกต์โดยยังไม่เข้าใจเป้าหมายจริง การออกแบบต้องยึดแนวคิด **Content-First & Utility-First** — ทุกพิกเซลบนหน้าจอต้องสื่อข้อมูล นำทาง หรือสนับสนุนการตัดสินใจ (หากสิ่งใดมีไว้เพียง "เติมที่ว่างให้ดูไม่โล่ง" ให้ตัดออกทันที) และตอบ 3 คำถามแกนกลางเสมอ:

```text
1. ผู้ใช้เข้ามาเพื่ออะไร? (User Intent & Goal)
   → ปัญหาหรือภารกิจหลักที่ผู้ใช้ต้องการทำให้สำเร็จในหน้านี้คืออะไร
2. ผู้ใช้ต้องการข้อมูลอะไร? (Information Need)
   → อะไรคือข้อมูลสำคัญที่จำเป็นต่อการประเมินสถานการณ์และการตัดสินใจ
3. ผู้ใช้ควรทำสิ่งใดต่อไป? (Next Logical Action)
   → อะไรคือก้าวถัดไปที่ระบบควรชี้นำอย่างชัดเจน สะดวก และไม่สับสน
```

| มิติการพิจารณา | Component-First (ควรเลี่ยง) | Purpose-First (แนวทางเชิงวิศวกรรม) |
| --- | --- | --- |
| **จุดตั้งต้น** | เลือก Component สำเร็จรูปมาวาง (Navbar, Sidebar, Card) | วิเคราะห์บริบทแอป เป้าหมายผู้ใช้ และภารกิจหลัก |
| **โครงสร้างหน้าจอ** | ยัดข้อมูลลงตามบล็อกของ Component ที่มี | ออกแบบ Information Architecture และ Flow ตาม Cognitive Flow |
| **ผลลัพธ์ที่ได้** | หน้าจอรกรุงรัง เต็มไปด้วยสิ่งรบกวนที่ไม่ได้ใช้ | หน้าจอมุ่งเน้น นำสายตา และพาไปสู่เป้าหมายตรงจุด |

### 1.2 App Context Classification (การจำแนกบริบทของแอปพลิเคชัน)
บริบทของแอปเป็นตัวกำหนดความหนาแน่นข้อมูล ความเข้มงวดของ Flow และระดับความโปร่งใสที่จำเป็น:

| ประเภทบริบทแอป (App Context) | เป้าหมายหลัก (Primary Goal) | ความซับซ้อนของ Flow | Information Density | ระดับ Trust & Guardrails | Navigation Pattern ที่แนะนำ | Auto Visual Profile |
| --- | --- | --- | --- | --- | --- | --- |
| **Internal Enterprise / Back-Office** | ทำงานซ้ำให้เร็ว แม่นยำ ลด Human Error | สูง (Multi-role, Approval, Bulk actions) | สูง (Table, Filters, Keyboard shortcuts) | สูง (Audit log, Confirm destructive action) | Sidebar / Command Palette (`Cmd+K`) + Breadcrumbs | `Profile A: Precision Production` |
| **High-Stakes (การเงิน / สุขภาพ / ตัดสินใจ)** | ความถูกต้อง ตรวจสอบย้อนหลังได้ ปลอดภัย | ปานกลาง–สูง (Verification steps) | ปานกลาง–สูง (ชัดเจน ไม่ซ่อนข้อมูลสำคัญ) | สูงสุด (Data provenance, Freshness, Explicit error) | Structured Linear Flow + Persistent Status Bar | `Profile A: Precision Production` |
| **SaaS Workspace / Productivity** | โฟกัสกับเนื้องาน สร้าง/จัดการผลงานต่อเนื่อง | ปานกลาง (Workspace + Contextual tools) | ปานกลาง (สมดุลระหว่างเครื่องมือกับ Canvas) | ปานกลาง–สูง (Auto-save, Undo/Redo) | Collapsible Sidebar + Off-Canvas Drawer + `Cmd+K` | `Profile A: Precision Production` |
| **Consumer / Public Web** | ค้นพบคุณค่าเร็ว เข้าใจทันที ตัดสินใจคล่อง | ต่ำ–ปานกลาง (Short funnel, Low friction) | ต่ำ–ปานกลาง (Whitespace สูง นำทางชัดเจน) | ปานกลาง (Social proof, Clear CTA & Pricing) | In-Content Navigation / Card-Driven / Top Bar กระชับ | `Profile B: Editorial & Consumer` |

> **Auto-Trigger:** คอลัมน์ `Auto Visual Profile` ด้านบนจะส่งค่าไปเลือก Visual Profile ใน [ux-ui-design](../ux-ui-design/SKILL.md) โดยอัตโนมัติในขั้นตอนออกแบบและสร้าง UI

### 1.3 Core UX Processes & ตำแหน่งใน SDLC
ในทางวิศวกรรมมี 4 กระบวนการที่ทำงานร่วมกัน:
- **User Research:** ศึกษาผู้ใช้จริงว่าคือใคร มีพฤติกรรมอย่างไร
- **Contextual Inquiry:** ศึกษาผู้ใช้ในสภาพแวดล้อมการทำงานจริงและข้อจำกัดที่มี
- **User-Centered Design (UCD):** ออกแบบโดยยึดผู้ใช้เป็นศูนย์กลาง
- **Human-Computer Interaction (HCI):** ศึกษาปฏิสัมพันธ์และความง่ายในการควบคุมระบบ

**Context of Use Analysis** ต้องตอบ 7 คำถามก่อนวาง Flow: (1) ใครใช้? (2) ต้องการทำอะไรให้สำเร็จ? (3) ใช้ในสภาพแวดล้อมใด? (4) ทักษะเทคโนโลยีระดับใด? (5) มีข้อจำกัดอะไร? (6) คุ้นเคยกับรูปแบบใดมาก่อน? (7) อะไรทำให้งานเร็วขึ้นหรือผิดพลาดง่ายขึ้น?

```text
Software Development Lifecycle (SDLC) & Skill Mapping
├── 1. Requirements Engineering     ◀── [business-analysis] Domain Research, FR, Business Rules & Clarification
├── 2. UX Research & Analysis       ◀── [frontend-design] Context of Use, 7-Dim Role Analysis, Journey
├── 3. UX / Interaction Design      ◀── [frontend-design] IA, Page Flow, 6 Page States, Terminology
├── 4. UI Design & Motion           ◀── [ux-ui-design]    Design Tokens, 6 Rules, Craft, Interactive States
├── 5. Implementation               ◀── [frontend-architecture] Role-Isolated Client, State/API, Build
└── 6. Evaluation                   ◀── [frontend-design] Usability Validation & Outcome Metrics
```

### 1.4 กรอบวิเคราะห์ผู้ใช้ 7 มิติ (7-Dimension User Analysis)
สำหรับระบบที่มีหลายบทบาท (Multi-Role) ให้วิเคราะห์แต่ละบทบาทผ่าน 7 มิติเดียวกัน:
1. **Goals:** เป้าหมายปลายทางที่ผู้ใช้ต้องการบรรลุ (ตัวกำหนดว่าอะไรต้องเข้าถึงง่ายที่สุด)
2. **Tasks:** แยกงานที่ทำบ่อย งานสำคัญ และงานซับซ้อน (งานบ่อยต้องน้อยขั้นตอน งานเสี่ยงต้องมีการยืนยัน)
3. **Context:** อุปกรณ์ (มือถือ/คอมพ์), สภาพแวดล้อม (ระหว่างปฏิบัติงาน/นั่งโต๊ะ), ความเสถียรเน็ต, แรงกดดันด้านเวลา
4. **Mental Model:** ผู้ใช้เรียกสิ่งต่าง ๆ ว่าอะไร คาดหวังเมนูตรงไหน เคยชินกับระบบแบบใด
5. **Knowledge & Skills:** ระดับความเชี่ยวชาญเทคโนโลยี (เพื่อปรับระดับคำอธิบาย ตัวอย่างในฟอร์ม และลดการจำข้ามหน้า)
6. **Pain Points:** อุปสรรคที่ทำให้ช้าหรือพลาด (แยกให้ออกว่าเกิดจาก IA/Flow ไม่ดี หรือ Visual ไม่ชัด)
7. **Frequency & Criticality:** งานทำบ่อยเน้นความเร็ว ส่วนงานผลกระทบสูงเน้นความถูกต้อง ปลอดภัย และตรวจสอบได้

### 1.5 กฎความเรียบง่ายและงบประมาณข้อมูลต่อหน้าจอ (Simplicity & Information Budget — Hard Caps)
เพื่อแก้ปัญหาหน้าจอรกรุงรังและอาการ "พยายามยัดทุกข้อมูลลงในหน้าเดียว" ให้บังคับใช้เพดานความจุ (Hard Caps) ต่อไปนี้กับทุกหน้าจอ:
- **1 Page = 1 Primary Job:** หนึ่งหน้าจอมีภารกิจหลักเพียง 1 อย่าง หากมีมากกว่า 1 ภารกิจให้แยกหน้า, Tab หรือ Slide-Over Drawer
- **Hard Caps (เพดานห้ามเกินต่อหน้าจอ):**
  - **Page Sections:** ไม่เกิน `2–3` โซนหลักต่อหน้า *(ใส่ Metric Strip เฉพาะหน้าที่ต้องตัดสินใจจากยอดรวมจริง ห้ามใส่ทุกหน้า)*
  - **Table Columns:** แสดงบนตารางหน้าหลักไม่เกิน `5–6` คอลัมน์ที่สำคัญต่อการสแกน — ฟิลด์รายละเอียดที่เหลือให้ย้ายไปอยู่ใน **Detail Drawer** เมื่อคลิกแถว
  - **Card Content:** การ์ด 1 ใบแสดงข้อมูลไม่เกิน `3–4` จุด (หัวข้อหลัก + 1 ค่าสำคัญ + 1–2 Meta) ห้ามยัด Tag หรือปุ่มจำนวนมากลงในใบเดียว
  - **Toolbar Visible Filters:** แสดงด้านนอกไม่เกิน `2–3` ตัวกรองหลัก ที่เหลือรวมไว้ในปุ่ม `ตัวกรองเพิ่มเติม`
  - **Form Section:** ไม่เกิน `5–7` ฟิลด์ต่อกลุ่ม ฟิลด์เสริมให้ซ่อนไว้ใต้ `ตั้งค่าเพิ่มเติม`
- **Mandatory Subtraction Pass (กฎตัดออกก่อนส่งต่อ):** ตรวจทุกองค์ประกอบในหน้าจอด้วยคำถามว่า *"ถ้าตัดชิ้นนี้ออกหรือย้ายเข้า Drawer ผู้ใช้ยังทำภารกิจหลักได้ไหม?"* — **ถ้าได้ ให้ตัดออกหรือย้ายเข้า Drawer ทันที**

---

## ภาค 2: User Journey & Page Flow Engineering

### 2.1 End-to-End User Journey (5 ระยะ)
ทุกฟีเจอร์สำคัญต้องออกแบบให้ครบทั้ง 5 ระยะของเส้นทางผู้ใช้ ไม่ใช่เฉพาะหน้าจอหลักหน้าเดียว:

```text
[1. Entry & Trigger] ──► [2. Orientation & Discovery] ──► [3. Core Task Execution]
                                                                    │
[5. Next Loop / Recovery] ◄── [4. Confirmation & Outcome] ◄─────────┘
```

1. **Entry & Trigger:** ผู้ใช้เข้ามาจากจุดใด (Direct URL, Notification, Dashboard CTA, Search) พร้อมบริบทอะไรติดมาด้วย
2. **Orientation & Discovery:** ทันทีที่เปิดหน้า ผู้ใช้รู้หรือไม่ว่า *อยู่ที่ไหน ทำอะไรได้ และต้องเริ่มตรงไหน*
3. **Core Task Execution:** ลำดับการกรอก เลือก ตรวจสอบ หรือตัดสินใจ โดยลดความเสี่ยงของความผิดพลาด
4. **Confirmation & Outcome:** ผลลัพธ์หลังทำรายการสำเร็จ (Feedback ชัดเจน, แสดงผลที่เปลี่ยนไป, มีทางเลือกไปต่อ)
5. **Next Loop / Recovery:** หากทำผิด กดย้อนกลับ เน็ตหลุด หรืออยากทำงานชิ้นถัดไป ระบบพาต่ออย่างไรโดยไม่เสียข้อมูล

### 2.2 Page Flow Design Rules (กฎการออกแบบเส้นทางข้ามหน้า)

#### A. เกณฑ์เลือกรูปแบบ Flow (`Single-Page` vs `Multi-Step Wizard` vs `Drawer/Modal`)
เชื่อมโยงกับ **Hick-Hyman Law** และ **Progressive Disclosure** ในระดับ Flow:

| รูปแบบ Flow | ใช้เมื่อ | ข้อห้าม / จุดระวัง |
| --- | --- | --- |
| **Single-Page Flow** | งานมีไม่เกิน 1–2 กลุ่มข้อมูล ผู้ใช้ต้องเห็นภาพรวมเพื่อเปรียบเทียบและตัดสินใจในหน้าเดียว | ห้ามอัดฟิลด์หรือทางเลือกเกินจำเป็นจนเกิด Cognitive Overload |
| **Multi-Step Wizard** | งานซับซ้อนมีหลายขั้นตอนต่อเนื่อง ข้อมูลขั้นหลังขึ้นกับขั้นก่อนหน้า หรือเป็น High-Stakes (เช่น ชำระเงิน/อนุมัติ) | ต้องแสดง Step Indicator, บันทึก Draft ได้, ย้อนแก้ขั้นก่อนหน้าได้โดยข้อมูลไม่หาย |
| **Drawer / Modal Overlay** | งานย่อยที่ต้องอ้างอิงบริบทหน้าหลักอยู่ (เช่น Quick Create, ดูรายละเอียด, ยืนยันลบ) | ห้ามซ้อน Modal ทับ Modal และห้ามใช้กับ Form ยาวที่เสี่ยงปิดพลาดแล้วข้อมูลหาย |

#### B. กฎความสมบูรณ์ของการเปลี่ยนหน้าและ Routing (Transition & Routing Integrity)
1. **Entry & Exit Points ชัดเจน:** ทุกหน้าจอต้องมีจุดเข้าหลักและทางออกที่คาดเดาได้ ไม่มี Dead-End Page (หน้าทางตันที่ไม่มีปุ่มกลับหรือทางไปต่อ)
2. **URL & Deep-Linking State:** สถานะสำคัญของหน้าจอ (เช่น Tab ที่เลือก, Filter, Search Query, Pagination, Item ID) ควรสะท้อนอยู่ใน URL เพื่อให้แชร์ลิงก์ กด Refresh หรือกดปุ่ม Back ของเบราว์เซอร์แล้วกลับมาที่เดิมได้ถูกต้อง
3. **Back / Cancel & Unsaved-Changes Guard:** หากผู้ใช้กรอกข้อมูลค้างไว้แล้วกดย้อนกลับหรือปิดหน้า ต้องมีกลไกเตือนหรือบันทึก Draft อัตโนมัติ
4. **Role / Permission Guards & Redirects:** ระบุชัดว่าหากผู้ใช้ไม่มีสิทธิ์เข้าหน้านี้ (หรือ Session หมดอายุ) จะ Redirect ไปหน้าใด พร้อมรักษา `returnUrl` หลังล็อกอินใหม่ (สอดคล้องกับ Role-Isolated Client ใน `frontend-architecture`)
5. **Post-Action Destination:** กำหนดล่วงหน้าว่าหลัง Create / Update / Delete / Submit สำเร็จ ระบบจะพาผู้ใช้ไปหน้า Detail, กลับหน้า List พร้อม Highlight รายการใหม่, หรือเริ่มสร้างรายการถัดไปทันที
6. **Mandatory Confirmation Modal Guard:** ทุกการกระทำที่เป็นธุรกรรมสำคัญ (ชำระเงิน, อนุมัติ, ยืนยันคำสั่ง), การออกจากระบบ (**Logout**), การลบ/เพิกถอนข้อมูล (**Delete / Revoke**), หรือการทิ้งข้อมูลที่ยังไม่ได้บันทึก **ต้องผ่าน Custom Confirmation Modal ก่อนดำเนินการเสมอ** — ห้ามสั่งทำงานทันทีจากการกดปุ่มครั้งเดียว และห้ามใช้ Pop-up พื้นฐานของเบราว์เซอร์ (`window.confirm` / `alert`)

> **เทมเพลตพร้อมใช้:** ดูรูปแบบตารางสรุป **Page Flow & 6 Page States Spec** ได้ใน [ux-audit-and-terminology-templates.md](./references/ux-audit-and-terminology-templates.md)

---

## ภาค 3: Page State Completeness — 6 สถานะบังคับของทุกหน้าจอ

**กฎเหล็ก:** ห้ามออกแบบเฉพาะ Happy Path (`Ideal State`) ทุกหน้าจอและทุก Flow สำคัญต้องนิยามพฤติกรรมครบทั้ง **6 สถานะ**:

| # | สถานะของหน้าจอ | สิ่งที่ต้องออกแบบในระดับ Flow & UX |
| --- | --- | --- |
| 1 | **Ideal / Normal** | ข้อมูลครบ แสดง Primary CTA และเส้นทางไปขั้นถัดไปชัดเจน |
| 2 | **Loading** | แยก **Initial Load** (ใช้โครง Skeleton คงโครงสร้างหน้าไม่ให้กระโดด) กับ **Background Refresh / Action Pending** (ไม่บล็อกทั้งหน้าถ้าไม่จำเป็น และกันกด Submit ซ้ำ) |
| 3 | **Empty** | แยก 2 กรณีเสมอ: **(ก) First-Time Empty** (ยังไม่เคยมีข้อมูล → อธิบายคุณค่า + ปุ่ม Primary CTA เริ่มสร้าง) และ **(ข) Zero Search/Filter Results** (ไม่พบตามเงื่อนไข → แนะนำวิธีปรับหรือปุ่ม Clear Filters) |
| 4 | **Error** | แยก **Recoverable Error** (เช่น Validation, Network timeout → ระบุตำแหน่งผิดพลาด + ปุ่ม Retry โดยคงข้อมูลที่กรอกไว้) กับ **System/Fatal Error** (404/500 → บอกสาเหตุตรงไปตรงมา + ทางกลับจุดปลอดภัย) |
| 5 | **Partial / Degraded / Offline** | เมื่อข้อมูลบาง Widget โหลดไม่สำเร็จหรือสัญญาณขาด: ให้ส่วนที่พร้อมใช้งานยังทำงานต่อได้ พร้อมแสดงสถานะ Stale Data / เวลาอัปเดตล่าสุด และปุ่มโหลดซ้ำเฉพาะส่วน |
| 6 | **Restricted / Role-Based** | เมื่อสิทธิ์ไม่เพียงพอ สถานะ Locked หรือ Read-Only: อธิบายเหตุผลสั้นๆ ชัดเจน ซ่อนหรือปิด Action ที่ทำไม่ได้อย่างมีเหตุผล และบอกช่องทางขอสิทธิ์หรือติดต่อผู้ดูแล (ถ้าเหมาะสม) |

*(หมายเหตุ: การกำหนดหน้าตา Visual, Skeleton, Focus, และ Error Token ของแต่ละ State ให้ส่งต่อไปยัง [ux-ui-design](../ux-ui-design/SKILL.md))*

### 3.1 Data-Driven & Context-Aware States (ข้อมูลจริงมาก่อนและการจัดการค่า `0`)
1. **Above-the-Fold Real Data First:** ดันข้อมูลจริงที่พร้อมใช้งานหรือสถานะภาพรวมขึ้นไว้ในระดับสายตาแรก (Above the fold) ก่อนส่วนตั้งค่าหรือกล่องที่ยังไม่มีข้อมูล
2. **Context-Aware Zero Handling (จัดการค่า `0` ตามบริบทโดเมน):**
   - *โดเมนการตลาด / คอนเทนต์ / ร้านค้า:* **ห้าม** แสดงแถบ KPI ที่มีค่า `0` (เช่น `0 โปรโมชั่น`, `0 กิจกรรม`) หรือข้อมูลที่ยังไม่สมบูรณ์ (< 50%) — ให้ซ่อนช่องนั้นหรือยุบแถบ KPI ด้วย Conditional Rendering แล้วดันรายการที่ใช้ได้จริงขึ้นมาแทน
   - *โดเมนแจ้งเตือน / เฝ้าระวัง / ระบบปฏิบัติการ:* **ต้อง** แสดงค่า `0` ในฐานะสัญญาณยืนยันสถานะปกติ (All-clear signal เช่น `แจ้งเหตุวิกฤต 0`) เพื่อให้ผู้ใช้มั่นใจว่าปลอดภัย
3. **No Stacked Empty States + Smart Default:** **ห้าม** แสดงกล่องข้อความ `"ยังไม่มีข้อมูล / กรุณาเลือก..."` ซ้อนต่อกันเกิน 1 จุด หากมีตัวเลือกเริ่มต้นที่เป็นประโยชน์ (Smart Default) ให้โหลดมาแสดงทันที และซ่อนกล่องย่อยที่ยังไม่มีข้อมูลจนกว่าผู้ใช้จะเลือกเงื่อนไข

---

## ภาค 4: Information Architecture (IA) & Dynamic Navigation Design

### 4.1 ปลดล็อกจากการยึดติด Standard Navbar & Sidebar
หลังเข้าใจบริบทแอปและ Page Flow แล้ว ให้จัดทำ Information Architecture (โครงสร้างข้อมูลและความสัมพันธ์ระหว่างหน้า) โดยเลือกวิธีนำทางที่รับใช้ประสบการณ์ผู้ใช้มากที่สุด ไม่จำเป็นต้องใส่ Top Navbar หรือ Sidebar เสมอไป:

1. **In-Content Navigation:** ร้อยเรียงลิงก์และทางไปต่ออยู่ภายในเนื้อหาโดยตรง ให้ผู้ใช้เคลื่อนที่ตามลำดับความคิดและภารกิจ
2. **Card-Driven Navigation:** การ์ดสรุปบริบทที่ทำหน้าที่เป็นทั้งจุดประเมินสถานการณ์และประตูเข้าสู่ฟังก์ชันเชิงลึก
3. **Contextual & Off-Canvas Menu:** เมนูแบบเรียกใช้เมื่อจำเป็น เช่น Drawer, Slide-out Panel, Floating Action Dock หรือ Command Palette (`Cmd+K`) เพื่อคืนพื้นที่หน้าจอให้เนื้อหาหลัก

### 4.2 เกณฑ์เลือกรูปแบบ Navigation ตาม "บริบทของระบบ × ขนาดอุปกรณ์" (Context × Device Matrix)
ห้ามใช้โครงสร้างบาร์แบบเดียวกันทุกโปรเจกต์ — ให้เลือกรูปแบบ Navigation ตามลักษณะการใช้งานหลักของระบบและขนาดหน้าจอ:

| บริบทของระบบ | Mobile (`< 768px`) | Tablet แนวตั้ง (`768–1023px`) | Tablet แนวนอน & Desktop (`≥ 1024px`) | เป้าหมายหลัก |
| --- | --- | --- | --- | --- |
| **1. เว็บสาธารณะ / คอนเทนต์ / พรีเซนต์** *(Landing, ข่าว, คอร์ส, เว็บองค์กร)* | **Top Header + Drawer/Sheet Menu** *(ไม่มี Bottom Bar)* | **Top Navigation Bar** *(แสดงลิงก์หลักบนแถบบน)* | **Top Navigation Bar** *(เต็มรูปแบบ + Search/Auth ขวาบน)* | รักษาพื้นที่แนวตั้งในการอ่านและตรงความคุ้นเคยเว็บทั่วไป |
| **2. แอปฝั่งลูกค้า / เสพสื่อ (B2C Consumer App)** *(สะสมแต้ม, ร้านค้า, ฟีด, สตรีมมิ่ง)* | **Bottom Tab Bar** *(ชิดขอบล่าง `3–5` แท็บ)* | **Floating Bottom Pill** *(แคปซูลลอยกึ่งกลางจอ ไม่ยืดเต็มความกว้าง)* | **Top Navigation Bar** หรือ **Collapsible Sidebar** *(ขึ้นกับโครงสร้างฟีด)* | คง Muscle Memory ข้ามมือถือ-แท็บเล็ต และไม่กินความกว้างสื่อแนวนอน |
| **3. แอปทำงานประจำ / ตามบทบาท (Operational / Admin)** *(จัดการร้านค้า, Dashboard, Back-office)* | **Bottom Tab Bar** *(`3–4` งานหลัก) + More Sheet* | **Navigation Rail ด้านซ้าย** *(แถบแนวตั้งแคบ `72–80px` ชิดขอบซ้าย)* | **Persistent Sidebar ด้านซ้าย** *(`240–260px` พับเหลือ `72–80px` ได้)* | สลับงานในคลิกเดียว คืนพื้นที่แนวตั้งให้ตาราง และรองรับเมนูแยกสิทธิ์ (RBAC) |

*(หมายเหตุ: สำหรับงานภารกิจเดียว/Onboarding แบบ Linear Workflow ให้ใช้ In-Content Navigation + Stepper ซ่อน Global Menu; ส่วน Dashboard หลายโดเมนเสริมด้วย Card-Driven Navigation และ Command Palette `Cmd+K` ได้)*

> **กฎเหล็กด้านการค้นพบและการเข้าถึง (Discoverability & Accessibility Rule):** แม้จะซ่อนเมนูหรือนำทางแบบ Contextual **ต้องรักษาความสามารถในการค้นพบและการเข้าถึงฟังก์ชันสำคัญไว้เสมอ** ผู้ใช้ต้องไม่หลงทาง ติดกับดัก หรือต้องเดาทางออก

### 4.3 กฎโครงสร้างการนำทางและสไลด์ (Navigation Placement & Carousel Rules)
- **ห้ามมีเมนูนำทางซ้ำซ้อน (No Dual Redundant Navigation):** หากแสดง Bottom Tab Bar, Floating Pill หรือ Navigation Rail อยู่แล้ว **ห้าม** แสดงปุ่ม Hamburger Menu ที่มีรายการลิงก์ชุดเดียวกันซ้ำมุมขวาบนอีก
- **แยก Auth ออกจาก Bottom Tab Bar:** ห้ามนำ `เข้าสู่ระบบ` / `สมัครสมาชิก` / `ออกจากระบบ` ไปวางในแถบเมนูหลักด้านล่าง — ให้ย้ายไปไว้มุมขวาบนของ Top Header หรือเมนูบัญชีผู้ใช้เท่านั้น
- **โควตาจำนวนเมนู, RBAC Hidden และความยาวป้ายภาษาไทย:** Bottom Tab Bar บังคับ `3–5` ปลายทางหลัก (`< 3` ใช้ Top Tab, `> 5` ยุบเข้า `"เพิ่มเติม"`), Top Bar `5–7` รายการ, Navigation Rail `3–7` รายการ; เมนูที่ Role ไม่มีสิทธิ์ให้ซ่อน (**RBAC Hidden**) และป้ายเมนูภาษาไทยต้องสั้น `≤ 10–12` ตัวอักษร (เช่น `หน้าแรก`, `ร้านค้า`, `แต้มของฉัน`)
- **Category Tabs ที่คาดเดาได้:** วาง Navigation หลักไว้ตำแหน่งคาดเดาง่ายด้านบนสุด และหากมีแท็บหมวดหมู่ต้องแสดง Active ชัดเจน (เช่น เส้นขีดใต้สีแบรนด์) โดยไม่ตัดข้อความหลุดขอบจอโดยไร้สัญญาณว่าเลื่อนได้
- **จำกัดสไลด์และดันการค้นหาขึ้นก่อน:** **ห้าม** สร้าง Carousel เกิน `3` สไลด์; หากเป็นแพลตฟอร์มค้นหาข้อมูล/คอร์ส/รายการสินค้า ให้ดันช่องค้นหาและเนื้อหาจริงขึ้นมาสำคัญกว่าแบนเนอร์การตลาดขนาดใหญ่

---

## ภาค 5: Terminology, Content Design & Design for Trust

### 5.1 Terminology Consistency & UX Writing
ความสม่ำเสมอของภาษาเป็นส่วนหนึ่งของ Usability ไม่ใช่แค่การตกแต่งคำ:
- **Terminology Consistency:** เรียกสิ่งเดียวกันด้วยคำเดียวกันทั้งระบบ (เมนู ปุ่ม หัวข้อ ฟอร์ม แจ้งเตือน) แต่หากกระบวนการธุรกิจแยก 2 สถานะออกจากกันชัดเจน ต้องใช้คำที่สะท้อนความต่างนั้น
- **Information Architecture + Mental Model:** ชื่อเมนูและหัวข้อต้องตรงกับวิธีคิดของผู้ใช้ อย่าผลักภาระให้ผู้ใช้ต้องเดาว่าคำสองคำหมายถึงสิ่งเดียวกันหรือไม่
- **Content Design / UX Writing:** เลือกคำสำหรับปุ่ม สถานะ และ Error Message เพื่อนำทางให้ผู้ใช้ทำถูกขั้นตอน
- **State-Accurate Microcopy:** ป้ายปุ่มต้องสะท้อนสถานะปัจจุบันจริง (เช่น ถ้ายังไม่เลือกค่า ต้องเขียนว่า `"เลือกพื้นที่"` ไม่ใช่ `"เปลี่ยนพื้นที่"`)
- **Toggle Proximity:** ปุ่มเปิด/ปิดการแสดงผลต้องอยู่ติดกับส่วนที่ควบคุมโดยตรง และ **ห้าม** แสดงคำว่า `"ซ่อน..."` เมื่อเนื้อหาส่วนนั้นอยู่นอกหน้าจอแรก
- **Natural Utility Language:** หลีกเลี่ยงคำโปรยการตลาดแบบกว้างๆ ฟุ่มเฟือย ให้ใช้ภาษาสั้น ตรงประเด็น และสื่อถึงสิ่งที่ผู้ใช้ทำได้จริง

### 5.2 การแยก 3 ระดับภาษาในระบบ

| ระดับภาษา | ตัวอย่าง | จุดประสงค์ |
| --- | --- | --- |
| **ภาษาของผู้ใช้ (User Language)** | รายการที่ฉันสร้าง / รอดำเนินการ | แสดงบนหน้าจอให้ผู้ใช้เข้าใจตรงกับงานที่ทำ |
| **ภาษาธุรกิจ (Domain Language)** | ใบสั่งงาน / การลงทะเบียน / ใบแจ้งหนี้ | ระบุแนวคิดและกฎของระบบให้ชัดเจนตรงกัน |
| **ภาษาทางเทคนิค (Technical Language)** | `Order` / `Enrollment` / `PENDING` | ใช้ในโค้ด API และเอกสารเทคนิค (ห้ามรั่วสู่หน้าจอผู้ใช้โดยตรง) |

สร้างตาราง **UX Terminology Standard** 6 ช่อง (`Concept`, `Preferred Term`, `Definition`, `Usage`, `Avoid`, `Example`) ตามคำศัพท์จริงของแต่ละโปรเจกต์ — ดูขั้นตอนมาตรฐาน 7 ขั้นและตารางบันทึกปัญหาได้ใน [ux-audit-and-terminology-templates.md](./references/ux-audit-and-terminology-templates.md)

### 5.3 Design for Trust (สถาปัตยกรรมความน่าเชื่อถือและความโปร่งใส)
ในระบบที่มีผลกระทบสูง (High-Stakes) หรือระบบสนับสนุนการตัดสินใจ ความสวยงามไม่อาจชดเชยความไม่น่าเชื่อถือได้ ต้องออกแบบ 3 กลไกนี้ในระดับข้อมูลและ Flow:
1. **Data Provenance & Source Attribution:** ระบุแหล่งที่มาของข้อมูลชัดเจน (มาจากเซนเซอร์ใด ระบบใด หรือตรวจสอบโดยใคร) และเข้าถึงประวัติย้อนหลัง (Audit Trail / Activity Log) ได้สะดวก
2. **Timestamp & Freshness:** แสดงเวลาอัปเดตล่าสุดชัดเจน (เช่น "อัปเดตเมื่อ 2 นาทีที่แล้ว") และแจ้งเตือนทันทีหากข้อมูลไม่ใช่ Real-time หรือการเชื่อมต่อล่าช้า
3. **Transparent Feedback & Error Recovery:** อธิบายข้อผิดพลาดด้วยภาษาตรงไปตรงมา ระบุสาเหตุจริง พร้อมแนวทางแก้ไขที่ผู้ใช้ทำได้ทันที

---

## ภาค 6: Role-Based UX Audit, Validation & Handoff Contract

### 6.1 กระบวนการ Role-Based UX Audit (5 ระยะ)
สำหรับระบบที่มีฟังก์ชันแล้วแต่ UX ยังไม่ลงตัว ให้ตรวจประเมินแยกตาม Role:
`1. Role & Context Analysis (7 มิติ)` → `2. Existing UX Audit (ปัญหา + หลักฐาน + ความรุนแรง)` → `3. UX Architecture (IA & Page Flow ใหม่)` → `4. UI Prototype (ส่งต่อ ux-ui-design)` → `5. Usability Validation (วัดผลจริง)`

### 6.2 Outcome-Driven Evaluation & Usability Validation
ความสวยงามหรือความแปลกใหม่ไม่ใช่เป้าหมายสูงสุด — การตัดสินใจต้องปราศจาก **Developer Bias** และวัดผลด้วยหลักฐานจากการใช้งานจริงของแต่ละ Role ผ่าน Validation Loop (`Interactive Prototype → Real User Testing in Real Context → Empirical Metrics → Iterate`):
- **Task Completion Rate:** ผู้ใช้ทำภารกิจสำเร็จด้วยตนเองได้หรือไม่
- **Time-to-Action:** ค้นหาข้อมูลหรือดำเนินการตามเป้าหมายได้เร็วแค่ไหน
- **Error Frequency & Confusion Points:** จุดใดที่ผู้ใช้ชะงัก ลังเล หรือเข้าใจผิด

### 6.3 Handoff Checklist (ส่งต่อ `ux-ui-design` และ `frontend-architecture`)
ก่อนเริ่มออกแบบ Visual Tokens หรือเขียนโค้ด ต้องสรุปรายการต่อไปนี้ให้ชัดเจน:
- [ ] **App Context & Role Matrix:** ประเภทบริบทแอป และผลวิเคราะห์ 7 มิติของทุก Role
- [ ] **IA & Navigation Model:** Sitemap, ลำดับชั้นข้อมูล และรูปแบบการนำทางที่เลือกพร้อมเหตุผล
- [ ] **Page Flow Spec:** เส้นทางข้ามหน้า, Entry/Exit points, URL state, Permission guards, Custom Confirmation Modals (Logout/ธุรกรรม/ลบ) และ Post-action destination
- [ ] **6 Page States Spec:** พฤติกรรมของทุกหน้าจอในสถานะ Ideal, Loading, Empty, Error, Partial/Offline และ Restricted
- [ ] **Simplicity Budget & Subtraction Pass:** ตรวจว่าทุกหน้าจอไม่เกิน Hard Caps (`1 Page = 1 Job`, คอลัมน์ตาราง ≤ `5–6`, ย้ายรายละเอียดรองเข้า Drawer) และตัดองค์ประกอบส่วนเกินออกแล้ว
- [ ] **Visual Profile, App Shell & Realistic Data:** ระบุ Auto Visual Profile (`Profile A` หรือ `Profile B`), โครง App Shell (Header/Toolbar/Drawer) และขอบเขตข้อมูลโดเมนจริงที่ไม่ใช่ Mockup ปลอม
- [ ] **Terminology Glossary & Trust Requirements:** ตารางคำศัพท์มาตรฐาน 6 ช่อง, ข้อความ Error/Empty และเงื่อนไข Freshness/Audit Trail (ถ้ามี)

---

## ทรัพยากรประกอบสกิล (`references/` · `assets/` · `scripts/`)

- ชุดเอกสาร UX Engineering 10 รายการ, เทมเพลต UX Terminology (6 รายการ + 7 ขั้นตอน), วงจร UX Engineering 10 ขั้น, เทมเพลต **Page Flow & 6 Page States Spec**, และรายการอ้างอิงวิชาการ ดูได้ที่: [ux-audit-and-terminology-templates.md](./references/ux-audit-and-terminology-templates.md)
- ชุดเทมเพลตพร้อมใช้ (App Context, Role 7 มิติ, Flow & 6 States Card): [page-flow-and-context-kit.md](./assets/page-flow-and-context-kit.md)
- สคริปต์ตรวจสอบความครบถ้วนของไฟล์ Spec (3 คำถาม, Visual Profile, 6 Page States): [check-flow-spec.sh](./scripts/check-flow-spec.sh)
