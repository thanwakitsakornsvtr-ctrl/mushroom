# เอกสารอ้างอิงทางวิชาการและมาตรฐานสากล (UX/UI Research & Standards)

เอกสารฉบับนี้รวบรวมแหล่งที่มา งานวิจัยเชิงจิตวิทยาการรับรู้ และมาตรฐานอุตสาหกรรมที่รองรับกฎทั้ง 6 ข้อและหลักการออกแบบใน [ux-ui-design/SKILL.md](../SKILL.md)

---

## 1. 8-Point Grid (แนวปฏิบัติทางวิศวกรรมและอุตสาหกรรม)

- Google **Material Design** ใช้ grid ขนาด 4dp/8dp เป็นมาตรฐานสำหรับ spacing และ baseline ของ typography ทั่วทั้งระบบ ([Material Design spacing methods](https://m3.material.io))
- แนวปฏิบัตินี้ถูกนำไปใช้กว้างขวางใน design system ระดับอุตสาหกรรม เช่น IBM Carbon และ Shopify Polaris
- อ่านเพิ่มเติม:
  - [8-Point Grid — spec.fm](https://spec.fm/specifics/8-pt-grid)
  - [The 8pt Grid: Consistent Spacing in UI Design — Prototypr](https://blog.prototypr.io/the-8pt-grid-consistent-spacing-in-ui-design-with-sketch-577e4f0fd520)

> **หมายเหตุ:** กฎนี้เป็น **แนวปฏิบัติทางวิศวกรรม/อุตสาหกรรม** (engineering convention) มากกว่าจะมีงานวิจัยเชิงจิตวิทยารองรับโดยตรง — ความน่าเชื่อถือมาจากความสอดคล้องกับ pixel density ของหน้าจอ และการยอมรับเป็นมาตรฐานอุตสาหกรรม

---

## 2. 60-30-10 Rule (สมการสีและ Cognitive Load)

- กฎนี้มีต้นกำเนิดจากวงการ **interior design** ก่อนจะถูกยืมมาใช้ใน fashion, graphic design และ UI/web design ในเวลาต่อมา
- รากฐานเชิงทฤษฎีเชื่อมโยงกับสัดส่วน Golden Section ในการจัดสมดุลของพื้นที่และสี
- อ่านเพิ่มเติม:
  - [What is the 60-30-10 Rule in Design? — freeCodeCamp](https://www.freecodecamp.org/news/the-60-30-10-rule-in-design/)
  - [The 60-30-10 rule of colour — Medium/Design Bootcamp](https://medium.com/design-bootcamp/the-60-30-10-rule-of-colour-c2748068b8aa)

> **หมายเหตุ:** นี่คือ **heuristic ที่ยืมข้ามศาสตร์** ไม่ใช่ผลจากงานวิจัยทางจิตวิทยาโดยตรง แต่ความสมเหตุสมผลเรื่อง cognitive load สอดคล้องกับหลักการลดภาระการประมวลผลภาพ (visual processing load) ที่พบในงานวิจัยด้าน attention/perception โดยทั่วไป

---

## 3. Hick-Hyman Law & Miller's Chunking (จิตวิทยาการตัดสินใจ)

- Hick, W. E. (1952). _On the rate of gain of information._ Quarterly Journal of Experimental Psychology, 4(1), 11–26.
- Hyman, R. (1953). _Stimulus information as a determinant of reaction time._ Journal of Experimental Psychology, 45(3), 188–196.
- Proctor, R. W., & Schneider, D. W. (2018). _Hick's law for choice reaction time: A review._ Quarterly Journal of Experimental Psychology, 71(6), 1281–1299.
- แนวคิดเรื่อง "chunking" เชื่อมโยงกับ Miller, G. A. (1956). _The Magical Number Seven, Plus or Minus Two: Some Limits on Our Capacity for Processing Information._ Psychological Review, 63(2), 81–97.
- สรุปแบบอ่านง่าย:
  - [Hick's Law — Laws of UX](https://lawsofux.com/hicks-law/)
  - [What is Hick's Law — Interaction Design Foundation](https://ixdf.org/literature/topics/hick-s-law)

---

## 4. Modular Scale (เรขาคณิตของตัวอักษร)

- Brown, T. (2012). [More Meaningful Typography](https://alistapart.com/article/more-meaningful-typography/). _A List Apart._ — บทความต้นทางที่นำแนวคิด modular scale (ยืมมาจากสัดส่วนดนตรีและ Golden Ratio) มาเผยแพร่ในวงการ web design และเป็นที่มาของเครื่องมือ [modularscale.com](https://www.modularscale.com) โดย Tim Brown และ Scott Kellum
- แนวคิดเรื่องสัดส่วนคลาสสิก (classical proportion) ในงานพิมพ์ อ้างอิงจาก Bringhurst, R. _The Elements of Typographic Style._

> **หมายเหตุ:** รากฐานของกฎนี้คือเรขาคณิต/คณิตศาสตร์ (geometric progression) และประเพณีการออกแบบตัวพิมพ์ ไม่ใช่งานวิจัยเชิงทดลองด้าน psychology โดยตรง แต่ผลลัพธ์เรื่อง visual hierarchy สอดคล้องกับหลักการ pre-attentive processing ในงานวิจัยด้าน visual perception

---

## 5. Accessibility / a11y (มาตรฐานการเข้าถึงระดับสากล)

- W3C Web Accessibility Initiative (WAI). _WCAG 2.1 — Success Criterion 1.4.3: Contrast (Minimum), Level AA._ ([w3.org](https://www.w3.org/WAI/WCAG21/Understanding/contrast-minimum.html))
- WebAIM. _Contrast and Color Accessibility._ ([webaim.org/articles/contrast](https://webaim.org/articles/contrast/))
- เกณฑ์นี้ออกแบบมาเพื่อรองรับผู้ใช้ที่มีภาวะสายตาเลือนราง (low vision) และภาวะบอดสี (color vision deficiency) โดยอิงจากแบบจำลองการรับรู้ความสว่าง (luminance-based contrast model) ที่ W3C ใช้คำนวณ

---

## 6. Motion & Kinetic Physics (มาตรฐานการเคลื่อนไหว)

- **Apple Human Interface Guidelines (HIG):** *Motion & Fluid Interactions* ([developer.apple.com/design](https://developer.apple.com/design/human-interface-guidelines/motion))
- **Google Material Design 3 (M3):** *Motion System & Easing Curves* ([m3.material.io/styles/motion](https://m3.material.io/styles/motion))
- **Web Animations & Kinetic Performance:** หลักการออกแบบแอนิเมชันที่รองรับ `prefers-reduced-motion` และวิ่งบน GPU Compositor Properties (`transform`, `opacity`) ที่ 60–120fps

---

## 7. Visual Perception & Design Principles (หลักการรับรู้และจิตวิทยาภาพ)

- Wertheimer, M. (1923). _Untersuchungen zur Lehre von der Gestalt II._ Psychologische Forschung, 4, 301–350. (รากฐานกฎ Gestalt)
- Lidwell, W., Holden, K., & Butler, J. (2010). _Universal Principles of Design._ Rockport Publishers.
- Fessenden, T. (2021). _Visual Hierarchy in UX: Definition and Guidelines._ Nielsen Norman Group.
- Nielsen, J. (2006). _Progressive Disclosure._ Nielsen Norman Group.
