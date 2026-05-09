# Simple WhatsApp OTP Backend

Backend WhatsApp OTP ringan untuk aplikasi internal delivery project. Project ini memakai Node.js, Express, dan `@whiskeysockets/baileys` tanpa Puppeteer, tanpa Chromium, tanpa browser/headless Chrome, dan tanpa `whatsapp-web.js`.

## Fitur

- Login WhatsApp via QR di terminal
- Session permanen memakai Baileys multi-file auth state di folder `sessions/`
- Auto reconnect saat koneksi putus
- REST API Express dengan API key sederhana
- OTP 6 digit, expired 5 menit
- Rate limit OTP per nomor
- Validasi nomor Indonesia otomatis: `08xxxx` menjadi `628xxxx`
- Logging sederhana dengan Pino
- Siap jalan dengan PM2 di VPS kecil

## Struktur Folder

```text
.
├── server.js
├── package.json
├── ecosystem.config.js
├── .env.example
├── src
│   ├── config
│   ├── controllers
│   ├── middleware
│   ├── routes
│   ├── services
│   └── utils
└── sessions
```

Folder `sessions/` dibuat otomatis saat bot dijalankan dan tidak boleh dihapus kecuali ingin login ulang.

## Environment

Copy file environment:

```bash
cp .env.example .env
nano .env
```

Minimal isi yang wajib diganti:

```env
PORT=3000
API_KEY=ganti-dengan-secret-yang-panjang
SESSION_DIR=./sessions
```

## Install di Hostinger VPS Ubuntu

Update server dan install dependency dasar:

```bash
sudo apt update
sudo apt install -y curl git build-essential python3 make g++
```

Install Node.js LTS dengan nvm:

```bash
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.3/install.sh | bash
source ~/.bashrc
nvm install --lts
nvm use --lts
node -v
npm -v
```

Baileys terbaru membutuhkan Node.js `>=20.0.0`. Jika `node -v` lebih rendah dari 20, upgrade Node.js dulu.

Clone atau upload project ke VPS, lalu install dependency:

```bash
cd /var/www/simple-wa-bot
npm install
```

Jalankan test sintaks dasar:

```bash
npm run check
```

## Menjalankan dengan PM2

Install PM2:

```bash
npm install -g pm2
```

Start aplikasi:

```bash
pm2 start ecosystem.config.js
```

Simpan process list:

```bash
pm2 save
```

Aktifkan auto-start setelah reboot:

```bash
pm2 startup
```

PM2 akan menampilkan perintah `sudo env PATH=... pm2 startup ...`. Copy dan jalankan perintah itu, lalu:

```bash
pm2 save
```

## Cara Scan QR

Lihat log PM2:

```bash
pm2 logs simple-wa-otp-backend --lines 100
```

Saat pertama kali jalan, QR akan muncul di terminal log. Scan dari WhatsApp:

```text
WhatsApp > Settings > Linked Devices > Link a Device
```

Setelah berhasil scan, session tersimpan di folder `sessions/`, sehingga QR tidak perlu discan ulang saat restart normal.

## Restart Bot

Restart normal:

```bash
pm2 restart simple-wa-otp-backend
```

Jika status `logged_out` dan ingin login ulang dari awal:

```bash
pm2 stop simple-wa-otp-backend
rm -rf sessions
pm2 start ecosystem.config.js
pm2 logs simple-wa-otp-backend --lines 100
```

## Melihat Logs

```bash
pm2 logs simple-wa-otp-backend
pm2 logs simple-wa-otp-backend --lines 200
pm2 monit
```

## Setup Reverse Proxy Nginx

Install Nginx:

```bash
sudo apt install -y nginx
```

Buat config:

```bash
sudo nano /etc/nginx/sites-available/simple-wa-bot
```

Isi config, ganti `wa.example.com` dengan domain Anda:

```nginx
server {
    listen 80;
    server_name wa.example.com;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Aktifkan site:

```bash
sudo ln -s /etc/nginx/sites-available/simple-wa-bot /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

## Setup SSL

Install Certbot:

```bash
sudo apt install -y certbot python3-certbot-nginx
```

Generate SSL:

```bash
sudo certbot --nginx -d wa.example.com
```

Cek auto-renew:

```bash
sudo certbot renew --dry-run
```

## API Authentication

Semua endpoint API selain `/` wajib memakai header:

```http
x-api-key: ganti-dengan-secret-yang-panjang
```

Atau:

```http
Authorization: Bearer ganti-dengan-secret-yang-panjang
```

## Endpoint

### GET /status

```bash
curl -X GET https://wa.example.com/status \
  -H "x-api-key: ganti-dengan-secret-yang-panjang"
```

Contoh response:

