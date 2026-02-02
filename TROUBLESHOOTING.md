# คู่มือแก้ไขปัญหา (Troubleshooting Guide)

## ปัญหาที่พบบ่อย

### 1. ❌ **Error: POST /api/login 400 (Bad Request)**

**สาเหตุ:** ฐานข้อมูล D1 ยังไม่ได้ถูกสร้างหรือ initialize

**วิธีแก้:**

```bash
cd backend
npx wrangler d1 execute dlife-db --local --file=./schema.sql
```

**ตรวจสอบว่าสำเร็จ:**
- ควรเห็นข้อความ "Executed X commands in Y seconds"
- ไม่มี error messages

---

### 2. ❌ **Error: Failed to load resource: net::ERR_NETWORK_CHANGED**

**สาเหตุ:** การเชื่อมต่ออินเทอร์เน็ตเปลี่ยนแปลงขณะโหลดวิดีโอจาก R2

**วิธีแก้:**
- รีเฟรชหน้าเว็บ
- ตรวจสอบการเชื่อมต่ออินเทอร์เน็ต
- ลองโหลดวิดีโออีกครั้ง

**หมายเหตุ:** ปัญหานี้ไม่ส่งผลต่อการอัปโหลด (อัปโหลดยังคงสำเร็จ)

---

### 3. ❌ **Backend ไม่ทำงาน**

**อาการ:** API ไม่ตอบกลับ, หน้าเว็บโหลดไม่ได้

**วิธีแก้:**

1. **ตรวจสอบว่า Backend กำลังรันอยู่:**
   ```bash
   cd backend
   npx wrangler dev
   ```

2. **ควรเห็น:**
   ```
   ⛅️ wrangler 3.x.x
   ------------------
   Your worker has access to the following bindings:
   - D1 Databases:
     - DB: dlife-db
   ⎔ Starting local server...
   [wrangler:inf] Ready on http://127.0.0.1:8787
   ```

3. **ถ้าเห็น error:**
   - ลบ `.wrangler` folder และรันใหม่
   - ตรวจสอบ `wrangler.toml` ว่าถูกต้อง

---

### 4. ❌ **Frontend ไม่ทำงาน**

**อาการ:** หน้าเว็บขาว, ไม่แสดงอะไร

**วิธีแก้:**

1. **ตรวจสอบว่า Frontend กำลังรันอยู่:**
   ```bash
   cd frontend
   npm run dev
   ```

2. **ควรเห็น:**
   ```
   ▲ Next.js 14.x.x
   - Local:        http://localhost:3000
   - Network:      http://192.168.x.x:3000
   
   ✓ Ready in Xs
   ```

3. **ถ้าเห็น error:**
   - ลบ `.next` folder และรันใหม่
   - รัน `npm install` อีกครั้ง

---

### 5. ❌ **วิดีโอไม่เล่น (Video won't play)**

**สาเหตุ:** Presigned URL หมดอายุ

**วิธีแก้:**
- รีเฟรชหน้า Admin Dashboard
- ระบบจะสร้าง URL ใหม่ที่ใช้งานได้ 1 ชั่วโมง

---

### 6. ❌ **ไม่สามารถอัปโหลดวิดีโอได้**

**อาการ:** Error ขณะอัปโหลด

**วิธีแก้:**

1. **ตรวจสอบ R2 Credentials:**
   - เปิด `backend/.dev.vars`
   - ตรวจสอบว่ามี:
     ```
     R2_ACCESS_KEY_ID=your_key
     R2_SECRET_ACCESS_KEY=your_secret
     R2_ACCOUNT_ID=your_account_id
     BUCKET_NAME=your_bucket_name
     ```

2. **ตรวจสอบ R2 Bucket:**
   - Login เข้า Cloudflare Dashboard
   - ไปที่ R2 → ตรวจสอบว่า bucket มีอยู่จริง
   - ตรวจสอบ CORS settings

---

### 7. ❌ **Admin Dashboard ว่างเปล่า**

**สาเหตุ:** ไม่มีข้อมูลในฐานข้อมูล

**วิธีแก้:**

1. **ตรวจสอบว่ามีข้อมูล seed:**
   ```bash
   cd backend
   npx wrangler d1 execute dlife-db --local --command="SELECT * FROM users"
   ```

2. **ถ้าไม่มีข้อมูล:**
   ```bash
   npx wrangler d1 execute dlife-db --local --file=./schema.sql
   ```

---

## ขั้นตอนการรันระบบ (Complete Setup)

