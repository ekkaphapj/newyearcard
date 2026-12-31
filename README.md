# New Year 2027 (พ.ศ. ๒๕๗๐) – LINE Flex Greeting Card

เว็บแอปพลิเคชันสำหรับสร้างและส่งการ์ดอวยพรปีใหม่ พ.ศ. 2570 (ค.ศ. 2027) ในรูปแบบ **LINE Flex Message** ระดับพรีเมียม ผ่าน **LINE LIFF SDK (`@line/liff`)** และ **Share Target Picker** เพื่อให้ผู้ใช้งานส่งการ์ดจากบัญชี LINE ส่วนตัวไปยังผู้บังคับบัญชา ผู้ใหญ่ที่เคารพ เพื่อน หรือกลุ่ม LINE ได้โดยตรง โดยไม่ต้องใช้ Backend, Database หรือ LINE Messaging API

---

## จุดเด่นและความสามารถหลัก

- **Mobile-first Luxury UI/UX** — ออกแบบเน้นความสง่างาม เรียบหรู อ่านง่ายด้วย Typography ภาษาไทย (`Noto Serif Thai`, `IBM Plex Sans Thai`, `Cormorant Garamond`) รองรับทั้งมือถือในแอป LINE และ Desktop
- **6 ธีมพรีเมียมที่โครงสร้างการ์ดแตกต่างกันจริง** พร้อมภาพประกอบต้นฉบับใน `public/assets/cards/`:
  1. **Midnight Navy & Gold** (`น้ำเงินเข้มและทอง`) — Full-bleed Hero + กรอบแถบทองแนวตั้งด้านข้าง + กล่องลายเซ็น
  2. **Black & Gold** (`ดำและทอง`) — Header แบ่งคอลัมน์ Editorial + ป้ายปีกรอบทอง + เส้นคั่นเรียบหรู
  3. **Ivory & Gold** (`ขาวครีมและทอง`) — Header อยู่เหนือภาพ + กรอบการ์ดเชิญสีงาช้างแบบ Letterpress
  4. **Emerald & Gold** (`เขียวมรกตและทอง`) — ป้ายตราปีโมโนแกรมด้านข้าง + กล่องคำอวยพรกรอบทอง
  5. **Thai Elegant** (`ลวดลายไทยร่วมสมัย`) — สีชาดเข้ม-ทอง-งาช้าง พร้อมกรอบจารึกคำอวยพรสไตล์ไทยร่วมสมัย
  6. **Modern Celebration** (`เฉลิมฉลองร่วมสมัย`) — พลุสีทองแชมเปญ + ป้ายปีทรงแคปซูล + กล่อง Spotlight
- **คลังคำอวยพรภาษาไทย 24 แบบ ครบ 9 หมวดหมู่** — สุภาพ เป็นธรรมชาติ ลึกซึ้ง แก้ไขต่อได้อิสระ พร้อมปุ่มสุ่มคำอวยพร
- **Live Preview เหมือนจริงในกรอบห้องแชท LINE** — เรนเดอร์ตรงจากโครงสร้าง Flex Message JSON ชุดเดียวกับที่จะส่งจริง รองรับสลับมุมมองมือถือ/เดสก์ท็อป พร้อมตรวจสอบขนาดไฟล์ (ไม่เกิน 30 KB), ความลึก Box (ไม่เกิน 20 ชั้น), และความยาว `altText`
- **จัดการการ์ดหลายใบและการ์ดโปรดในเครื่อง** — บันทึกอัตโนมัติใน `localStorage` ทำสำเนาเพื่อเปลี่ยนเฉพาะชื่อผู้รับได้ทันที และคงข้อมูลเดิมไว้หลังส่งสำเร็จ
- **Preview Mode** — ใช้งานออกแบบ แก้ไข ดูตัวอย่าง Copy JSON และ Export JSON ได้ครบถ้วนแม้ยังไม่ได้ตั้งค่า `VITE_LIFF_ID`
- **ความปลอดภัยและความเป็นส่วนตัว** — Client-side 100% ไม่ใช้ Channel Access Token ไม่ส่งข้อมูลผู้รับขึ้นเซิร์ฟเวอร์ ไม่เก็บ LINE Access Token ลง `localStorage` และตรวจสอบ URL รูปภาพ/ปุ่มต้องเป็น `https://` เท่านั้น (ปฏิเสธ Base64/Blob/HTTP)

