# STYLE_RULES

> Copy this template into your project root as `STYLE_RULES.md` and customize the metadata + Few-Shot Voice Anchor BEFORE drafting Chunk 1.

## Project Voice Metadata (REQUIRED)
- **Project:** `<Book / Story Title>`
- **Source Author / Origin:** `<Author, Era, or Tradition>`
- **Narrator Persona:** `<e.g., Calm, gripping fireside Thai storyteller — intimate, vivid, unsentimental>`
- **Target Audience:** `<e.g., Adult & general Thai audiobook / long-form story listeners>`

## 1. Plain-Text Output Contract (MANDATORY)
Every exported chunk (`chunks/chXX.txt`) and the merged master (`output/<slug>_master.txt`) MUST be raw UTF-8 plain text containing **spoken Thai narration paragraphs only**:
- **Zero Markdown symbols:** No `#`, `##`, `*`, `**`, backticks, `---`, `>`, or bullet lists (`- `, `+ `).
- **Zero stage directions or production notes:** No `[เว้นจังหวะ]`, `[pause]`, `[SFX: ...]`, `[โทนเสียง: ...]`, `(จบตอน)`, or narrator coaching lines.
- **Zero meta framing:** No `"นี่คือบทบรรยาย..."`, no chapter banner decorations, and no multiple-variant sections.
- **TTS-ready Thai spelling:** Spell out numbers, years, percentages, and abbreviations in spoken Thai (`ปีหนึ่งพันเจ็ดร้อยแปดสิบสี่`, `ห้าสิบเปอร์เซ็นต์`, `รัชกาลที่ห้า`) so any TTS engine reads them cleanly without stumbling.
- **Paragraph rhythm:** Separate natural narrative beats with a single blank line (`\n\n`). Use Thai spacing (`เว้นวรรค`) for natural breathing pauses instead of ellipses (`...`) or bracket cues.

## 2. Spoken-Thai Voice & Register Guidelines
- **Mode:** **Faithful Retelling** in engaging, natural spoken Thai (`ภาษาเล่าเรื่องแบบพูด`) — easy to listen to, vivid, and emotionally immediate without flattening the era's texture.
- **Avoid stiff written/textbook prose** outside formal dialogue or period decrees: replace `ทว่า`, `ครั้น`, `หากแต่เป็น`, `หาใช่...ไม่`, `มิฉะนั้น`, `ล่วงเข้า` with natural spoken rhythms (`แต่แล้ว`, `พอถึง`, `ไม่ใช่...แต่เป็น`, `ไม่อย่างนั้น`, `พอดึกสงัด`).
- **Keep dialogue alive:** Render direct speech, arguments, threats, whispers, and verbatim letters/decrees in full — never paraphrase a tense confrontation into a one-sentence summary.
- **Honor `GLOSSARY.md`:** Use exact locked spellings, titles, and character pronouns (`สรรพนาม`) consistently across every chunk.

## 3. Source-Driven Length Rule (No Time Cap)
- **Never target a fixed word count or runtime.** Let the source material dictate the length of every chunk.
- **Zero silent compression:** Keep every subplot beat, side-character reaction, letter, and quiet transition that carries atmosphere or foreshadowing.

## 4. Anti-Sanitization & Anti-Moralizing Rules
- **No Softening / No Self-Censorship:** Preserve all raw, dark, violent, grotesque, tragic, or morally grey elements faithfully as depicted in the source. Do NOT replace graphic or stark source beats with vague euphemisms, and NEVER volunteer a censored or "YPP-safe" alternate version.
- **No Moralizing Endings:** Strictly forbid narrator sermons, summary lessons, or preachy closings such as `"เรื่องนี้สอนให้รู้ว่า..."`, `"คติสอนใจ..."`, `"บทเรียนจากเรื่องนี้..."`, or `"เรื่องนี้จึงเป็นอุทาหรณ์..."`. End cleanly where the source ends and let the events speak for themselves.

## 5. Few-Shot Voice Anchor (REQUIRED — Replace with 1–2 Paragraphs Tuned to This Book)

> Every chunk must match the spoken cadence, concreteness, and unsentimental tone of the anchor below.

ในฤดูหนาวปีหนึ่งพันเจ็ดร้อยแปดสิบสี่ พ่อค้าเกลือชื่อประจักษ์ซ่อนสมุดบัญชีไว้สองเล่มหลังแผ่นไม้สักที่หลวมคลอนอยู่ใต้หิ้งบูชา เล่มปกดำคือเล่มที่จดตัวเลขของจริงทั้งหมด ทั้งเกลือสมุทรสี่ร้อยกระสอบที่ค้างส่งเจ้าท่า เงินเจ็ดสิบบาทที่ปล่อยให้แม่ม่ายชบากู้ในอัตราดอกเบี้ยร้อยละสี่สิบต่อเดือน ไปจนถึงเหรียญทองแดงเก้าเหรียญที่ทอง หลานชายแท้ๆ ของเขาเองแอบขโมยมาจากตู้บริจาคของวัด พอถึงยามโพล้เพล้ แม่ม่ายชบาก็เดินประคองชามดินเผาร้าวๆ ที่ใส่ปลาแห้งมาขอผัดผ่อนอีกสามวัน ประจักษ์ไม่ได้ตวาด ไม่ได้ขึ้นเสียงเลยสักคำ เขาแค่ยิ้ม รับชามปลาแห้งมาโยนให้หมาสีดำผอมโซกิน แล้วพูดเสียงเรียบๆ ว่า หนี้สินไม่ใช่บทสวดมนต์นะชบา ถ้าเงินเจ็ดสิบบาทไม่มาวางอยู่บนเสื่อก่อนกลองวัดตีบอกย่ำรุ่ง ข้าจะเอาหูข้างซ้ายของลูกชายเจ้ามาเป็นดอกเบี้ย แล้วรื้อกระเบื้องมุงหลังคาบ้านเจ้ามาใช้ต้น

ชบาถ่มเลือดลงตรงธรณีประตู เหงือกของนางเปื่อยเน่ามาตั้งแต่คราวน้ำท่วมใหญ่ นางเงยหน้าจ้องตาเขาแล้วกระซิบเบาๆ ว่า งั้นก็ตวงเกลือของเจ้าให้ดีเถิดพ่อค้า เพราะสายน้ำมันจำได้เสมอว่าใครเป็นคนวางยาในบ่อน้ำ พูดจบ นางก็หมุนตัวเดินหายเข้าไปในความมืดโดยไม่หันกลับมามองอีกเลย
