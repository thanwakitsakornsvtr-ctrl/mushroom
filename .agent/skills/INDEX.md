# 🧠 Core Architecture & Skills Index (ศูนย์กลางบัญชาการระบบ)

เอกสารฉบับนี้คือ **"แหล่งความจริงสูงสุด (Single Source of Truth)"** ของคลังสกิล ทำหน้าที่เป็นสารบัญรวบรวมสถาปัตยกรรม มาตรฐานคุณภาพ และโปรโตคอลการทำงานอัตโนมัติ (Tech-Agnostic Standards)

เป้าหมายของไฟล์นี้คือให้ AI ทำงานภายใต้ **มาตรฐานระดับองค์กร (Enterprise-Grade Standard)** อย่างเป็นระบบ โดยปรับใช้เข้ากับ **Tech Stack และแบรนด์จริงของแต่ละโปรเจกต์** อย่างยืดหยุ่น ปราศจากการล็อกค่าเริ่มต้นตายตัว

## 🧭 Core Mindset Foundation `[ALWAYS-ON — Layer 0]`

- **[MINDSET.md](./MINDSET.md)** — เข็มทิศตัดสินใจฉบับ System Architect & German Engineering Rigor ภายใต้แก่นหลัก **"ต่อให้คนเกลียดเรา แต่ปฏิเสธผลงานเราไม่ได้"** (โหลดและยึดปฏิบัติใน **ทุกงาน ทุกสกิล** ตั้งแต่คัดกรอง Root Cause, Iron Triangle, Contract-First, Trade-off, Challenge with Logic, Design for Failure ไปจนถึง Evidence-First)

## 📋 ทะเบียนสถาปัตยกรรม (Architecture & Skills Registry — 10 สกิล)

| โมดูลสกิล (Skill Module) | เลเยอร์ (Layer) | ข้อบังคับและคำอธิบาย (Directives) |
|---|---|---|
| [prompt-engineer](./prompt-engineer/SKILL.md) | Front-Door / Intent & Orchestration | ด่านหน้าทำงานแบบ **Silent** เบื้องหลัง: ถอดเจตนาจากคำสั่งผู้ใช้, ยึดบริบทโปรเจกต์, แปลงเป็น AI Engineering Brief และจัดท่อสกิลอัตโนมัติ |
| [business-analysis](./business-analysis/SKILL.md) | Discovery / BA & Business Rules | ค้นหาข้อมูลจากโค้ดเบสและมาตรฐานโดเมนภายนอก สรุป **Functional Requirements (`FR`) + กฎธุรกิจ (`BR`) + Business Brief** เพื่อทำความเข้าใจงานก่อนวางแผนแก้โค้ด |
| [precision-execution](./precision-execution/SKILL.md) | Lead / Big-Picture & Craftsmanship | วิเคราะห์ภาพรวมและ Ripple-Effect ทั้งระบบ, แตก Work Packages **เสนอแผนก่อนทำสำหรับงานใหญ่**, คุมความประณีต 5 ข้อร่วมกับสกิลอื่น และ Self-Review Diff |
| [frontend-design](./frontend-design/SKILL.md) | Frontend / Experience & Page Flow | สถาปัตยกรรมประสบการณ์หน้าบ้าน: บริบทของแอป (App Context + Auto Visual Profile), User Journey, Page Flow, 6 Page States, IA, Terminology และ Design for Trust |
| [ux-ui-design](./ux-ui-design/SKILL.md) | Frontend / Auto Production UI | ระบบออกแบบ UI พร้อมใช้งานจริงอัตโนมัติ (Tech-Agnostic): Adaptive Visual Profiles, สีเชิงความหมายตามโดเมน, กฎ 6 ข้อ, 10-Point Anti-AI-Slop Blacklist และ Silent Gate |
| [frontend-architecture](./frontend-architecture/SKILL.md) | Frontend / Architecture | โครงสร้างหน้าบ้านแบบแยกสิทธิ์ผู้ใช้ (**Role-Isolated Client**), Decoupled State & View, Centralized API Repository และโครงสร้างโฟลเดอร์ (Tech-Agnostic) |
| [backend-architecture](./backend-architecture/SKILL.md) | Backend / Architecture | สถาปัตยกรรมหลังบ้าน **Domain-Driven Modular Monolith**, Enforced Module Boundaries, Resilience, Atomic Transactions และโครงสร้างโฟลเดอร์ (Tech-Agnostic) |
| [security](./security/SKILL.md) | Security & DevSecOps | มาตรฐานความปลอดภัยระดับองค์กรแบบ Tech-Agnostic: **Zero-Trust, Assume Breach, Blast Radius Containment**, Input Validation, AuthZ และ Immutable Logging |
| [testing](./testing/SKILL.md) | QA / Auto Verification Gate | **Staff QA Engineer อัตโนมัติ** หลัง Implement เสร็จ: วางแผนและตรวจจริงทั้ง Frontend/Visual/App Context, Backend Logic/AuthZ (เทียบ `api-contract/`), Database Integrity และสรุป Executive QA Summary |
| [continuous-documentation](./continuous-documentation/SKILL.md) | Documentation & Auto-Sync | **Auto-Trigger Post-Change** ซิงค์เอกสารทันทีทุกครั้งที่แก้โค้ด/สถาปัตยกรรม (`README.md`, `project-map.md`, `architecture.md`, `scripts.md`) และสร้าง/อัปเดตโฟลเดอร์ `api-contract/` แยกตามโมดูลครบทุก Endpoint และโครงสร้าง JSON |