### **ครั้งแรก (First Time Setup):**

```bash
# 1. Install Dependencies
cd backend
npm install

cd ../frontend
npm install

# 2. Setup Database
cd ../backend
npx wrangler d1 execute dlife-db --local --file=./schema.sql

# 3. Configure R2 (ถ้ายังไม่ได้ทำ)
# สร้างไฟล์ backend/.dev.vars และใส่ credentials
```

### **ทุกครั้งที่รัน (Every Time):**

**Terminal 1 - Backend:**
```bash
cd backend
npx wrangler dev
```

**Terminal 2 - Frontend:**
```bash
cd frontend
npm run dev
```

**เปิดเบราว์เซอร์:**
```
http://localhost:3000
```

---

## การตรวจสอบว่าระบบทำงานปกติ

### ✅ **Checklist:**

- [ ] Backend รันที่ `http://127.0.0.1:8787`
- [ ] Frontend รันที่ `http://localhost:3000`
- [ ] Database มีข้อมูล seed (users, categories, words)
- [ ] สามารถ login ได้ (เบอร์ `0812345678`)
- [ ] เห็นหมวดหมู่ทั้งหมด
- [ ] เห็นคำศัพท์ในหมวดหมู่
- [ ] สามารถบันทึกวิดีโอได้
- [ ] Admin login ได้ (เบอร์ `0000000000`)
- [ ] Admin เห็น dashboard

---

## ข้อมูล Login สำหรับทดสอบ

### **ผู้ใช้ทั่วไป:**
- เบอร์: `0812345678`
- ชื่อ: ผู้ใช้ทดสอบ

### **Admin:**
- เบอร์: `0000000000`
- ชื่อ: Admin

---

## Log Messages ที่ควรเห็น

### **✅ ปกติ (Normal):**

```
เริ่มอัปโหลด... [size] [duration]
อัปโหลดสำเร็จ!
[Fast Refresh] rebuilding
```

### **❌ ผิดปกติ (Error):**

```
POST http://127.0.0.1:8787/api/login 400 (Bad Request)
→ แก้: รัน database initialization

Failed to load resource: net::ERR_NETWORK_CHANGED
→ แก้: รีเฟรชหน้าเว็บ

Error: ไม่สามารถรับ URL สำหรับอัปโหลดได้
→ แก้: ตรวจสอบ R2 credentials
```

---

## คำสั่งที่มีประโยชน์

### **ดูข้อมูลในฐานข้อมูล:**

```bash
# ดู users
npx wrangler d1 execute dlife-db --local --command="SELECT * FROM users"

# ดู categories
npx wrangler d1 execute dlife-db --local --command="SELECT * FROM categories"

# ดู words
npx wrangler d1 execute dlife-db --local --command="SELECT * FROM words"

# ดู submissions
npx wrangler d1 execute dlife-db --local --command="SELECT * FROM submissions"
```

### **ล้างข้อมูลและเริ่มใหม่:**

```bash
# ลบฐานข้อมูลเก่า
rm -rf .wrangler

# สร้างใหม่
npx wrangler d1 execute dlife-db --local --file=./schema.sql
```

### **ดู Logs แบบเรียลไทม์:**

```bash
# Backend logs
cd backend
npx wrangler dev

# Frontend logs  
cd frontend
npm run dev
```

---

## ติดต่อขอความช่วยเหลือ

ถ้ายังแก้ไขปัญหาไม่ได้:

1. **เก็บ Error Message:** Copy ข้อความ error ทั้งหมด
2. **เก็บ Console Logs:** เปิด DevTools (F12) → Console → Copy logs
3. **ตรวจสอบ Network Tab:** ดูว่า API ไหนที่ fail
4. **ส่งข้อมูลเหล่านี้:** เพื่อขอความช่วยเหลือ

---

## สรุป

ปัญหาส่วนใหญ่เกิดจาก:
1. ❌ ฐานข้อมูลยังไม่ได้ initialize
2. ❌ Backend/Frontend ไม่ได้รัน
3. ❌ R2 credentials ไม่ถูกต้อง

**วิธีแก้ที่ดีที่สุด:**
1. ✅ รัน database initialization
2. ✅ เปิด Backend และ Frontend ใน 2 terminals
3. ✅ ตรวจสอบว่าทุกอย่างรันที่ port ที่ถูกต้อง
4. ✅ รีเฟรชหน้าเว็บ

**หากทำตามนี้แล้ว ระบบควรทำงานได้ปกติ! 🎉**
