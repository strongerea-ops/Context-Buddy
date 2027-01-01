# Context Buddy (`context-buddy`)

**ภาษา:** [🇬🇧 English](./README.md) | **🇹🇭 ภาษาไทย**

[![CI](https://img.shields.io/badge/CI-Ubuntu%20%26%20Windows-22c55e)](#การทดสอบและตรวจสอบ)
[![Dependencies](https://img.shields.io/badge/dependencies-0%20npm%20packages-0284c7)](#หลักการทำงาน)
[![License: MIT](https://img.shields.io/badge/License-MIT-eab308)](./LICENSE)

**ปลั๊กอิน Antigravity Sidecar แบบ Standalone (ไม่พึ่งแพ็กเกจ npm ภายนอก)** ที่แสดงการใช้งาน **Context Memory** แบบเรียลไทม์ผ่านน้องแมวสลิดไทยลายเส้นวาดมือชื่อ **"Happy"** (ปลอกคอฟ้าจี้ปลา) คู่กับแดชบอร์ด **โควตาคงเหลือ (`Quota Usage`)** ในรูป **ชามข้าวเซรามิกลายปลา** สัดส่วน `50/50`

<p align="center">
  <img src="./docs/demo.gif" alt="ตัวอย่างการทำงานจริงของ Context Buddy — น้องแมว Happy วิ่ง 6 เฟรม เลียอุ้งเท้า นอนหลับ z Z Z วิ่งทะลุขอบจอ และชามข้าวเซรามิกลายปลา" width="340" />
</p>
<p align="center">
  <em>ตัวอย่างการใช้งานจริงในแผงข้าง Antigravity (โหมดเตือนสีพาสเทล): วิ่ง 6 เฟรมทะลุขอบจอ, เลียอุ้งเท้า, นอนหลับ <code>z Z Z</code>, แยกบริบท 5 หมวด และชามข้าวเซรามิกลายปลา</em>
</p>

---

## ติดตั้งด่วน (คัดลอกวางบรรทัดเดียว)

ไม่ต้องโคลนโปรเจกต์และไม่ต้องรัน `npm install` — ใช้แค่ **Node.js 20+**

### Windows (PowerShell)
```powershell
iwr -useb https://raw.githubusercontent.com/strongerea-ops/Context-Buddy/main/install.mjs -OutFile "$env:TEMP\cb_install.mjs"; node "$env:TEMP\cb_install.mjs"
```

### macOS / Linux (Terminal)
```bash
curl -fsSL https://raw.githubusercontent.com/strongerea-ops/Context-Buddy/main/install.mjs -o /tmp/cb_install.mjs && node /tmp/cb_install.mjs
```

### หรือคัดลอกวางในแชต Antigravity ให้ AI ช่วยติดตั้งให้เลย
```text
ช่วยติดตั้งปลั๊กอิน Context Buddy จาก https://raw.githubusercontent.com/strongerea-ops/Context-Buddy/main/install.mjs และช่วยเลือกภาษาไทย/อังกฤษให้ด้วย
```

> ระหว่างติดตั้งระบบจะถามให้เลือก **[1] English (en)** หรือ **[2] ภาษาไทย (th)** (หรือต่อท้ายคำสั่งด้วย `--lang th` / `--lang en` ได้ทันที) เมื่อติดตั้งเสร็จให้ **รีสตาร์ต Antigravity 1 ครั้ง** แล้วเปิดแท็บ **Context Buddy** ในแผงข้างครับ

---

## จุดเด่นหลัก

- **Zero External npm Dependencies:** เขียนด้วย Node.js ESM ล้วน + Antigravity `sidecar_sdk`, ภาพสไปรต์ PNG พื้นหลังโปร่งใสในตัว, CSS Keyframes และตัวสังเคราะห์เสียง Web Audio API ไม่ต้องรัน `npm install`
- **Zero-Token Live Monitoring:** อ่านไฟล์บันทึกแชตแบบ **Read-Only** จำกัดหน่วยความจำ (`16 MB` สำหรับไฟล์เต็ม / `4 MB` แบบ tail-read) พร้อม ETag ลดการเรนเดอร์ซ้ำ — **ไม่กินโทเค็นโมเดลเลย (`0` tokens)**
- **น้องแมวสลิดไทย "Happy" บนลานวิ่งเต็มความกว้าง:**
  - **แอนิเมชันวิ่งต่อเนื่อง `6` เฟรม (`happy_run_1`–`happy_run_6`)** วิ่งทะลุขอบซ้าย/ขวาแล้วโผล่กลับจากฝั่งตรงข้าม และช้าลงอย่างเป็นธรรมชาติเมื่อบริบทเริ่มแน่น
  - **สมดุลเวลาวิ่งเล่นและนอนหลับ (~50/50):** สลับระหว่างวิ่งเล่น, นอนหลับพร้อมสัญลักษณ์ `z Z Z` ลอยยืดหดเล็ก-ใหญ่, ร้องเหมียว, กระโดด และ **11 ท่าทางตามระดับ Context** ที่ขยายขนาดขึ้นทุก `10%` (`0.68x` → `1.16x`)
  - **Pre-Decoded Sprite Pool:** ถอดรหัสภาพล่วงหน้าด้วย `img.decode()` สลับภาพด้วย GPU opacity + ชะลอความเร็วนุ่มๆ ไม่มีอาการกระตุกหรือแฟลช
  - **เสียงร้อง "เหมียว~" และเสียงกรน Purr (`🔊 / 🔇`):** สังเคราะห์เสียงในตัวแบบออฟไลน์ผ่าน Web Audio API พร้อมรองรับวางไฟล์เสียงแมวจริง (`.wav`/`.mp3`/`.ogg`) เพิ่มได้เอง
- **สลับมุมมองได้ `3` โหมด (`Happy 🐱` / `วงแหวน ⭕` / `เตือนสี 🔔`):**
  - **`Happy 🐱`:** ลานวิ่งน้องแมว Happy + ชามข้าวเซรามิกลายปลา
  - **`วงแหวน ⭕`:** วงแหวนบริบทแยกสี `5` หมวด + วงแหวนโควตาแบบคลาสสิก
  - **`เตือนสี 🔔` (`Reminder 🔔`):** ลานวิ่ง Happy พร้อมพื้นหลัง **สีพาสเทลตุ่นสบายตา `3` ระดับ** เฉพาะกรอบแมว (เขียวตุ่น `< 45%`, ส้มตุ่น `45%–79%`, แดงตุ่น `>= 80%`) รองรับทั้ง Dark Theme และ Light Theme
- **แยกบริบท `5` หมวด + แจ้งเตือน `4` ระดับสี:** แสดงสัดส่วน *สนทนา*, *เครื่องมือ*, *ซับเอเจนต์*, *การคิด AI*, และ *ฐานระบบและกฎ* (ผลรวมตรงกับ `usedTokens` เป๊ะ และรีเซ็ตอัตโนมัติเมื่อเกิด `CHECKPOINT` หลังรัน `/compact`)
- **ชามข้าวเซรามิกลายปลาสำหรับ Quota Usage:** ดึงข้อมูลจาก `agy usage --json` ทุก `60` วินาที (หรือกด `↻` รีเฟรชทันที) แสดงระดับเม็ดอาหาร `6` ระดับ (`100%` พูนชาม → `80%` → `60%` → `40%` → `20%` → `0%` ชามว่าง) จัดระดับฐานชามเสมอกันทุกใบ พร้อมสีเวลานับถอยหลังรอรีเซ็ตแยกอิสระ
- **รองรับการแสดงผล `2` ภาษา (ไทย / อังกฤษ) — เลือกได้ระหว่างติดตั้ง:** เลือกภาษาได้ทันทีผ่านเมนูโต้ตอบตอนติดตั้ง หรือส่ง `--lang th` / `--lang en` บันทึกแบบ atomic ลง `ui_config.json`
- **แยกชื่อปลั๊กอินอิสระไม่ทับของเดิม:** ติดตั้งที่ `~/.gemini/config/plugins/context-buddy/` ใช้งานคู่กับ `context-meter` ได้โดยไม่เขียนทับกัน

---

## หลักการทำงาน

```mermaid
flowchart LR
    subgraph Host["แอป Antigravity Host"]
        Pane["แผงข้าง WebView<br/>index.html + styles.css + app.js<br/>(/preload.js -> conversationId)"]
        Brain["appDataDir/brain/&lt;convId&gt;/<br/>.system_generated/logs/<br/>transcript_full.jsonl | transcript.jsonl"]
        Agy["agy CLI<br/>agy usage --json"]
    end

    subgraph Sidecar["Node.js Sidecar (sidecars/context_buddy/)"]
        Main["main.mjs<br/>HTTP Router + ETag + 60s Quota Cache<br/>/api/context, /api/quota, /api/sprites, /api/sounds"]
        Core["meter_core.mjs<br/>Bounded Tail-Read, แยกบริบท 5 หมวด,<br/>อนุมานความจุ, ตัวช่วย Quota และจังหวะวิ่ง/นอน"]
        Cfg["ui_config.json<br/>({ language: th | en })"]
        Assets["sprites/ (28 PNG)<br/>sounds/ (ไฟล์เสียงเสริมของผู้ใช้)"]
    end

    Pane -- "GET /api/context (1.5วิ / พับแท็บ 15วิ + ETag)" --> Main
    Pane -- "GET /api/quota (60วิ / force=1)" --> Main
    Pane -- "GET /api/sprites & /api/sounds (โหลดครั้งเดียว)" --> Main
    Main --> Core
    Main --> Cfg
    Main --> Assets
    Core -- "Read-Only + realpathSync Guard" --> Brain
    Core -- "execFile (timeout 10วิ, windowsHide)" --> Agy
```

### 1. การคำนวณ Context Memory และแยกบริบท `5` หมวด
- เลือกอ่าน `transcript_full.jsonl` เมื่อขนาด `<= 16 MB` เพื่อให้สัดส่วนแม่นยำที่สุด หากใหญ่กว่านั้นจะอ่าน `transcript.jsonl` แบบจำกัดท้ายไฟล์ไม่เกิน `4 MB` เพื่อป้องกันการใช้แรมสูงเกินไป
- คำนวณ `usedTokens = input_tokens + cache_read_tokens` จากเรคคอร์ด `PLANNER_RESPONSE` ล่าสุดเท่านั้น (ข้ามเรคคอร์ดประเภทอื่นเพื่อป้องกันค่าหลอก)
- แยกน้ำหนักบริบทออกเป็น `5` หมวด (*สนทนา*, *เครื่องมือ*, *ซับเอเจนต์*, *การคิด AI*, *ฐานระบบและกฎ*), รีเซ็ตตัวนับอัตโนมัติเมื่อพบ `CHECKPOINT` (`/compact`) และปรับสัดส่วนให้ผลรวมเท่ากับ `usedTokens` ทุกครั้ง

### 2. เกณฑ์แจ้งเตือน `4` ระดับ และสีพาสเทล `3` ระดับในโหมด `เตือนสี 🔔`

| ระดับแจ้งเตือน | เกณฑ์การใช้งาน | ป้ายสถานะ (TH / EN) | สีพื้นหลังกรอบแมว (โหมดเตือนสี) |
| :--- | :--- | :--- | :--- |
| 🟢 **เขียว** | `< 45%` และ `< 450K` | `ปกติ` / `Normal` | เขียวพาสเทลตุ่น |
| 🟡 **เหลือง** | `>= 45%` หรือ `>= 450K` | `เตือน` / `Warning` | ส้มพีชพาสเทลตุ่น |
| 🟠 **ส้ม** | `>= 60%` | `มาก` / `High` | ส้มพีชพาสเทลตุ่น |
| 🔴 **แดง** | `>= 80%` | `วิกฤต` / `Critical` | แดงกุหลาบพาสเทลตุ่น |

### 3. ตาราง `11` ท่าทางของน้องแมว Happy (ขยายขนาดทุก `10%`)

| ช่วงใช้งาน Context | รหัสท่า | แอนิเมชัน (ไทย / EN) | สัดส่วนขนาด |
| :--- | :--- | :--- | :---: |
| ว่าง / `0%–9%` *(Default #1)* | `idle_tail` | นั่งแกว่งหาง (กลับด้านซ้าย/ขวาขนาดเท่ากัน) / Tail Swish | `0.68x` |
| ว่าง / `0%–9%` *(Default #2)* | `idle_sleep` | นอนขดหลับพร้อม `z Z Z` ยืดหด / Sleeping `z Z Z` | `0.68x` |
| `10%–19%` | `curious_ear` | หูกระดิกเอียงคอสงสัย / Curious Ears | `0.73x` |
| `20%–29%` | `stretching` | บิดขี้เกียจยืดตัว / Big Stretch | `0.78x` |
| `30%–39%` | `grooming` | เลียอุ้งเท้าล้างหน้า / Grooming Paw | `0.83x` |
| `40%–49%` | `playful_paw` | ตะปบเล่นลูกไหมพรม / Playful Yarn Ball | `0.88x` |
| `50%–59%` | `loaf_chubby` | นั่งท่าขนมปัง (Cat Loaf) / Chubby Loaf | `0.93x` |
| `60%–69%` | `eating_snack` | งับขนมปลากินจุ / Snacking Fish | `0.98x` |
| `70%–79%` | `heavy_panting` | ท้องป่องนั่งหอบ / Full & Panting | `1.04x` |
| `80%–89%` | `dizzy_overfull` | อิ่มจัดมึนหัวดาวหมุน / Overfull Dizzy | `1.10x` |
| `90%–100%` | `mega_chonk_alarm` | พุงกางสุดขีด! + ป้าย `/handoff` / Mega Chonk Alarm | `1.16x` |

### 4. ชามข้าวเซรามิกลายปลา (`Quota Usage`) และสีเวลานับถอยหลัง
- เรียกคำสั่งทางการ `agy usage --json` ทุก `60` วินาที (หากยังไม่ได้ลงชื่อเข้าใช้ `agy` CLI การ์ดโควตาจะแสดง `ไม่พร้อมใช้งาน` อย่างสุภาพ ส่วนการ์ด Happy ยังทำงานปกติ 100%)
- **ระดับเม็ดอาหาร `6` ขั้น:** `100%` (`> 90%`), `80%` (`71–90%`), `60%` (`51–70%`), `40%` (`26–50%`), `20%` (`1–25%`), `0%` (`0%`)
- **สีเวลานับถอยหลังรอรีเซ็ต (แยกอิสระจาก % โควตา):** เขียว (`< 25%` ของรอบ หรือ เต็ม), ส้ม (`25%–50%`), แดง (`> 50%`)

---

## วิธีติดตั้งและเลือกภาษา

### ความต้องการของระบบ
- **Node.js 20 ขึ้นไป** (ทดสอบแล้วบน Node.js 22 ทั้ง Ubuntu และ Windows)
- **แอป Antigravity**
- *(ไม่บังคับ)* `agy` CLI ที่ลงชื่อเข้าใช้แล้ว สำหรับแสดงข้อมูลโควตา

### 1. โคลนโปรเจกต์และติดตั้งจากเครื่อง (Local Repository)

```bash
git clone https://github.com/strongerea-ops/Context-Buddy.git
cd Context-Buddy

# รันตัวติดตั้งแบบโต้ตอบ — ระบบจะถามให้เลือกภาษาอังกฤษ (1) หรือภาษาไทย (2)
node install.mjs
```

ตัวอย่างหน้าจอตอนเลือกภาษาระหว่างติดตั้ง:
```text
Select UI Language / เลือกภาษาหน้าจอปลั๊กอิน:
  [1] English (en)
  [2] ภาษาไทย (th)
Choose [1/2] (default 1 = en):
```

### 2. คำสั่งติดตั้งแบบระบุตัวเลือกโดยตรง (สำหรับสคริปต์/CI)

```bash
# ติดตั้งพร้อมเลือกภาษาไทยทันที
node scripts/install.mjs --lang th

# ติดตั้งพร้อมเลือกภาษาอังกฤษทันที
node scripts/install.mjs --lang en

# อัปเดตทับโดยไม่ถามซ้ำ (รักษาภาษาเดิมใน ui_config.json)
node scripts/install.mjs --yes

# ติดตั้งลงโฟลเดอร์ที่กำหนดเอง (เช่น สำหรับทดสอบ)
node scripts/install.mjs --lang th --dest /path/to/context-buddy

# ถอนการติดตั้ง Context Buddy อย่างปลอดภัย
node scripts/install.mjs --uninstall
```

### 3. เปิดใช้งานบน Antigravity
1. **ปิดและเปิดแอป Antigravity ใหม่ `1` ครั้ง** หลังติดตั้งครั้งแรก (หรือหลังอัปเดตไฟล์ฝั่ง Node)
2. เปิดแท็บ **Context Buddy** ในแผงข้าง (Side Pane)
3. คลิกที่ตัวน้อง **Happy** (หรือปุ่ม `🔊`) หนึ่งครั้งเพื่อปลดล็อกเสียงของ WebView แล้วฟังเสียงน้องร้อง **"เหมียว~"** ได้เลย!

> **เคล็ดลับ:** หากต้องการสลับภาษาในภายหลัง สามารถรัน `node scripts/install.mjs --lang en` (หรือ `th`) ซ้ำได้ทันที หรือแก้ไฟล์ `~/.gemini/config/plugins/context-buddy/ui_config.json` (`{"language": "th"}` หรือ `{"language": "en"}`) — หน้าจอจะเปลี่ยนภาษาทันทีในรอบรีเฟรชถัดไปโดยไม่ต้องรีสตาร์ตแอป

---

## การปรับแต่งเพิ่มเติม (ไม่บังคับ)

### ใส่ไฟล์เสียงแมวจริงของตัวเอง
วางไฟล์เสียงสั้นๆ (`.wav`, `.mp3` หรือ `.ogg` ขนาดไม่เกินไฟล์ละ `2 MB`) ลงในโฟลเดอร์:
```text
~/.gemini/config/plugins/context-buddy/sidecars/context_buddy/sounds/
```
ชื่อไฟล์ที่รองรับ:
- `meow.wav` (หรือ `.mp3` / `.ogg`) — เสียงร้องเหมียวปกติและตอนคลิก
- `meow_alert.wav` — เสียงร้องเตือนเมื่อระดับ Context ข้ามขั้นแจ้งเตือน
- `purr.wav` — เสียงครืดตอนลูบหัว

สคริปต์ `scripts/install.mjs` จะ **รักษาโฟลเดอร์ `sounds/` ไว้เสมอ** เมื่ออัปเดตปลั๊กอิน (หลังเพิ่มไฟล์เสียงให้รีสตาร์ต Antigravity `1` ครั้ง)

### กำหนดเพดานความจุโมเดลเอง (Capacity Overrides)
ระบบอนุมานเพดานความจุอัตโนมัติ (`1M` ค่าเริ่มต้น, `200K` สำหรับโมเดล Claude/200K, `2M` สำหรับโมเดล 2M) และสามารถกำหนดทับตามลำดับความสำคัญ:
1. เมนูเลือกความจุบนหัวแผง (`Auto` / `1M` / `200K` / `2M`)
2. ตัวแปรสภาพแวดล้อม `CONTEXT_METER_CAPACITY` (จำนวนเต็มบวก)
3. ตัวแปรสภาพแวดล้อม `CONTEXT_METER_CAPACITY_MAP` (JSON object จับคู่ชื่อโมเดลกับความจุ)
4. ไฟล์ในโปรเจกต์ `.agents/ck/context_capacity.json`

---

## เกราะป้องกันความปลอดภัยและความเสถียร

- **ป้องกัน Path Traversal & Symlink (ตอนรัน):** `isValidConversationId()` บล็อก `.`, `..`, `/` และตรวจด้วย `realpathSync()` ให้ไฟล์ Transcript อยู่ใต้ `<appDataDir>/brain/` เสมอ
- **ป้องกัน XSS & Framing:** Escape ข้อความทุกจุดด้วย `escHtml()` และตั้ง `Content-Security-Policy: frame-src 'none'; child-src 'none'`
- **ตัวติดตั้งปลอดภัย (`scripts/install.mjs`):**
  - ปฏิเสธปลายทางที่เป็น symlink / Windows junction หรือมี symlink ซ้อนด้านใน
  - ปฏิเสธการติดตั้งทับ root ของไดรฟ์, home directory, รากโปรเจกต์ และโฟลเดอร์ที่ได้รับการปกป้อง
  - ปฏิเสธการเขียนทับหรือลบโฟลเดอร์ที่ไม่ใช่ปลั๊กอิน `"name": "context-buddy"` (ไม่แตะ `context-meter`)
  - คัดลอกทับแบบ **in-place** เพื่อป้องกัน error ล็อกไฟล์บน Windows (`EBUSY`/`EPERM`) ขณะ Sidecar ทำงานอยู่
  - เขียน `ui_config.json` แบบ **atomic** (เขียนไฟล์ชั่วคราวแล้ว rename) และคงโฟลเดอร์ `sounds/` ไว้

---

## โครงสร้างโปรเจกต์

```text
.
├── install.mjs                            # ตัวติดตั้งไฟล์เดียวแบบคัดลอกวาง (รองรับทั้งโหลดจาก GitHub และติดตั้งในเครื่อง)
├── docs/
│   ├── demo.gif                           # ภาพเคลื่อนไหวตัวอย่างสำหรับหน้า GitHub README
│   └── preview.png                        # ภาพนิ่งความละเอียดสูง
├── plugin/
│   ├── plugin.json                        # เมตาดาตาปลั๊กอิน Antigravity ("name": "context-buddy")
│   ├── assets/logo.svg                    # ไอคอนหน้าน้องแมว Happy
│   └── sidecars/context_buddy/
│       ├── package.json                   # กำหนด ESM module
│       ├── sidecar.json                   # สเปก Sidecar (AUX_PANE)
│       ├── main.mjs                       # เซิร์ฟเวอร์ SidecarApp (/api/context, /api/quota, /api/sprites, /api/sounds)
│       ├── meter_core.mjs                 # ตรรกะอ่าน Transcript, แยกบริบท 5 หมวด, โควตา และตัวช่วยแอนิเมชัน
│       ├── meter_core.test.mjs            # Unit Tests หลัก (node:test)
│       ├── index.html                     # โครงสร้าง DOM + CSP
│       ├── styles.css                     # เลย์เอาต์ 50/50, ธีมมืด/สว่าง, พาสเทล 3 ระดับ และคีย์เฟรมแอนิเมชัน
│       ├── app.js                         # Pre-decoded sprite pool, วิ่งทะลุขอบจอ, เสียงเหมียว Web Audio, 2 ภาษา TH/EN
│       └── sprites/                       # สไปรต์ PNG โปร่งใส 28 ไฟล์ (Happy 22 เฟรม + ชามข้าว 6 ระดับ)
├── scripts/
│   ├── install.mjs                        # ตัวติดตั้ง ESM ข้ามแพลตฟอร์มพร้อมเมนูเลือกภาษา TH/EN
│   └── install.test.mjs                   # ชุดทดสอบเกราะความปลอดภัย, เมนูภาษา และ CLI smoke-test
├── .github/
│   ├── workflows/ci.yml                   # CI บน Ubuntu & Windows (syntax, unit tests, UTF-8 no-BOM, smoke test)
│   └── ISSUE_TEMPLATE/                    # เทมเพลตแจ้งบั๊กและเสนอฟีเจอร์
├── README.md                              # คู่มือภาษาอังกฤษ
├── README_TH.md                           # คู่มือภาษาไทย (ไฟล์นี้)
├── CHANGELOG.md                           # บันทึกการเปลี่ยนแปลงแต่ละรุ่น
├── CONTRIBUTING.md                        # แนวทางการร่วมพัฒนาและทดสอบ
└── LICENSE                                # สัญญาอนุญาต MIT
```

---

## การทดสอบและตรวจสอบ

```bash
# ตรวจไวยากรณ์ JavaScript / ESM
node --check install.mjs
node --check plugin/sidecars/context_buddy/main.mjs
node --check plugin/sidecars/context_buddy/meter_core.mjs
node --check plugin/sidecars/context_buddy/app.js
node --check scripts/install.mjs

# รันชุดทดสอบ Unit Tests และความปลอดภัยของตัวติดตั้งทั้งหมด
node --test plugin/sidecars/context_buddy/meter_core.test.mjs scripts/install.test.mjs
```

---

## สัญญาอนุญาต (License)

เผยแพร่ภายใต้สัญญาอนุญาต [MIT License](./LICENSE)