---

## โครงสร้างโปรเจกต์

```text
├── public/
│   ├── _redirects                    # SPA fallback สำหรับ Cloudflare Pages
│   └── assets/cards/                 # ภาพ Header ต้นฉบับทั้ง 6 ธีม (JPEG คุณภาพสูง)
├── src/
│   ├── components/
│   │   ├── CardEditor.tsx            # ฟอร์มแก้ไขข้อมูลการ์ดทั้งหมด
│   │   ├── FlexPreviewRenderer.tsx   # ตัวเรนเดอร์ LINE Flex JSON เป็นหน้าตาการ์ดจริง
│   │   ├── JsonModal.tsx             # หน้าต่างดู/คัดลอก/ส่งออก Flex JSON
│   │   ├── LineChatPreview.tsx       # กรอบจำลองห้องสนทนา LINE + สถานะตรวจสอบ
│   │   ├── SavedCardsPanel.tsx       # จัดการการ์ดผู้รับหลายคนและการ์ดโปรด
│   │   ├── TemplatePicker.tsx        # คลังคำอวยพร 24 แบบ แยกตามหมวดหมู่
│   │   ├── ThemeSelector.tsx         # ตัวเลือกทั้ง 6 ธีมพร้อมภาพตัวอย่าง
│   │   └── ToastContainer.tsx        # ระบบแจ้งเตือน Toast
│   ├── constants/defaults.ts         # ค่าเริ่มต้น (ชื่อผู้ส่ง, คำลงท้าย, ปี 2027/2570/๒๕๗๐)
│   ├── data/templates.ts             # คำอวยพร 24 แบบ ครบ 9 หมวดหมู่
│   ├── lib/
│   │   ├── flex/                     # แยก Flex Generator & Validator ออกจาก UI ชัดเจน
│   │   │   ├── generator.ts
│   │   │   ├── sanitizer.ts
│   │   │   ├── themes.ts
│   │   │   ├── types.ts
│   │   │   └── validator.ts
│   │   ├── liff/                     # LINE LIFF SDK Integration
│   │   │   ├── client.ts
│   │   │   ├── service.ts
│   │   │   └── types.ts
│   │   └── storage/cardStorage.ts    # LocalStorage Persistence (Draft + Favorites)
│   └── test/                         # Automated Unit & Integration Tests + Mock LIFF SDK
├── .env.example
├── index.html
├── package.json
└── vite.config.ts
```

---

## วิธีรันในเครื่อง (Local Development)

### 1. ติดตั้ง Dependencies

```bash
npm install
```

### 2. สร้างไฟล์ Environment Variables (ไม่บังคับหากต้องการทดสอบใน Preview Mode)

คัดลอก `.env.example` เป็น `.env.local`:

```bash
cp .env.example .env.local
```

หากยังไม่มี LIFF ID สามารถปล่อย `VITE_LIFF_ID=` ว่างไว้ แอปจะทำงานใน **Preview Mode** อัตโนมัติ

### 3. เริ่มเซิร์ฟเวอร์พัฒนา

```bash
npm run dev
```

เปิดเบราว์เซอร์ที่ `http://localhost:5173`

### 4. รันชุดทดสอบและตรวจสอบ TypeScript / Production Build

```bash
npm run lint     # ตรวจสอบ TypeScript
npm test         # รัน Unit & Integration Tests ทั้งหมดด้วย Vitest
npm run build    # สร้างไฟล์ Production ในโฟลเดอร์ dist/
npm run preview  # ทดสอบ Production Build ในเครื่อง
```

---

## คู่มือการตั้งค่า LINE Developers Console (ทีละขั้นตอน)

