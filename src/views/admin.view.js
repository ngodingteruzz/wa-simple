const renderAdminPage = () => `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>WhatsApp OTP Backend</title>
  <style>
    :root {
      color-scheme: light;
      --bg: #f7f8fb;
      --surface: #ffffff;
      --surface-2: #eef2f7;
      --text: #17202a;
      --muted: #65748b;
      --border: #d9e0ea;
      --accent: #0f766e;
      --accent-2: #134e4a;
      --danger: #b42318;
      --ok: #067647;
      --warn: #b54708;
    }

    * {
      box-sizing: border-box;
    }

    body {
      margin: 0;
      min-height: 100vh;
      background: var(--bg);
      color: var(--text);
      font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    }

    .app {
      width: min(1120px, calc(100% - 32px));
      margin: 0 auto;
      padding: 28px 0 40px;
    }

    header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      margin-bottom: 22px;
    }

    h1, h2 {
      margin: 0;
      letter-spacing: 0;
    }

    h1 {
      font-size: clamp(24px, 4vw, 34px);
      line-height: 1.1;
    }

    h2 {
      font-size: 18px;
      margin-bottom: 14px;
    }

    p {
      margin: 0;
      color: var(--muted);
      line-height: 1.55;
    }

    .panel {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 20px;
    }

    .login {
      width: min(440px, 100%);
      margin: 12vh auto 0;
    }

    .grid {
      display: grid;
      grid-template-columns: minmax(280px, 0.9fr) minmax(320px, 1.1fr);
      gap: 16px;
      align-items: start;
    }

    .hidden {
      display: none !important;
    }

    label {
      display: block;
      margin: 14px 0 7px;
      font-size: 14px;
      font-weight: 650;
    }

    input, textarea, button {
      width: 100%;
      font: inherit;
    }

    input, textarea {
      border: 1px solid var(--border);
      border-radius: 6px;
      padding: 11px 12px;
      background: #fff;
      color: var(--text);
      outline: none;
    }

    input:focus, textarea:focus {
      border-color: var(--accent);
      box-shadow: 0 0 0 3px rgba(15, 118, 110, 0.14);
    }

    textarea {
      min-height: 110px;
      resize: vertical;
    }

    button {
      border: 0;
      border-radius: 6px;
      padding: 11px 14px;
      background: var(--accent);
      color: white;
      font-weight: 700;
      cursor: pointer;
    }

    button:hover {
      background: var(--accent-2);
    }

    button.secondary {
      width: auto;
      background: var(--surface-2);
      color: var(--text);
      border: 1px solid var(--border);
    }

    .actions {
      display: flex;
      gap: 10px;
      align-items: center;
      margin-top: 16px;
    }

    .status-line {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin: 14px 0 18px;
    }

    .pill {
      display: inline-flex;
      align-items: center;
      border-radius: 999px;
      border: 1px solid var(--border);
      padding: 6px 10px;
      background: var(--surface-2);
      color: var(--muted);
      font-size: 13px;
      font-weight: 650;
    }

    .pill.ok {
      color: var(--ok);
      background: #ecfdf3;
      border-color: #abefc6;
    }

    .pill.warn {
      color: var(--warn);
      background: #fffaeb;
      border-color: #fedf89;
    }

    .pill.danger {
      color: var(--danger);
      background: #fef3f2;
      border-color: #fecdca;
    }

    .qr-wrap {
      display: grid;
      place-items: center;
      min-height: 360px;
      background: var(--surface-2);
      border: 1px dashed var(--border);
      border-radius: 8px;
      padding: 16px;
    }

    .qr-wrap img {
      width: min(320px, 100%);
      height: auto;
      background: #fff;
      border-radius: 6px;
      padding: 10px;
    }

    .message {
      margin-top: 14px;
      padding: 11px 12px;
      border-radius: 6px;
      background: var(--surface-2);
      color: var(--muted);
      font-size: 14px;
    }

    .message.error {
      color: var(--danger);
      background: #fef3f2;
    }

    .message.success {
      color: var(--ok);
      background: #ecfdf3;
    }

    .muted {
      color: var(--muted);
      font-size: 14px;
    }

    .code-output {
      max-height: 360px;
      overflow: auto;
      margin: 14px 0 0;
      padding: 12px;
      border-radius: 6px;
      background: #101828;
      color: #e4e7ec;
      font-size: 12px;
      line-height: 1.55;
      white-space: pre-wrap;
      word-break: break-word;
    }

    @media (max-width: 800px) {
      .app {
        width: min(100% - 24px, 1120px);
        padding-top: 18px;
      }

      header, .grid {
        display: block;
      }

      header .actions {
        margin-top: 14px;
      }

      .panel {
        margin-bottom: 14px;
      }
    }
  </style>
</head>
<body>
  <main class="app">
    <section id="loginPanel" class="panel login">
      <h1>WhatsApp OTP</h1>
      <p>Masukkan password admin untuk membuka QR dan test kirim pesan.</p>
      <form id="loginForm">
        <label for="password">Password Admin</label>
        <input id="password" type="password" autocomplete="current-password" required>
        <div class="actions">
          <button type="submit">Masuk</button>
        </div>
      </form>
      <div id="loginMessage" class="message hidden"></div>
    </section>

    <section id="dashboard" class="hidden">
      <header>
        <div>
          <h1>WhatsApp OTP Backend</h1>
          <p>Scan QR, cek koneksi, dan kirim pesan test dari dashboard ini.</p>
        </div>
        <div class="actions">
          <button id="refreshButton" class="secondary" type="button">Refresh</button>
          <button id="logoutButton" class="secondary" type="button">Keluar</button>
        </div>
      </header>

      <div class="grid">
        <section class="panel">
          <h2>Status</h2>
          <div class="status-line">
            <span id="statusPill" class="pill">loading</span>
            <span id="connectedPill" class="pill">checking</span>
          </div>
          <p id="userInfo" class="muted">User WhatsApp belum terhubung.</p>
          <div id="statusMessage" class="message">Memuat status...</div>
        </section>

        <section class="panel">
          <h2>QR Login</h2>
          <div id="qrWrap" class="qr-wrap">
            <p>Menunggu QR dari WhatsApp...</p>
          </div>
        </section>

        <section class="panel">
          <h2>Test Kirim Pesan</h2>
          <form id="messageForm">
            <label for="phone">Nomor WhatsApp</label>
            <input id="phone" placeholder="081234567890" required>
            <label for="message">Pesan</label>
            <textarea id="message" required>Test pesan dari WhatsApp OTP backend.</textarea>
            <div class="actions">
              <button type="submit">Kirim Pesan</button>
            </div>
          </form>
          <div id="sendMessage" class="message hidden"></div>
        </section>

        <section class="panel">
          <h2>Baileys Toolbox</h2>
          <p class="muted">Action advanced mengikuti whitelist dari dokumentasi Baileys. Pakai hanya untuk operator internal.</p>
          <label for="actionName">Action</label>
          <input id="actionName" placeholder="message.send">
          <label for="actionParams">Params JSON</label>
          <textarea id="actionParams" spellcheck="false">{
  "to": "081234567890",
  "type": "text",
  "text": "Test dari Baileys toolbox"
}</textarea>
          <div class="actions">
            <button id="runActionButton" type="button">Jalankan Action</button>
            <button id="loadCapabilitiesButton" class="secondary" type="button">Lihat Capabilities</button>
          </div>
          <div id="toolboxMessage" class="message hidden"></div>
          <pre id="capabilitiesOutput" class="code-output"></pre>
        </section>
      </div>
    </section>
  </main>

  <script>
    const adminPasswordKey = 'waOtpAdminPassword';
    const loginPanel = document.getElementById('loginPanel');
    const dashboard = document.getElementById('dashboard');
    const loginForm = document.getElementById('loginForm');
    const loginMessage = document.getElementById('loginMessage');
    const messageForm = document.getElementById('messageForm');
    const sendMessage = document.getElementById('sendMessage');
    const statusMessage = document.getElementById('statusMessage');
    const statusPill = document.getElementById('statusPill');
    const connectedPill = document.getElementById('connectedPill');
    const userInfo = document.getElementById('userInfo');
    const qrWrap = document.getElementById('qrWrap');
    const refreshButton = document.getElementById('refreshButton');
    const logoutButton = document.getElementById('logoutButton');
    const actionName = document.getElementById('actionName');
    const actionParams = document.getElementById('actionParams');
    const runActionButton = document.getElementById('runActionButton');
    const loadCapabilitiesButton = document.getElementById('loadCapabilitiesButton');
    const toolboxMessage = document.getElementById('toolboxMessage');
    const capabilitiesOutput = document.getElementById('capabilitiesOutput');

    let refreshTimer = null;

    const getPassword = () => sessionStorage.getItem(adminPasswordKey);

    const setMessage = (element, text, type) => {
      element.textContent = text;
      element.className = 'message ' + (type || '');
      element.classList.remove('hidden');
    };

    const clearMessage = (element) => {
      element.textContent = '';
      element.className = 'message hidden';
    };

    const request = async (url, options = {}) => {
      const headers = {
        'Content-Type': 'application/json',
        ...(options.headers || {})
      };

      const password = getPassword();
      if (password) {
        headers['x-admin-password'] = password;
      }

      const response = await fetch(url, {
        ...options,
        headers
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok || data.success === false) {
        throw new Error(data.message || 'Request gagal');
      }

      return data;
    };

    const showDashboard = () => {
      loginPanel.classList.add('hidden');
      dashboard.classList.remove('hidden');
      loadStatus();
      refreshTimer = setInterval(loadStatus, 5000);
    };

    const showLogin = () => {
      dashboard.classList.add('hidden');
      loginPanel.classList.remove('hidden');
      if (refreshTimer) {
        clearInterval(refreshTimer);
        refreshTimer = null;
      }
    };

    const updatePill = (element, text, state) => {
      element.textContent = text;
      element.className = 'pill ' + (state || '');
    };

    const loadStatus = async () => {
      try {
        const data = await request('/admin/api/status');
        const connected = Boolean(data.connected);
        const status = data.status || 'unknown';

        updatePill(statusPill, status, connected ? 'ok' : status === 'qr' ? 'warn' : 'danger');
        updatePill(connectedPill, connected ? 'connected' : 'not connected', connected ? 'ok' : 'warn');

        if (data.user && data.user.id) {
          userInfo.textContent = 'Terhubung sebagai ' + data.user.id;
        } else {
          userInfo.textContent = 'User WhatsApp belum terhubung.';
        }

        if (data.qrImage) {
          qrWrap.innerHTML = '<img alt="WhatsApp login QR" src="' + data.qrImage + '">';
          statusMessage.textContent = 'QR tersedia. Scan dari WhatsApp Linked Devices.';
        } else if (connected) {
          qrWrap.innerHTML = '<p>WhatsApp sudah terhubung. QR tidak diperlukan.</p>';
          statusMessage.textContent = 'Bot siap mengirim OTP dan notifikasi.';
        } else {
          qrWrap.innerHTML = '<p>QR belum tersedia. Tunggu reconnect atau restart app dari hPanel.</p>';
          statusMessage.textContent = 'Status terakhir: ' + status;
        }
      } catch (error) {
        if (String(error.message).includes('Invalid admin password')) {
          sessionStorage.removeItem(adminPasswordKey);
          showLogin();
          setMessage(loginMessage, 'Password admin tidak valid.', 'error');
          return;
        }

        setMessage(statusMessage, error.message, 'error');
      }
    };

    loginForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      clearMessage(loginMessage);
      const password = document.getElementById('password').value;
      sessionStorage.setItem(adminPasswordKey, password);

      try {
        await request('/admin/api/login', {
          method: 'POST',
          body: JSON.stringify({ password })
        });
        showDashboard();
      } catch (error) {
        sessionStorage.removeItem(adminPasswordKey);
        setMessage(loginMessage, error.message, 'error');
      }
    });

    messageForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      clearMessage(sendMessage);

      try {
        const data = await request('/admin/api/send-message', {
          method: 'POST',
          body: JSON.stringify({
            phone: document.getElementById('phone').value,
            message: document.getElementById('message').value
          })
        });

        setMessage(sendMessage, 'Pesan terkirim ke ' + data.to + '.', 'success');
      } catch (error) {
        setMessage(sendMessage, error.message, 'error');
      }
    });

    refreshButton.addEventListener('click', loadStatus);

    loadCapabilitiesButton.addEventListener('click', async () => {
      clearMessage(toolboxMessage);

      try {
        const data = await request('/admin/api/baileys/capabilities');
        capabilitiesOutput.textContent = JSON.stringify(data, null, 2);
        setMessage(toolboxMessage, data.count + ' Baileys capabilities dimuat.', 'success');
      } catch (error) {
        setMessage(toolboxMessage, error.message, 'error');
      }
    });

    runActionButton.addEventListener('click', async () => {
      clearMessage(toolboxMessage);

      try {
        const params = JSON.parse(actionParams.value || '{}');
        const data = await request('/admin/api/baileys/action', {
          method: 'POST',
          body: JSON.stringify({
            action: actionName.value,
            params
          })
        });

        capabilitiesOutput.textContent = JSON.stringify(data, null, 2);
        setMessage(toolboxMessage, 'Action berhasil dijalankan.', 'success');
      } catch (error) {
        setMessage(toolboxMessage, error.message, 'error');
      }
    });

    logoutButton.addEventListener('click', () => {
      sessionStorage.removeItem(adminPasswordKey);
      showLogin();
    });

    if (getPassword()) {
      showDashboard();
    }
  </script>
</body>
</html>`;

module.exports = {
  renderAdminPage
};