```json
{
  "success": true,
  "message": "Status fetched",
  "status": "open",
  "connected": true,
  "qrAvailable": false,
  "user": {
    "id": "628xxxx@s.whatsapp.net",
    "name": "Bot"
  },
  "reconnectAttempts": 0,
  "lastDisconnectReason": null
}
```

### POST /send-otp

Body:

```json
{
  "phone": "628xxxx"
}
```

Nomor `08xxxx` otomatis dinormalisasi menjadi `628xxxx`.

Format pesan WhatsApp:

```text
Kode OTP Anda: 123456. Berlaku 5 menit.
```

Request:

```bash
curl -X POST https://wa.example.com/send-otp \
  -H "Content-Type: application/json" \
  -H "x-api-key: ganti-dengan-secret-yang-panjang" \
  -d '{"phone":"081234567890"}'
```

Response:

```json
{
  "success": true,
  "message": "OTP sent",
  "otp": "hidden"
}
```

### POST /verify-otp

Body:

```json
{
  "phone": "628xxxx",
  "otp": "123456"
}
```

Request:

```bash
curl -X POST https://wa.example.com/verify-otp \
  -H "Content-Type: application/json" \
  -H "x-api-key: ganti-dengan-secret-yang-panjang" \
  -d '{"phone":"081234567890","otp":"123456"}'
```

Response:

```json
{
  "success": true,
  "message": "OTP verified",
  "verified": true
}
```

### POST /send-message

Body:

```json
{
  "phone": "628xxxx",
  "message": "Pesanan Anda sedang dikirim."
}
```

Request:

```bash
curl -X POST https://wa.example.com/send-message \
  -H "Content-Type: application/json" \
  -H "x-api-key: ganti-dengan-secret-yang-panjang" \
  -d '{"phone":"081234567890","message":"Pesanan Anda sedang dikirim."}'
```

Response:

```json
{
  "success": true,
  "message": "Message sent",
  "to": "6281234567890",
  "messageId": "ABCDEF123456"
}
```

## Rate Limit OTP

Default:

```env
OTP_RATE_LIMIT_WINDOW_MINUTES=15
OTP_RATE_LIMIT_MAX=3
```

Artinya satu nomor hanya bisa meminta OTP maksimal 3 kali per 15 menit.

OTP disimpan sementara dengan `Map()` memory cache. Jika process restart, OTP yang belum diverifikasi akan hilang. Ini sesuai untuk service ringan di satu VPS. Jangan jalankan PM2 dalam mode cluster karena session WhatsApp dan OTP memory cache hanya aman untuk satu instance.

## Contoh Integrasi Laravel

Tambahkan ke `.env` Laravel:

```env
WA_OTP_BASE_URL=https://wa.example.com
WA_OTP_API_KEY=ganti-dengan-secret-yang-panjang
```

Tambahkan ke `config/services.php`:

```php
'wa_otp' => [
    'base_url' => env('WA_OTP_BASE_URL'),
    'api_key' => env('WA_OTP_API_KEY'),
],
```

Kirim OTP:

```php
use Illuminate\Support\Facades\Http;

$response = Http::withHeaders([
    'x-api-key' => config('services.wa_otp.api_key'),
])->post(config('services.wa_otp.base_url') . '/send-otp', [
    'phone' => $user->phone,
]);

if ($response->successful() && $response->json('success')) {
    // OTP terkirim
}
```

Verifikasi OTP:

```php
use Illuminate\Support\Facades\Http;

$response = Http::withHeaders([
    'x-api-key' => config('services.wa_otp.api_key'),
])->post(config('services.wa_otp.base_url') . '/verify-otp', [
    'phone' => $request->phone,
    'otp' => $request->otp,
]);

if ($response->successful() && $response->json('verified')) {
    // OTP valid
}
```

Kirim notifikasi sederhana:

```php
use Illuminate\Support\Facades\Http;

Http::withHeaders([
    'x-api-key' => config('services.wa_otp.api_key'),
])->post(config('services.wa_otp.base_url') . '/send-message', [
    'phone' => $order->customer_phone,
    'message' => 'Pesanan Anda sedang dikirim.',
]);
```

## Catatan Production

- Gunakan nomor WhatsApp khusus operasional, bukan nomor pribadi utama.
- Jangan commit `.env` dan folder `sessions/`.
- Batasi akses endpoint dengan firewall atau allowlist IP jika memungkinkan.
- Pastikan domain sudah memakai HTTPS sebelum dipakai aplikasi utama.
- Backup folder `sessions/` jika ingin memindahkan bot ke VPS lain tanpa scan ulang.
- Baileys bukan API resmi WhatsApp Business. Untuk kebutuhan compliance tinggi, gunakan WhatsApp Business Platform resmi.