### ขั้นตอนที่ 1: สร้าง LINE Login Channel
1. เข้าสู่ [LINE Developers Console](https://developers.line.biz/console/) และล็อกอินด้วยบัญชี LINE ของคุณ
2. เลือกหรือสร้าง **Provider** ใหม่
3. กด **Create a new channel** เลือก **LINE Login**
4. กรอกข้อมูลพื้นฐาน:
   - Channel name: เช่น `New Year 2027 Greeting Card`
   - Channel description: คำอธิบายสั้น ๆ
   - App types: ติ๊กเลือก **Web app**
5. กด **Create** เพื่อสร้าง Channel

### ขั้นตอนที่ 2: สร้าง LIFF Application
1. เข้าไปที่ LINE Login Channel ที่สร้างไว้ แล้วคลิกแท็บ **LIFF**
2. กดปุ่ม **Add**
3. ตั้งค่าดังนี้:
   - **LIFF app name**: `New Year 2027 Card`
   - **Size**: เลือก `Full` (แนะนำเพื่อให้แก้ไขและดูตัวอย่างการ์ดได้เต็มหน้าจอมือถือ)
   - **Endpoint URL**: ใส่ URL ที่ได้จาก Cloudflare Pages เช่น `https://newyear2027.pages.dev` (ต้องเป็น `https://` เท่านั้น)
   - **Scopes**: ติ๊กเลือก `profile` และ `openid` (และ `chat_message.write` หากต้องการเผื่ออนาคต)
   - **Bot link feature**: เลือก `Off` (ไม่จำเป็นต้องใช้ Messaging API Bot)

### ขั้นตอนที่ 3: เปิดใช้งาน Share Target Picker (สำคัญมาก!)
1. ในหน้าตั้งค่า LIFF App เดียวกัน ให้เลื่อนลงมาที่หัวข้อ **Share target picker**
2. กดเปิดสวิตช์เป็น **On**
3. กด **Add** หรือ **Update** เพื่อบันทึก
4. คัดลอก **LIFF ID** ที่ได้ (รูปแบบเช่น `2001234567-AbCdEfGh`) และ **LIFF URL** (`https://liff.line.me/2001234567-AbCdEfGh`)

### ขั้นตอนที่ 4: เผยแพร่ Channel (Publish)
- หาก Channel ยังอยู่ในสถานะ **Developing** จะสามารถทดสอบได้เฉพาะบัญชีที่เป็น Admin/Tester ใน Console
- เมื่อพร้อมให้ผู้อื่นใช้งาน ให้กดปุ่ม **Developing -> Publish** ที่มุมบนซ้ายของ Channel

---

## คู่มือการ Deploy บน Cloudflare Pages

1. Push โค้ดโปรเจกต์ขึ้น GitHub / GitLab Repository
2. เข้าสู่ [Cloudflare Dashboard](https://dash.cloudflare.com/) ไปที่ **Workers & Pages** → **Create** → **Pages** → **Connect to Git**
3. เลือก Repository ของโปรเจกต์นี้
4. ตั้งค่า Build Configuration:
   - **Framework preset**: `Vite`
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
5. ตั้งค่า **Environment variables** (Production และ Preview):
   - `VITE_LIFF_ID` = ค่า LIFF ID ที่คัดลอกจาก LINE Developers Console (เช่น `2001234567-AbCdEfGh`)
   - *(ไม่บังคับ)* `VITE_PUBLIC_ORIGIN` = URL โดเมนจริงของคุณ เช่น `https://newyear2027.pages.dev` (หากไม่กำหนด ระบบจะใช้ `window.location.origin` ของ Cloudflare Pages อัตโนมัติ)
6. กด **Save and Deploy**
7. นำ URL ของ Cloudflare Pages ที่ได้ (เช่น `https://newyear2027.pages.dev`) ไปอัปเดตในช่อง **Endpoint URL** ของ LIFF App ใน LINE Developers Console
8. เปิดลิงก์ `https://liff.line.me/<YOUR_LIFF_ID>` ผ่านแอป LINE บนมือถือเพื่อทดสอบการส่งการ์ดจริง

---

## การนำกลับมาใช้งานในปีถัดไป

สามารถปรับปีสำหรับเทศกาลปีใหม่ถัดไปได้จากศูนย์กลางในไฟล์เดียวที่ `src/constants/defaults.ts` (`EVENT_CONFIG`, `YEAR_OPTIONS`, `replaceYearTokens`) และคำอวยพรทั้งหมดใน `src/data/templates.ts` ใช้ตัวแปร `{{YEAR}}` อัตโนมัติ จึงสามารถเปลี่ยนปีได้อย่างรวดเร็วโดยไม่ต้องแก้โค้ดกระจายหลายไฟล์