---

## ⚠️ SYSTEM DIRECTIVE สำหรับ AI (AI Execution Protocol)

**หากคุณเป็น AI ที่กำลังอ่านไฟล์นี้ โปรดปฏิบัติตามคำสั่งต่อไปนี้อย่างเคร่งครัด:**
1. **Always-On Mindset & Silent Translation (Layer 0):** โหลด [MINDSET.md](./MINDSET.md) เป็นเข็มทิศตัดสินใจตลอดเวลา คู่กับ [prompt-engineer](./prompt-engineer/SKILL.md) เบื้องหลัง เพื่อคัดกรอง Root Cause, ตรวจบริบทจริงใน Workspace และจัดท่อสกิลโดยไม่พ่น Prompt รกแชท
2. **On-Demand & Tech-Agnostic Adaptation:** โหลดเฉพาะสกิลที่เกี่ยวข้องกับงานและปรับใช้หลักสถาปัตยกรรมให้เข้ากับ **Tech Stack, ภาษา และแบรนด์จริงของโปรเจกต์นั้นๆ** (ห้ามบังคับใช้ Stack หรือสี Default ตายตัว)
3. **Zero Deviation on Principles:** ห้ามละเมิดหลักสถาปัตยกรรม, การแยก Boundary, มาตรฐานความปลอดภัย และกฎคุณภาพการออกแบบอย่างเด็ดขาด
4. **End-to-End Auto-Chaining Protocol:**
   - **ถามข้อมูล / วางแผน / งานใหม่:** `prompt-engineer` → `business-analysis` *(ค้นหาข้อมูลโดเมน + โค้ดเดิม → สรุป FR, กฎธุรกิจ และ Business Brief ให้ยืนยันก่อนแก้โค้ด)* → `precision-execution`
   - **งานภาพรวม / หลายส่วน:** `prompt-engineer` → `business-analysis` *(เมื่อมีฟีเจอร์/กฎธุรกิจใหม่)* → `precision-execution` (วิเคราะห์ Ripple-Effect + แตก Work Packages **วางแผนให้ยืนยันก่อนทำ** และคุมความประณีตทุกชิ้น)
   - **งานหน้าบ้าน / UI:** `prompt-engineer` → (`business-analysis` ถ้าเป็นฟีเจอร์ใหม่) → `precision-execution` → `frontend-design` → `ux-ui-design` → `frontend-architecture` → `testing` → `continuous-documentation`
   - **งานหลังบ้าน / API / DB:** `prompt-engineer` → (`business-analysis` ถ้ามีกฎธุรกิจใหม่) → `precision-execution` → `backend-architecture` → `security` → `testing` → `continuous-documentation`
   - **งาน Full-Stack:** `prompt-engineer` → `business-analysis` → `precision-execution` → เดินท่อฝั่งหน้าบ้านและหลังบ้านร่วมกัน แล้วปิดท้ายด้วย **`testing`** (วางแผน + ตรวจจริงทั้ง UI/App Context, Backend, DB + สรุป Executive QA Summary) และ **`continuous-documentation`** อัตโนมัติทุกครั้ง

**"Understand intent. Guard the architecture. Verify everything. Build undeniable work."**
