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

    .wide {
      grid-column: 1 / -1;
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

    input, textarea, select, button {
      width: 100%;
      font: inherit;
    }

    input, textarea, select {
      border: 1px solid var(--border);
      border-radius: 6px;
      padding: 11px 12px;
      background: #fff;
      color: var(--text);
      outline: none;
    }

    input:focus, textarea:focus, select:focus {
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

    button.secondary,
    .button-link {
      width: auto;
      background: var(--surface-2);
      color: var(--text);
      border: 1px solid var(--border);
    }

    .button-link {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      border-radius: 6px;
      padding: 11px 14px;
      text-decoration: none;
      font-weight: 700;
      min-height: 44px;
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

    .toolbox-grid {
      display: grid;
      grid-template-columns: minmax(220px, 0.75fr) minmax(320px, 1.25fr);
      gap: 16px;
      align-items: start;
      margin-top: 14px;
    }

    .capability-list {
      display: grid;
      gap: 8px;
      margin-top: 12px;
      max-height: 440px;
      overflow: auto;
    }

    .capability-item {
      border: 1px solid var(--border);
      border-radius: 6px;
      background: #fff;
      padding: 10px;
      text-align: left;
      color: var(--text);
      cursor: pointer;
    }

    .capability-item.active {
      border-color: var(--accent);
      box-shadow: 0 0 0 3px rgba(15, 118, 110, 0.12);
    }

    .capability-item strong {
      display: block;
      font-size: 13px;
      margin-bottom: 4px;
    }

    .capability-item span {
      display: block;
      color: var(--muted);
      font-size: 12px;
      line-height: 1.4;
    }

    .param-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 12px;
    }

    .param-field.full {
      grid-column: 1 / -1;
    }

    .field-help {
      margin-top: 5px;
      color: var(--muted);
      font-size: 12px;
      line-height: 1.35;
    }

    .checkbox-row {
      display: flex;
      align-items: center;
      gap: 10px;
      min-height: 44px;
      border: 1px solid var(--border);
      border-radius: 6px;
      padding: 10px 12px;
      background: #fff;
    }

    .checkbox-row input {
      width: auto;
    }

    .preview-block {
      margin-top: 12px;
    }

    @media (max-width: 800px) {
      .app {
        width: min(100% - 24px, 1120px);
        padding-top: 18px;
      }

      header, .grid, .toolbox-grid, .param-grid {
        display: block;
      }

      header .actions {
        margin-top: 14px;
      }

      .panel {
        margin-bottom: 14px;
      }

      .param-field {
        margin-bottom: 12px;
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
          <a class="button-link" href="/docs" target="_blank" rel="noreferrer">Docs</a>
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
          <pre id="statusOutput" class="code-output"></pre>
        </section>

        <section class="panel">
          <h2>QR Login</h2>
          <div id="qrWrap" class="qr-wrap">
            <p>Menunggu QR dari WhatsApp...</p>
          </div>
        </section>

        <section class="panel">
          <h2>Session Guard</h2>
          <p class="muted">Session tersimpan di folder lokal dan dibackup berkala. Jangan hapus folder sessions atau session-backups saat deploy.</p>
          <div id="sessionMessage" class="message">Memuat info session...</div>
          <div class="actions">
            <button id="refreshSessionButton" class="secondary" type="button">Refresh Session</button>
            <button id="backupSessionButton" type="button">Backup Sekarang</button>
          </div>
          <label for="backupSelect">Restore Backup</label>
          <select id="backupSelect"></select>
          <div class="actions">
            <button id="restoreSessionButton" class="secondary" type="button">Restore Selected</button>
          </div>
          <pre id="sessionOutput" class="code-output"></pre>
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

        <section class="panel wide">
          <h2>Baileys Toolbox</h2>
          <p class="muted">Semua action advanced yang di-whitelist tersedia sebagai GUI. Pilih kategori, pilih action, isi field, lalu jalankan.</p>
          <div class="toolbox-grid">
            <div>
              <label for="categoryFilter">Kategori</label>
              <select id="categoryFilter"></select>
              <label for="actionSearch">Cari Action</label>
              <input id="actionSearch" placeholder="contoh: group, privacy, message">
              <div id="capabilityList" class="capability-list"></div>
            </div>
            <div>
              <h2 id="selectedActionTitle">Pilih action</h2>
              <p id="selectedActionDescription" class="muted">Daftar action akan dimuat setelah login.</p>
              <form id="toolboxForm">
                <div id="dynamicFields" class="param-grid"></div>
                <div class="actions">
                  <button id="runActionButton" type="submit">Jalankan Action</button>
                  <button id="loadCapabilitiesButton" class="secondary" type="button">Reload Capabilities</button>
                </div>
              </form>
              <div class="preview-block">
                <label for="payloadPreview">Payload Preview</label>
                <textarea id="payloadPreview" spellcheck="false"></textarea>
              </div>
              <div id="toolboxMessage" class="message hidden"></div>
              <pre id="capabilitiesOutput" class="code-output"></pre>
            </div>
          </div>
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
    const statusOutput = document.getElementById('statusOutput');
    const statusPill = document.getElementById('statusPill');
    const connectedPill = document.getElementById('connectedPill');
    const userInfo = document.getElementById('userInfo');
    const qrWrap = document.getElementById('qrWrap');
    const sessionMessage = document.getElementById('sessionMessage');
    const refreshSessionButton = document.getElementById('refreshSessionButton');
    const backupSessionButton = document.getElementById('backupSessionButton');
    const restoreSessionButton = document.getElementById('restoreSessionButton');
    const backupSelect = document.getElementById('backupSelect');
    const sessionOutput = document.getElementById('sessionOutput');
    const refreshButton = document.getElementById('refreshButton');
    const logoutButton = document.getElementById('logoutButton');
    const categoryFilter = document.getElementById('categoryFilter');
    const actionSearch = document.getElementById('actionSearch');
    const capabilityList = document.getElementById('capabilityList');
    const selectedActionTitle = document.getElementById('selectedActionTitle');
    const selectedActionDescription = document.getElementById('selectedActionDescription');
    const toolboxForm = document.getElementById('toolboxForm');
    const dynamicFields = document.getElementById('dynamicFields');
    const payloadPreview = document.getElementById('payloadPreview');
    const runActionButton = document.getElementById('runActionButton');
    const loadCapabilitiesButton = document.getElementById('loadCapabilitiesButton');
    const toolboxMessage = document.getElementById('toolboxMessage');
    const capabilitiesOutput = document.getElementById('capabilitiesOutput');

    let refreshTimer = null;
    let capabilities = [];
    let selectedCapability = null;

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
      loadSessionInfo().catch((error) => setMessage(sessionMessage, error.message, 'error'));
      loadCapabilities().catch((error) => setMessage(toolboxMessage, error.message, 'error'));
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

    const schemaText = (schema) => String(schema || '').toLowerCase();

    const isOptionalSchema = (schema) => schemaText(schema).includes('optional') || schemaText(schema).includes('default');

    const enumOptions = (schema) => {
      const firstPart = String(schema || '').split(' ')[0];
      return firstPart.includes('|') ? firstPart.split('|').filter(Boolean) : [];
    };

    const fieldKind = (name, schema) => {
      const text = schemaText(schema);
      const enums = enumOptions(schema);

      if (enums.length) return 'select';
      if (text.includes('boolean')) return 'boolean';
      if (text.includes('number')) return 'number';
      if (text.includes('object') || text.includes('[]') || text.includes('wamessagekey')) return 'json';
      if (name === 'url') return 'url';
      return 'text';
    };

    const defaultValueFor = (name, schema) => {
      const enums = enumOptions(schema);
      if (name === 'to') return '081234567890';
      if (name === 'text') return 'Test dari Baileys toolbox';
      if (name === 'phones') return '["081234567890"]';
      if (name === 'participants') return '["081234567890"]';
      if (name === 'messageIds') return '[]';
      if (name === 'jids') return '["081234567890"]';
      if (name === 'values') return '["Opsi 1","Opsi 2"]';
      if (name === 'contacts') return '[]';
      if (name === 'keys') return '[]';
      if (name === 'key') return '{}';
      if (name === 'content') return '';
      if (name === 'options') return '';
      if (name === 'modification') return '{}';
      if (name === 'contact') return '{}';
      if (name === 'latitude') return '-8.6705';
      if (name === 'longitude') return '115.2126';
      if (name === 'selectableCount') return '1';
      if (name === 'limit') return '10';
      if (name === 'count') return '10';
      if (name === 'since' || name === 'after' || name === 'duration' || name === 'startTime') return '0';
      return enums[0] || '';
    };

    const groupedCategories = () => {
      return Array.from(new Set(capabilities.map((capability) => capability.category))).sort();
    };

    const filteredCapabilities = () => {
      const category = categoryFilter.value;
      const query = actionSearch.value.trim().toLowerCase();

      return capabilities.filter((capability) => {
        const matchesCategory = category === 'all' || capability.category === category;
        const haystack = (capability.name + ' ' + capability.description + ' ' + capability.category).toLowerCase();
        return matchesCategory && (!query || haystack.includes(query));
      });
    };

    const renderCategoryFilter = () => {
      const current = categoryFilter.value || 'all';
      const options = ['all', ...groupedCategories()];
      categoryFilter.innerHTML = options.map((category) => {
        const label = category === 'all' ? 'Semua kategori' : category;
        return '<option value="' + category + '">' + label + '</option>';
      }).join('');
      categoryFilter.value = options.includes(current) ? current : 'all';
    };

    const renderCapabilityList = () => {
      const items = filteredCapabilities();

      if (!selectedCapability && items.length) {
        selectedCapability = items[0];
      }

      capabilityList.innerHTML = items.map((capability) => {
        const active = selectedCapability && selectedCapability.name === capability.name ? ' active' : '';
        return '<button type="button" class="capability-item' + active + '" data-action="' + capability.name + '">' +
          '<strong>' + capability.name + '</strong>' +
          '<span>' + capability.description + '</span>' +
          '</button>';
      }).join('');

      capabilityList.querySelectorAll('[data-action]').forEach((button) => {
        button.addEventListener('click', () => selectCapability(button.dataset.action));
      });
    };

    const selectCapability = (name) => {
      selectedCapability = capabilities.find((capability) => capability.name === name) || capabilities[0] || null;
      renderCapabilityList();
      renderDynamicFields();
      updatePayloadPreview();
    };

    const renderDynamicFields = () => {
      if (!selectedCapability) {
        selectedActionTitle.textContent = 'Pilih action';
        selectedActionDescription.textContent = 'Belum ada action tersedia.';
        dynamicFields.innerHTML = '';
        return;
      }

      selectedActionTitle.textContent = selectedCapability.name;
      selectedActionDescription.textContent = selectedCapability.description + ' Sumber: ' + selectedCapability.source;

      const params = selectedCapability.params || {};
      const entries = Object.entries(params);

      if (!entries.length) {
        dynamicFields.innerHTML = '<p class="muted">Action ini tidak membutuhkan parameter.</p>';
        return;
      }

      dynamicFields.innerHTML = entries.map(([name, schema]) => {
        const kind = fieldKind(name, schema);
        const optional = isOptionalSchema(schema);
        const full = kind === 'json' || name === 'text' || name === 'url' || name === 'description' || name === 'caption' || name === 'status' || name === 'message' || name === 'tokenBase64';
        const fieldId = 'field_' + name;
        const label = name + (optional ? ' (optional)' : '');
        const help = String(schema || '');
        const defaultValue = defaultValueFor(name, schema);

        if (kind === 'boolean') {
          return '<div class="param-field">' +
            '<label>' + label + '</label>' +
            '<div class="checkbox-row"><input id="' + fieldId + '" data-param="' + name + '" data-kind="boolean" type="checkbox">' +
            '<span>' + help + '</span></div>' +
            '</div>';
        }

        if (kind === 'select') {
          const options = enumOptions(schema).map((option) => '<option value="' + option + '">' + option + '</option>').join('');
          return '<div class="param-field">' +
            '<label for="' + fieldId + '">' + label + '</label>' +
            '<select id="' + fieldId + '" data-param="' + name + '" data-kind="select">' + options + '</select>' +
            '<div class="field-help">' + help + '</div>' +
            '</div>';
        }

        if (kind === 'json') {
          return '<div class="param-field full">' +
            '<label for="' + fieldId + '">' + label + '</label>' +
            '<textarea id="' + fieldId + '" data-param="' + name + '" data-kind="json" spellcheck="false">' + defaultValue + '</textarea>' +
            '<div class="field-help">' + help + '. Isi JSON valid, atau kosongkan jika optional.</div>' +
            '</div>';
        }

        return '<div class="param-field' + (full ? ' full' : '') + '">' +
          '<label for="' + fieldId + '">' + label + '</label>' +
          '<input id="' + fieldId + '" data-param="' + name + '" data-kind="' + kind + '" type="' + (kind === 'number' ? 'number' : kind === 'url' ? 'url' : 'text') + '" value="' + defaultValue + '">' +
          '<div class="field-help">' + help + '</div>' +
          '</div>';
      }).join('');

      dynamicFields.querySelectorAll('[data-param]').forEach((field) => {
        field.addEventListener('input', updatePayloadPreview);
        field.addEventListener('change', updatePayloadPreview);
      });
    };

    const readToolboxParams = () => {
      const params = {};

      dynamicFields.querySelectorAll('[data-param]').forEach((field) => {
        const key = field.dataset.param;
        const kind = field.dataset.kind;
        const schema = selectedCapability.params[key];
        const optional = isOptionalSchema(schema);

        if (kind === 'boolean') {
          if (field.checked || !optional) {
            params[key] = field.checked;
          }
          return;
        }

        const value = field.value.trim();
        if (!value && optional) {
          return;
        }

        if (kind === 'number') {
          params[key] = value ? Number(value) : 0;
          return;
        }

        if (kind === 'json') {
          if (!value) {
            if (!optional) params[key] = schemaText(schema).includes('[]') ? [] : {};
            return;
          }

          if (schemaText(schema).includes('[]') && !value.startsWith('[')) {
            params[key] = value.split(',').map((item) => item.trim()).filter(Boolean);
            return;
          }

          params[key] = JSON.parse(value);
          return;
        }

        params[key] = value;
      });

      return params;
    };

    const updatePayloadPreview = () => {
      if (!selectedCapability) {
        payloadPreview.value = '';
        return;
      }

      try {
        payloadPreview.value = JSON.stringify({
          action: selectedCapability.name,
          params: readToolboxParams()
        }, null, 2);
      } catch (error) {
        payloadPreview.value = 'JSON parameter belum valid: ' + error.message;
      }
    };

    const loadCapabilities = async () => {
      const data = await request('/admin/api/baileys/capabilities');
      capabilities = data.capabilities || [];
      renderCategoryFilter();
      renderCapabilityList();
      selectCapability((selectedCapability && selectedCapability.name) || (capabilities[0] && capabilities[0].name));
      return data;
    };

    const renderSessionInfo = (data) => {
      const stats = data.stats || {};
      const backups = data.backups || [];
      const latest = backups[0];

      sessionOutput.textContent = JSON.stringify(data, null, 2);
      backupSelect.innerHTML = backups.length
        ? backups.map((backup) => '<option value="' + backup.name + '">' + backup.name + ' (' + backup.fileCount + ' files)</option>').join('')
        : '<option value="">Belum ada backup</option>';

      const summary = 'Session files: ' + (stats.fileCount || 0) +
        ', backup: ' + backups.length +
        ', latest: ' + (latest ? latest.name : 'none') +
        ', lock: ' + (stats.lock && stats.lock.active ? 'active pid ' + stats.lock.pid : 'clear');
      setMessage(sessionMessage, summary, stats.fileCount > 0 ? 'success' : 'error');
    };

    const loadSessionInfo = async () => {
      const data = await request('/admin/api/session');
      renderSessionInfo(data);
      return data;
    };

    const loadStatus = async () => {
      try {
        const data = await request('/admin/api/status');
        const connected = Boolean(data.connected);
        const status = data.status || 'unknown';
        const reason = data.lastDisconnectReason || {};
        const reasonText = reason.name
          ? reason.name + (reason.statusCode ? ' (' + reason.statusCode + ')' : '')
          : reason.message || '';
        const hintText = reason.hint ? ' Hint: ' + reason.hint : '';

        updatePill(statusPill, status, connected ? 'ok' : status === 'qr' || status === 'cooldown' || status === 'locked' ? 'warn' : 'danger');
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
        } else if (status === 'locked') {
          qrWrap.innerHTML = '<p>Session sedang dipakai proses Node.js lain. Stop proses lama dari hPanel, lalu restart app.</p>';
          statusMessage.textContent = 'Status terakhir: locked.' + hintText;
        } else if (status === 'cooldown') {
          qrWrap.innerHTML = '<p>Koneksi terlalu sering putus cepat. Bot masuk cooldown agar tidak reconnect terus.</p>';
          statusMessage.textContent = 'Status terakhir: cooldown. Reconnect berikutnya: ' + (data.nextReconnectAt || 'belum dijadwalkan') + '.' + hintText;
        } else if (status === 'connection_replaced') {
          qrWrap.innerHTML = '<p>Session digantikan koneksi lain. Pastikan hanya satu app memakai folder sessions ini.</p>';
          statusMessage.textContent = 'Status terakhir: connection_replaced.' + hintText;
        } else {
          qrWrap.innerHTML = '<p>QR belum tersedia. Tunggu reconnect atau restart app dari hPanel.</p>';
          statusMessage.textContent = 'Status terakhir: ' + status + (reasonText ? '. Disconnect: ' + reasonText + '.' : '') + hintText;
        }

        statusOutput.textContent = JSON.stringify({
          status: data.status,
          connected: data.connected,
          reconnectAttempts: data.reconnectAttempts,
          unstableDisconnects: data.unstableDisconnects,
          nextReconnectAt: data.nextReconnectAt,
          process: data.process,
          sessionLock: data.sessionLock,
          lastDisconnectReason: data.lastDisconnectReason,
          connectionHistory: data.connectionHistory
        }, null, 2);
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

    refreshSessionButton.addEventListener('click', async () => {
      try {
        await loadSessionInfo();
      } catch (error) {
        setMessage(sessionMessage, error.message, 'error');
      }
    });

    backupSessionButton.addEventListener('click', async () => {
      try {
        const data = await request('/admin/api/session/backup', {
          method: 'POST',
          body: JSON.stringify({})
        });
        setMessage(sessionMessage, 'Backup dibuat: ' + data.backup.name, 'success');
        await loadSessionInfo();
      } catch (error) {
        setMessage(sessionMessage, error.message, 'error');
      }
    });

    restoreSessionButton.addEventListener('click', async () => {
      const name = backupSelect.value;
      if (!name) {
        setMessage(sessionMessage, 'Pilih backup dulu.', 'error');
        return;
      }

      if (!confirm('Restore backup ' + name + '? Setelah restore, restart app dari hPanel.')) {
        return;
      }

      try {
        const data = await request('/admin/api/session/restore', {
          method: 'POST',
          body: JSON.stringify({ name })
        });
        setMessage(sessionMessage, data.message || 'Backup direstore. Restart app dari hPanel.', 'success');
        await loadSessionInfo();
      } catch (error) {
        setMessage(sessionMessage, error.message, 'error');
      }
    });

    loadCapabilitiesButton.addEventListener('click', async () => {
      clearMessage(toolboxMessage);

      try {
        const data = await loadCapabilities();
        capabilitiesOutput.textContent = JSON.stringify(data, null, 2);
        setMessage(toolboxMessage, data.count + ' Baileys capabilities dimuat.', 'success');
      } catch (error) {
        setMessage(toolboxMessage, error.message, 'error');
      }
    });

    categoryFilter.addEventListener('change', () => {
      renderCapabilityList();
      const first = filteredCapabilities()[0];
      if (first) selectCapability(first.name);
    });

    actionSearch.addEventListener('input', () => {
      renderCapabilityList();
    });

    toolboxForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      clearMessage(toolboxMessage);

      try {
        const payload = JSON.parse(payloadPreview.value);
        const data = await request('/admin/api/baileys/action', {
          method: 'POST',
          body: JSON.stringify(payload)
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
