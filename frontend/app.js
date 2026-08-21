/* ============================================================
   GANESH BHOJANALAY — BILLING SYSTEM
   Frontend Application Logic  |  version 1.0
   ============================================================ */

'use strict';

const API = '/api';   // Same-origin since backend serves frontend

// ===== GLOBAL STATE =====
let dishes = [];   // All active dishes from DB
let tables = [];   // All active tables from DB
let bulkTables = []; // Bulk order tables (Bulk 1, Bulk 2, etc.)
let activeOrders = {};   // { tableId: orderObject }
let currentTableId = null;
let currentTableName = null;
let isCurrentTableBulk = false;
let currentOrderItems = [];   // Live editing items for open modal
let currentCatFilter = 'All';
let reportData = [];   // Loaded report records

// ===== SESSION: Dealer & User Info =====
function getSession(key, fallback = '') {
  return sessionStorage.getItem(key) || fallback;
}

// ===== AUTH GUARD =====
if (sessionStorage.getItem('isLoggedIn') !== 'true') {
  window.location.href = 'login.html';
}

// ============================================================
//   INIT
// ============================================================
document.addEventListener('DOMContentLoaded', () => {
  startClock();
  initTabs();
  initOrderModal();
  initBillModal();
  initDishForm();
  initReports();
  initSettings();
  initDocModal();
  initKotTab();
  populateDealerInfo();   // Populate dynamic user/dealer info from session

  // Initial parallel data load
  Promise.all([
    loadTables(),
    loadBulkTables(),
    loadActiveOrders(),
    loadDishes()
  ]).catch(err => console.error('Initial data load error:', err));
});

// ============================================================
//   DOCUMENTATION / USER GUIDE MODAL
// ============================================================
function initDocModal() {
  const btnHeader = document.getElementById('btnOpenDocHeader');
  if (btnHeader) {
    btnHeader.addEventListener('click', openDocModal);
  }
}

function openDocModal() {
  const modal = document.getElementById('docModal');
  if (modal) modal.style.display = 'flex';
}

function closeDocModal() {
  const modal = document.getElementById('docModal');
  if (modal) modal.style.display = 'none';
}

// ============================================================
//   CLOCK
// ============================================================
function startClock() {
  const el = document.getElementById('liveClock');
  if (!el) return;
  const update = () => {
    const now = new Date();
    el.textContent = now.toLocaleString('en-IN', {
      weekday: 'short', day: '2-digit', month: 'short',
      hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true
    });
  };
  update();
  setInterval(update, 1000);
}

// ============================================================
//   DYNAMIC DEALER INFO
// ============================================================
function populateDealerInfo() {
  // Header: username
  const displayName = document.getElementById('displayUserName');
  if (displayName) displayName.textContent = getSession('fullname', getSession('username', 'User'));

  // Settings tab: restaurant details
  const nameEl = document.getElementById('infoRestaurantName');
  const addrEl = document.getElementById('infoRestaurantAddress');
  const phoneEl = document.getElementById('infoRestaurantPhone');
  const fssaiEl = document.getElementById('infoFssai');

  if (nameEl) nameEl.textContent = getSession('dealername', 'N/A');
  if (addrEl) addrEl.textContent = getSession('address', 'N/A');
  if (phoneEl) phoneEl.textContent = getSession('dealerphone', getSession('phonenumber', 'N/A'));
  if (fssaiEl) fssaiEl.textContent = getSession('fssainumber', 'N/A');
}

// ============================================================
//   TABS
// ============================================================
function initTabs() {
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });
}

function switchTab(tab) {
  document.querySelectorAll('.tab-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.tab === tab);
    b.setAttribute('aria-selected', b.dataset.tab === tab ? 'true' : 'false');
  });
  document.querySelectorAll('.tab-content').forEach(s => {
    s.classList.toggle('active', s.id === `section-${tab}`);
  });
  if (tab === 'billing') { Promise.all([loadTables(), loadActiveOrders()]); }
  if (tab === 'kot') { Promise.all([loadBulkTables(), loadActiveOrders()]); }
  if (tab === 'dishes') { loadDishes(); }
  if (tab === 'settings') { loadTablesList(); }
}

// ============================================================
//   API HELPER
// ============================================================
async function callAPI(method, endpoint, body = null) {
  const opts = { method, headers: { 'Content-Type': 'application/json' } };
  if (body) opts.body = JSON.stringify(body);
  const res = await fetch(`${API}${endpoint}`, opts);
  const json = await res.json();
  if (!res.ok) throw new Error(json ? (json.error || `HTTP ${res.status}`) : `HTTP ${res.status}`);
  return json;
}

// ============================================================
//   TOAST
// ============================================================
let _toastTimer;
function showToast(msg, type = 'info') {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.className = `toast show ${type}`;
  clearTimeout(_toastTimer);
  _toastTimer = setTimeout(() => { el.className = 'toast'; }, 3200);
}

// ============================================================
//   BILLING TAB
// ============================================================

async function loadTables() {
  try {
    const dealerid = getSession('dealerid', '1');
    const res = await callAPI('GET', `/settings?dealerid=${encodeURIComponent(dealerid)}`);
    tables = Array.isArray(res) ? res : [];
    renderTableCards();
  } catch (e) {
    showToast('Could not load tables: ' + (e?.message || e), 'error');
  }
}

// ============================================================
//   KOT / BULK ORDERS TAB
// ============================================================

function getStoredBulkTables() {
  try {
    const saved = localStorage.getItem('ganesh_bulk_tables');
    if (saved) return JSON.parse(saved);
  } catch (e) {}
  // Default bulk order tables
  return [
    { tableId: 'BULK-1', name: 'Bulk Order 1', isBulk: true },
    { tableId: 'BULK-2', name: 'Bulk Order 2', isBulk: true },
    { tableId: 'BULK-3', name: 'Bulk Order 3', isBulk: true },
    { tableId: 'BULK-4', name: 'Bulk Order 4', isBulk: true }
  ];
}

function saveStoredBulkTables(list) {
  try {
    localStorage.setItem('ganesh_bulk_tables', JSON.stringify(list));
  } catch (e) {}
}

async function loadBulkTables() {
  bulkTables = getStoredBulkTables();
  renderKotCards();
}

function initKotTab() {
  const btnNew = document.getElementById('btnNewBulkOrder');
  const btnRefresh = document.getElementById('btnRefreshKot');

  if (btnNew) {
    btnNew.addEventListener('click', () => {
      const num = bulkTables.length + 1;
      const customName = prompt(`Enter Bulk Order / Party Name:`, `Bulk Order ${num}`);
      if (!customName || !customName.trim()) return;
      const newId = `BULK-${Date.now().toString().slice(-6)}`;
      bulkTables.push({ tableId: newId, name: customName.trim(), isBulk: true });
      saveStoredBulkTables(bulkTables);
      renderKotCards();
      showToast(`Added "${customName.trim()}"`, 'success');
    });
  }

  if (btnRefresh) {
    btnRefresh.addEventListener('click', () => {
      const loader = document.getElementById('kotLoading');
      if (loader) loader.style.display = 'block';
      Promise.all([loadBulkTables(), loadActiveOrders()]).then(() => {
        showToast('Bulk orders refreshed!', 'info');
      });
    });
  }
}

function renderKotCards() {
  const grid = document.getElementById('kotTablesGrid');
  const loader = document.getElementById('kotLoading');
  if (loader) loader.style.display = 'none';
  if (!grid) return;

  if (bulkTables.length === 0) {
    grid.innerHTML = `
      <div class="loading-state" style="grid-column:1/-1">
        <div style="font-size:3rem;margin-bottom:14px;">🍳</div>
        <p>No bulk orders setup — click <strong>+ Add Bulk Order Table</strong> above.</p>
      </div>`;
    return;
  }

  grid.innerHTML = bulkTables.map(t => {
    if (!t || !t.tableId) return '';
    const order = activeOrders ? activeOrders[t.tableId] : null;
    const items = (order && Array.isArray(order.items)) ? order.items : [];
    const occupied = items.length > 0;
    const amount = occupied ? items.reduce((s, i) => s + (Number(i.price) || 0) * (Number(i.qty) || 0), 0) : 0;
    const itemCount = occupied ? items.reduce((s, i) => s + (Number(i.qty) || 0), 0) : 0;
    
    // Check if there are newly added items not yet printed to kitchen
    const unprintedCount = items.reduce((s, i) => s + Math.max(0, (Number(i.qty) || 0) - (Number(i.printedQty) || 0)), 0);

    return `
      <div class="table-card ${occupied ? 'occupied' : ''}"
           id="tableCard-${t.tableId}"
           role="listitem"
           tabindex="0"
           onclick="openOrderModal('${t.tableId}','${escapeAttr(t.name)}', true)"
           onkeydown="if(event.key==='Enter'||event.key===' ')openOrderModal('${t.tableId}','${escapeAttr(t.name)}', true)"
           aria-label="${t.name}, ${occupied ? 'active, ₹' + amount.toFixed(0) : 'available'}">
        <span class="table-card-emoji">${occupied ? '🍳' : '📦'}</span>
        <div class="table-card-name">${t.name}</div>
        <div class="table-card-status ${occupied ? 'occupied' : 'free'}">
          ${occupied ? (unprintedCount > 0 ? `⏳ ${unprintedCount} New Item${unprintedCount > 1 ? 's' : ''}` : '👨‍🍳 In Kitchen') : 'Ready for Order'}
        </div>
        ${occupied ? `<div class="table-card-amount">₹${amount.toFixed(2)}</div>
          <div class="table-card-items">${itemCount} item${itemCount > 1 ? 's' : ''}</div>` : ''}
      </div>`;
  }).join('');
}

async function loadActiveOrders() {
  try {
    const orders = await callAPI('GET', '/billing');
    activeOrders = {};
    if (Array.isArray(orders)) {
      orders.forEach(o => {
        if (o && o.tableId) activeOrders[o.tableId] = o;
      });
    }
    renderTableCards();
    renderKotCards();
  } catch (e) {
    console.error('loadActiveOrders:', e);
  }
}

function renderTableCards() {
  const grid = document.getElementById('tablesGrid');
  const loader = document.getElementById('tablesLoading');
  if (loader) loader.style.display = 'none';
  if (!grid) return;

  if (tables.length === 0) {
    grid.innerHTML = `
      <div class="loading-state" style="grid-column:1/-1">
        <div style="font-size:3rem;margin-bottom:14px;">🪑</div>
        <p>No tables yet — go to <strong>Settings</strong> to add tables.</p>
      </div>`;
    return;
  }

  grid.innerHTML = tables.map(t => {
    if (!t || !t.tableId) return '';
    const order = activeOrders ? activeOrders[t.tableId] : null;
    const items = (order && Array.isArray(order.items)) ? order.items : [];
    const occupied = items.length > 0;
    const amount = occupied ? items.reduce((s, i) => s + (Number(i.price) || 0) * (Number(i.qty) || 0), 0) : 0;
    const itemCount = occupied ? items.reduce((s, i) => s + (Number(i.qty) || 0), 0) : 0;

    return `
      <div class="table-card ${occupied ? 'occupied' : ''}"
           id="tableCard-${t.tableId}"
           role="listitem"
           tabindex="0"
           onclick="openOrderModal('${t.tableId}','${escapeAttr(t.name)}', false)"
           onkeydown="if(event.key==='Enter'||event.key===' ')openOrderModal('${t.tableId}','${escapeAttr(t.name)}', false)"
           aria-label="${t.name}, ${occupied ? 'occupied, ₹' + amount.toFixed(0) : 'available'}">
        <span class="table-card-emoji">${occupied ? '🍽️' : '🪑'}</span>
        <div class="table-card-name">${t.name}</div>
        <div class="table-card-status ${occupied ? 'occupied' : 'free'}">
          ${occupied ? 'Occupied' : 'Available'}
        </div>
        ${occupied ? `<div class="table-card-amount">₹${amount.toFixed(2)}</div>
          <div class="table-card-items">${itemCount} item${itemCount > 1 ? 's' : ''}</div>` : ''}
      </div>`;
  }).join('');
}

// Refresh button
const btnRefresh = document.getElementById('btnRefreshTables');
if (btnRefresh) {
  btnRefresh.addEventListener('click', () => {
    const loader = document.getElementById('tablesLoading');
    if (loader) loader.style.display = 'block';
    loadTables().then(() => loadActiveOrders());
    showToast('Refreshed!', 'info');
  });
}

// ============================================================
//   ORDER MODAL
// ============================================================
function initOrderModal() {
  const closeBtn = document.getElementById('modalClose');
  const modal = document.getElementById('orderModal');
  if (closeBtn) closeBtn.addEventListener('click', closeOrderModal);
  if (modal) {
    modal.addEventListener('click', e => {
      if (e.target === e.currentTarget) closeOrderModal();
    });
  }

  const searchEl = document.getElementById('dishSearch');
  const clearBtn = document.getElementById('searchClear');

  if (searchEl) {
    searchEl.addEventListener('input', () => {
      if (clearBtn) clearBtn.style.display = searchEl.value ? 'block' : 'none';
      renderMenuDishes();
    });
  }
  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      if (searchEl) searchEl.value = '';
      clearBtn.style.display = 'none';
      renderMenuDishes();
    });
  }

  const btnClear = document.getElementById('btnClearOrder');
  const btnGen = document.getElementById('btnGenerateBill');
  const btnPrintNewKot = document.getElementById('btnPrintNewKot');
  const btnReprintFullKot = document.getElementById('btnReprintFullKot');

  if (btnClear) btnClear.addEventListener('click', clearOrder);
  if (btnGen) btnGen.addEventListener('click', generateBill);
  if (btnPrintNewKot) btnPrintNewKot.addEventListener('click', () => handleKotPrint(false));
  if (btnReprintFullKot) btnReprintFullKot.addEventListener('click', () => handleKotPrint(true));
}

async function openOrderModal(tableId, tableName, isBulk = false) {
  if (!tableId) return;

  const username = sessionStorage.getItem('username') || 'Nitin';
  try {
    const status = await callAPI('GET', `/billing/subscription/check?username=${encodeURIComponent(username)}`);
    if (status && status.allowed === false) {
      showToast('DB limit hit. Please increase storage to continue billing.', 'error');
      return;
    }
  } catch (e) {
    if (e?.message && e.message.includes('DB limit hit')) {
      showToast('DB limit hit. Please increase storage to continue billing.', 'error');
      return;
    }
  }

  currentTableId = tableId;
  currentTableName = tableName || `Table ${tableId}`;
  isCurrentTableBulk = isBulk;

  const existing = activeOrders ? activeOrders[tableId] : null;
  currentOrderItems = (existing && Array.isArray(existing.items))
    ? JSON.parse(JSON.stringify(existing.items))
    : [];

  const titleEl = document.getElementById('modalTableName');
  const searchEl = document.getElementById('dishSearch');
  const clearBtn = document.getElementById('searchClear');
  const kotActionBtns = document.getElementById('kotActionBtns');
  const modal = document.getElementById('orderModal');

  if (titleEl) titleEl.textContent = currentTableName;
  if (searchEl) searchEl.value = '';
  if (clearBtn) clearBtn.style.display = 'none';
  if (kotActionBtns) kotActionBtns.style.display = isBulk ? 'flex' : 'none';
  currentCatFilter = 'All';

  buildCategoryTabs();
  renderMenuDishes();
  renderOrderSummary();

  if (modal) modal.classList.add('active');
  if (searchEl) searchEl.focus();
}

function closeOrderModal() {
  clearTimeout(_saveTimer);
  const modal = document.getElementById('orderModal');
  if (modal) modal.classList.remove('active');
  currentTableId = null;
  currentTableName = null;
  isCurrentTableBulk = false;
  currentOrderItems = [];
  loadActiveOrders();
}

// ---- KOT (Chef Slip) Printing ----
async function handleKotPrint(isReprintAll = false) {
  if (!currentTableId || !Array.isArray(currentOrderItems) || currentOrderItems.length === 0) {
    showToast('Add at least one dish first', 'error');
    return;
  }

  let itemsToPrint = [];
  if (isReprintAll) {
    // Print all items in current order
    itemsToPrint = currentOrderItems.map(i => ({
      name: i.name,
      qty: Number(i.qty) || 1
    }));
  } else {
    // Print ONLY newly added / incremental quantities
    itemsToPrint = currentOrderItems.map(i => {
      const currentQty = Number(i.qty) || 0;
      const printedQty = Number(i.printedQty) || 0;
      const newQty = currentQty - printedQty;
      return newQty > 0 ? { name: i.name, qty: newQty } : null;
    }).filter(Boolean);

    if (itemsToPrint.length === 0) {
      showToast('No new items to print for kitchen! (Use "Reprint All" to reprint full KOT)', 'info');
      return;
    }
  }

  // Update in-memory printed quantities so immediate subsequent calls know they are printed
  currentOrderItems.forEach(item => {
    item.printedQty = Number(item.qty) || 1;
  });

  // Save latest order with updated printedQty to server
  await saveOrderToServer();

  // Send KOT Print to thermal printer
  printKOTSlip({
    tableName: currentTableName || 'Bulk Order',
    items: itemsToPrint,
    isReprint: isReprintAll
  });

  // Sync with DB endpoint
  try {
    const updated = await callAPI('POST', `/billing/${currentTableId}/kot-printed`);
    if (updated) {
      if (activeOrders) activeOrders[currentTableId] = updated;
      if (Array.isArray(updated.items)) {
        currentOrderItems = JSON.parse(JSON.stringify(updated.items));
      }
      renderKotCards();
    }
    showToast(isReprintAll ? 'Full KOT reprinted for Chef!' : 'Kitchen Slip with new items sent to printer!', 'success');
  } catch (e) {
    console.error('Mark KOT printed error:', e);
  }
}

function printKOTSlip(kot) {
  if (!kot || !Array.isArray(kot.items) || kot.items.length === 0) return;
  const now = new Date();
  const dateStr = now.toLocaleDateString('en-IN', { day: '2-digit', month: '2-digit', year: '2-digit' });
  const timeStr = now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false });
  const dealerName = getSession('dealername', 'Restaurant');

  const itemRows = kot.items.map((item, i) => `
    <tr>
      <td style="text-align:right;width:24px;font-size:13px;font-weight:800;padding:4px 0;">${i + 1}</td>
      <td style="padding:4px 8px;font-size:14px;font-weight:800;word-break:break-word;">${item.name || ''}</td>
      <td style="text-align:center;width:40px;font-size:15px;font-weight:900;padding:4px 0;background:#000;color:#fff;border-radius:4px;">${item.qty || 1}</td>
    </tr>`).join('');

  const totalQty = kot.items.reduce((s, i) => s + (Number(i.qty) || 0), 0);

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/>
<title>KOT — ${kot.tableName}</title>
<style>
  @page {
    size: 80mm auto;
    margin: 0mm !important;
  }
  @media print {
    @page {
      size: 80mm auto;
      margin: 0mm !important;
    }
    html, body {
      margin: 0 !important;
      padding: 0 !important;
      width: 100% !important;
      max-width: 80mm !important;
      height: max-content !important;
      overflow: hidden !important;
      background: #ffffff !important;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    .kot-wrapper {
      width: 100% !important;
      max-width: 76mm !important;
      margin: 0 auto !important;
      padding: 2.5mm 2mm 0mm 2mm !important;
      height: auto !important;
      page-break-after: avoid !important;
      break-after: avoid !important;
    }
  }
  * { 
    margin: 0; 
    padding: 0; 
    box-sizing: border-box; 
    -webkit-print-color-adjust: exact; 
    print-color-adjust: exact; 
  }
  html, body {
    margin: 0 !important;
    padding: 0 !important;
    width: 100% !important;
    height: auto !important;
    background: #ffffff;
    color: #000000;
  }
  body {
    font-family: 'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, Arial, sans-serif;
    font-size: 13px;
    font-weight: 700;
    line-height: 1.3;
    -webkit-font-smoothing: antialiased;
    text-rendering: geometricPrecision;
  }
  .kot-wrapper {
    width: 100%;
    max-width: 76mm;
    margin: 0 auto;
    padding: 2.5mm 2mm 1mm 2mm;
    box-sizing: border-box;
  }
  .c { text-align: center; }
  .b { font-weight: 900; }
  .dsh { border-top: 2px dashed #000000; margin: 6px 0; }
  .sld { border-top: 2px solid #000000;  margin: 6px 0; }
  .kot-tag {
    display: inline-block;
    border: 2px solid #000;
    padding: 2px 10px;
    font-size: 15px;
    font-weight: 900;
    letter-spacing: 1px;
    margin-bottom: 4px;
    text-transform: uppercase;
  }
  table { width: 100%; border-collapse: collapse; }
  th { 
    font-size: 13px; 
    font-weight: 900; 
    padding: 4px 0;
    border-bottom: 2px solid #000000; 
    color: #000000; 
  }
  td { 
    vertical-align: middle; 
    color: #000000; 
  }
</style>
</head>
<body>
<div class="kot-wrapper">
  <div style="display:flex;justify-content:space-between;align-items:center;font-size:14px;font-weight:900;">
    <span>ORDER / TABLE:</span>
    <span style="font-size:16px;text-decoration:underline;">${kot.tableName}</span>
  </div>
  <div style="display:flex;justify-content:space-between;font-size:11.5px;font-weight:700;margin-top:2px;">
    <span>Date: ${dateStr}</span>
    <span>Time: ${timeStr} ${kot.isReprint ? '(Reprint)' : ''}</span>
  </div>
  <div class="sld"></div>
  <table>
    <thead>
      <tr>
        <th style="width:24px;text-align:right;">#</th>
        <th style="text-align:left;padding-left:8px;">DISH NAME</th>
        <th style="width:40px;text-align:center;">QTY</th>
      </tr>
    </thead>
    <tbody>${itemRows}</tbody>
  </table>
  <div class="dsh"></div>
  <div style="display:flex;justify-content:space-between;font-size:13px;font-weight:900;">
    <span>TOTAL ITEMS QTY:</span>
    <span style="font-size:16px;">${totalQty}</span>
  </div>
  <div class="sld"></div>
  <div class="c b" style="font-size:11px;margin-top:4px;">*** CHEF COPY — NO PRICES ***</div>
</div>
</body>
</html>`;

  const win = window.open('', '_blank', 'width=420,height=520,scrollbars=no');
  if (!win) {
    showToast('Pop-up blocked! Allow pop-ups for KOT printing.', 'error');
    return;
  }
  win.document.write(html);
  win.document.close();
  win.focus();
  setTimeout(() => { win.print(); win.close(); }, 500);
}

// ---- Category Tabs ----
function buildCategoryTabs() {
  const safeDishes = Array.isArray(dishes) ? dishes.filter(Boolean) : [];
  const cats = ['All', ...new Set(safeDishes.map(d => d.category || 'General').sort())];
  const container = document.getElementById('categoryTabs');
  if (!container) return;
  container.innerHTML = cats.map(cat =>
    `<button class="cat-tab ${cat === currentCatFilter ? 'active' : ''}"
             role="tab"
             data-cat="${escapeAttr(cat)}"
             onclick="setCategory('${escapeAttr(cat)}')">${cat}</button>`
  ).join('');
}

function setCategory(cat) {
  currentCatFilter = cat;
  document.querySelectorAll('.cat-tab').forEach(t => {
    t.classList.toggle('active', t.dataset.cat === cat);
  });
  renderMenuDishes();
}

function addItemByDishId(dishId) {
  const safeDishes = Array.isArray(dishes) ? dishes.filter(Boolean) : [];
  const d = safeDishes.find(x => String(x._id) === String(dishId));
  if (d) {
    addItemToOrder(d._id, d.name, d.price);
  }
}

// ---- Dish Grid in Modal ----
function renderMenuDishes() {
  const searchInput = document.getElementById('dishSearch');
  const search = searchInput ? searchInput.value.toLowerCase().trim() : '';
  const safeDishes = Array.isArray(dishes) ? dishes.filter(Boolean) : [];
  let filtered = safeDishes.filter(d => {
    const matchCat = currentCatFilter === 'All' || (d.category || 'General') === currentCatFilter;
    const matchSearch = !search || (d.name && d.name.toLowerCase().includes(search)) ||
      (d.category || '').toLowerCase().includes(search);
    return matchCat && matchSearch;
  });

  const grid = document.getElementById('modalDishGrid');
  if (!grid) return;
  if (filtered.length === 0) {
    grid.innerHTML = `<div class="menu-no-results">🔍 No dishes found</div>`;
    return;
  }

  grid.innerHTML = filtered.map(d => `
    <div class="menu-dish-card"
         role="listitem"
         tabindex="0"
         onclick="addItemByDishId('${d._id}')"
         onkeydown="if(event.key==='Enter'||event.key===' ')addItemByDishId('${d._id}')"
         title="Add ${escapeAttr(d.name)} — ₹${d.price}">
      <div class="menu-dish-name">${d.name}</div>
      <div class="menu-dish-price">₹${d.price}</div>
    </div>`
  ).join('');
}

// ---- Add / Update / Remove Items ----
function addItemToOrder(dishId, name, price) {
  if (!Array.isArray(currentOrderItems)) currentOrderItems = [];
  const idx = currentOrderItems.findIndex(i => i && i.dishId === dishId);
  if (idx !== -1) {
    currentOrderItems[idx].qty = (Number(currentOrderItems[idx].qty) || 0) + 1;
  } else {
    currentOrderItems.push({ dishId, name: name || 'Item', price: Number(price) || 0, qty: 1, printedQty: 0 });
  }
  renderOrderSummary();
  debounceAutoSave();
}

function changeItemQty(dishId, delta) {
  if (!Array.isArray(currentOrderItems)) return;
  const idx = currentOrderItems.findIndex(i => i && i.dishId === dishId);
  if (idx === -1) return;
  currentOrderItems[idx].qty = (Number(currentOrderItems[idx].qty) || 0) + delta;
  if (currentOrderItems[idx].qty <= 0) currentOrderItems.splice(idx, 1);
  renderOrderSummary();
  debounceAutoSave();
}

// ---- Order Summary Panel ----
function renderOrderSummary() {
  const container = document.getElementById('orderItems');
  const badge = document.getElementById('orderCountBadge');
  const safeItems = Array.isArray(currentOrderItems) ? currentOrderItems.filter(Boolean) : [];
  const totalItems = safeItems.reduce((s, i) => s + (Number(i.qty) || 0), 0);

  if (badge) {
    badge.textContent = totalItems;
    badge.style.display = totalItems > 0 ? 'inline-block' : 'none';
  }

  if (!container) return;

  if (safeItems.length === 0) {
    container.innerHTML = `
      <div class="empty-order-state">
        <span>🛒</span>
        <p>No items added yet</p>
        <p class="empty-hint">Click dishes on the left to add</p>
      </div>`;
    updateOrderTotals(0, 0, 0, 0);
    return;
  }

  container.innerHTML = safeItems.map(item => `
    <div class="order-item-row" role="listitem">
      <div class="order-item-name">${item.name || ''}</div>
      <div class="qty-controls">
        <button class="qty-btn" onclick="changeItemQty('${item.dishId}',-1)" aria-label="Remove one ${item.name}">−</button>
        <span class="qty-display" aria-label="Quantity">${item.qty || 1}</span>
        <button class="qty-btn" onclick="changeItemQty('${item.dishId}',+1)" aria-label="Add one ${item.name}">+</button>
      </div>
      <div class="order-item-amount">₹${((Number(item.price) || 0) * (Number(item.qty) || 0)).toFixed(2)}</div>
    </div>`
  ).join('');

  const totalQty = safeItems.reduce((s, i) => s + (Number(i.qty) || 0), 0);
  const subtotal = safeItems.reduce((s, i) => s + (Number(i.price) || 0) * (Number(i.qty) || 0), 0);
  const rounded = Math.round(subtotal);
  const roundOff = parseFloat((rounded - subtotal).toFixed(2));
  updateOrderTotals(totalQty, subtotal, roundOff, rounded);
}

function updateOrderTotals(qty, sub, ro, grand) {
  const qtyEl = document.getElementById('orderTotalQty');
  const subEl = document.getElementById('orderSubTotal');
  const grandEl = document.getElementById('orderGrandTotal');
  const roRow = document.getElementById('roundOffRow');
  const roEl = document.getElementById('orderRoundOff');

  if (qtyEl) qtyEl.textContent = qty;
  if (subEl) subEl.textContent = `₹${(Number(sub) || 0).toFixed(2)}`;
  if (grandEl) grandEl.textContent = `₹${grand}`;

  if (roRow) {
    if (ro !== 0) {
      roRow.style.display = 'flex';
      if (roEl) roEl.textContent = `${ro > 0 ? '+' : ''}${ro.toFixed(2)}`;
    } else {
      roRow.style.display = 'none';
    }
  }
}

// ---- Auto-save with debounce ----
let _saveTimer;
function debounceAutoSave() {
  clearTimeout(_saveTimer);
  _saveTimer = setTimeout(saveOrderToServer, 600);
}

async function saveOrderToServer() {
  if (!currentTableId || !currentTableName) return;
  const targetTableId = currentTableId;
  const targetTableName = currentTableName;
  const itemsToSave = Array.isArray(currentOrderItems) ? [...currentOrderItems] : [];

  try {
    const updated = await callAPI('POST', `/billing/${targetTableId}`, {
      items: itemsToSave,
      tableName: targetTableName,
      isBulk: isCurrentTableBulk
    });
    if (updated && targetTableId && activeOrders) {
      activeOrders[targetTableId] = updated;
      renderTableCards();
      renderKotCards();
    }
  } catch (e) {
    console.error('Auto-save error:', e);
  }
}

// ---- Clear order ----
async function clearOrder() {
  if (!Array.isArray(currentOrderItems) || currentOrderItems.length === 0) return;
  if (!confirm(`Clear all items from "${currentTableName || 'this table'}"?`)) return;
  try {
    if (currentTableId) {
      await callAPI('DELETE', `/billing/${currentTableId}`);
      if (activeOrders) delete activeOrders[currentTableId];
    }
    currentOrderItems = [];
    renderOrderSummary();
    renderTableCards();
    renderKotCards();
    showToast('Order cleared', 'success');
  } catch (e) {
    showToast('Error: ' + (e?.message || e), 'error');
  }
}

// ---- Generate Bill ----
async function generateBill() {
  const targetTableId = currentTableId;
  const targetTableName = currentTableName || 'Dine In';
  const targetItems = Array.isArray(currentOrderItems) ? [...currentOrderItems] : [];

  if (!targetTableId || targetItems.length === 0) {
    showToast('Add at least one item first', 'error');
    return;
  }

  clearTimeout(_saveTimer);

  try {
    const username = sessionStorage.getItem('username') || 'Nitin';
    const userid = sessionStorage.getItem('userid') || '1';
    const dealerid = sessionStorage.getItem('dealerid') || '1';

    const bill = await callAPI('POST', `/billing/${targetTableId}/checkout`, {
      items: targetItems,
      tableName: targetTableName,
      username: username,
      userid: userid,
      dealerid: dealerid
    });

    if (!bill) {
      throw new Error('Server returned empty bill response');
    }

    if (activeOrders) {
      delete activeOrders[targetTableId];
    }

    closeOrderModal();
    renderTableCards();
    renderKotCards();
    openBillPreview(bill);
  } catch (e) {
    console.error('generateBill error:', e);
    showToast('Checkout failed: ' + (e ? (e.message || String(e)) : 'Unknown error'), 'error');
  }
}

// ============================================================
//   BILL PREVIEW MODAL
// ============================================================
function initBillModal() {
  const closeBtn       = document.getElementById('billModalClose');
  const btnClose       = document.getElementById('btnBillClose');
  const btnPrint       = document.getElementById('btnPrintBill');
  const btnHeaderPrint = document.getElementById('btnHeaderPrintBill');
  const modal          = document.getElementById('billModal');

  const handlePrint = () => {
    if (window._currentBill) printBill(window._currentBill);
  };

  if (closeBtn)       closeBtn.addEventListener('click', () => modal && modal.classList.remove('active'));
  if (btnClose)       btnClose.addEventListener('click', () => modal && modal.classList.remove('active'));
  if (btnPrint)       btnPrint.addEventListener('click', handlePrint);
  if (btnHeaderPrint) btnHeaderPrint.addEventListener('click', handlePrint);

  if (modal) {
    modal.addEventListener('click', e => {
      if (e.target === e.currentTarget) modal.classList.remove('active');
    });
  }
}

function openBillPreview(bill) {
  if (!bill) { showToast('Could not load bill preview', 'error'); return; }
  window._currentBill = bill;
  const container = document.getElementById('billPreview');
  if (container) container.innerHTML = buildBillHTML(bill);

  // Populate Right-Sidebar Quick Info
  const quickInfo = document.getElementById('billQuickInfo');
  if (quickInfo) {
    const itemsCount = Array.isArray(bill.items) ? bill.items.filter(Boolean).length : 0;
    const totalQty   = Number(bill.totalQty)   || 0;
    const grandTotal = Number(bill.grandTotal) || 0;
    const billNo     = bill.billNo || 1;
    const tableName  = bill.tableName || 'Dine In';

    quickInfo.innerHTML = `
      <div class="bill-info-row"><span>Bill No.</span><strong>#${billNo}</strong></div>
      <div class="bill-info-row"><span>Table</span><strong>${tableName}</strong></div>
      <div class="bill-info-row"><span>Items / Qty</span><strong>${itemsCount} items (${totalQty} pcs)</strong></div>
      <div class="bill-info-total"><span>Grand Total</span><span>&#8377;${grandTotal}.00</span></div>
    `;
  }

  const modal = document.getElementById('billModal');
  if (modal) modal.classList.add('active');
}

function buildBillHTML(bill) {
  if (!bill) return '';
  const date = bill.date ? new Date(bill.date) : new Date();
  const dateStr = date.toLocaleDateString('en-IN', { day: '2-digit', month: '2-digit', year: '2-digit' });
  const timeStr = date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false });
  const items = Array.isArray(bill.items) ? bill.items.filter(Boolean) : [];

  // Dynamic dealer info from session
  const dealerName = getSession('dealername', 'Restaurant');
  const address = getSession('address', '');
  const dealerPhone = getSession('dealerphone', '');
  const fssai = getSession('fssainumber', '');

  // Split address into two lines for narrow receipt
  const addrParts = address.split(',');
  const addrLine1 = addrParts.slice(0, 2).join(',').trim();
  const addrLine2 = addrParts.slice(2).join(',').trim();

  const itemRows = items.map((item, i) => `
    <div style="display:flex;gap:4px;margin-bottom:4px;font-size:11.5px;font-weight:600;color:#000;">
      <span style="min-width:18px;text-align:right;flex-shrink:0;">${i + 1}</span>
      <span style="flex:1;padding:0 4px;word-break:break-word;font-weight:700;">${item.name || ''}</span>
      <span style="min-width:26px;text-align:center;flex-shrink:0;">${item.qty || 1}</span>
      <span style="min-width:44px;text-align:right;flex-shrink:0;">${item.price || 0}</span>
      <span style="min-width:54px;text-align:right;flex-shrink:0;font-weight:700;">${((item.price || 0) * (item.qty || 1)).toFixed(2)}</span>
    </div>`).join('');

  const roundOff = Number(bill.roundOff) || 0;
  const roundOffLine = roundOff !== 0
    ? `<div style="display:flex;justify-content:flex-end;gap:16px;font-size:11.5px;font-weight:700;color:#000;">
        <span>Round Off</span>
        <span>${roundOff > 0 ? '+' : ''}${roundOff.toFixed(2)}</span>
      </div>`
    : '';

  const subtotal = Number(bill.subtotal) || 0;
  const grandTotal = Number(bill.grandTotal) || 0;
  const totalQty = Number(bill.totalQty) || 0;
  const tableName = bill.tableName || 'Dine In';
  const billNo = bill.billNo || 1;

  return `
    <div style="text-align:center;font-size:16px;font-weight:800;color:#000;letter-spacing:0.3px;margin-bottom:3px;text-transform:uppercase;">${dealerName}</div>
    ${addrLine1 ? `<div style="text-align:center;font-size:11px;font-weight:600;color:#000;">${addrLine1}</div>` : ''}
    ${addrLine2 ? `<div style="text-align:center;font-size:11px;font-weight:600;color:#000;">${addrLine2}</div>` : ''}
    ${dealerPhone ? `<div style="text-align:center;font-size:12px;font-weight:800;color:#000;margin-top:2px;">Mobile: ${dealerPhone}</div>` : ''}
    <div style="border-top:1.5px dashed #000;margin:8px 0;"></div>
    <div style="display:flex;justify-content:space-between;font-size:11.5px;font-weight:600;color:#000;">
      <span>Date: <strong>${dateStr} ${timeStr}</strong></span>
      <span>Dine In: <strong>${tableName}</strong></span>
    </div>
    <div style="font-size:11.5px;font-weight:700;color:#000;margin-top:2px;">Bill No.: <strong style="font-size:13px;">${billNo}</strong></div>
    <div style="border-top:1.5px dashed #000;margin:8px 0;"></div>
    <div style="display:flex;gap:4px;font-size:11.5px;font-weight:800;color:#000;margin-bottom:5px;">
      <span style="min-width:18px;text-align:right;">No</span>
      <span style="flex:1;padding:0 4px;">Item</span>
      <span style="min-width:26px;text-align:center;">Qty</span>
      <span style="min-width:44px;text-align:right;">Price</span>
      <span style="min-width:54px;text-align:right;">Amt</span>
    </div>
    <div style="border-top:1.5px solid #000;margin-bottom:6px;"></div>
    <div>${itemRows}</div>
    <div style="border-top:1.5px dashed #000;margin:8px 0;"></div>
    <div style="display:flex;justify-content:space-between;font-size:11.5px;font-weight:600;color:#000;">
      <span>Total Qty: <strong style="font-weight:800;">${totalQty}</strong></span>
      <div style="text-align:right;">
        <div style="display:flex;justify-content:flex-end;gap:16px;">
          <span>Sub Total</span><span><strong style="font-weight:800;">&#8377;${subtotal.toFixed(2)}</strong></span>
        </div>
        ${roundOffLine}
      </div>
    </div>
    <div style="border-top:1.5px solid #000;margin:7px 0;"></div>
    <div style="display:flex;justify-content:space-between;font-size:15px;font-weight:800;color:#000;">
      <span>Grand Total</span>
      <span>&#8377;${grandTotal}.00</span>
    </div>
    <div style="border-top:1.5px dashed #000;margin:8px 0;"></div>
    ${fssai ? `<div style="text-align:center;font-size:11px;font-weight:700;color:#000;">FSSAI Lic No.: ${fssai}</div>` : ''}
    <div style="text-align:center;font-size:12px;font-weight:800;color:#000;margin-top:4px;letter-spacing:0.3px;">Thanks &amp; Visit Us Again!!!</div>`;
}

// ---- Print ----
function printBill(bill) {
  if (!bill) return;
  const date = bill.date ? new Date(bill.date) : new Date();
  const dateStr = date.toLocaleDateString('en-IN', { day: '2-digit', month: '2-digit', year: '2-digit' });
  const timeStr = date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false });
  const items = Array.isArray(bill.items) ? bill.items.filter(Boolean) : [];

  // Dynamic dealer info from session
  const dealerName = getSession('dealername', 'Restaurant');
  const address = getSession('address', '');
  const dealerPhone = getSession('dealerphone', '');
  const fssai = getSession('fssainumber', '');

  // Split address into two lines for narrow receipt
  const addrParts = address.split(',');
  const addrLine1 = addrParts.slice(0, 2).join(',').trim();
  const addrLine2 = addrParts.slice(2).join(',').trim();

  const itemRows = items.map((item, i) => `
    <tr>
      <td style="text-align:right;width:20px;font-weight:700;padding-top:2px;padding-bottom:2px;">${i + 1}</td>
      <td style="padding:2px 4px;font-weight:700;word-break:break-word;">${item.name || ''}</td>
      <td style="text-align:center;width:28px;font-weight:700;padding-top:2px;padding-bottom:2px;">${item.qty || 1}</td>
      <td style="text-align:right;width:44px;font-weight:700;padding-top:2px;padding-bottom:2px;">${item.price || 0}</td>
      <td style="text-align:right;width:56px;font-weight:800;padding-top:2px;padding-bottom:2px;">${((item.price || 0) * (item.qty || 1)).toFixed(2)}</td>
    </tr>`).join('');

  const roundOff = Number(bill.roundOff) || 0;
  const roundOffRow = roundOff !== 0 ? `
    <tr>
      <td colspan="3"></td>
      <td style="text-align:right;font-size:11px;font-weight:700;">Round Off</td>
      <td style="text-align:right;font-size:11px;font-weight:700;">${roundOff > 0 ? '+' : ''}${roundOff.toFixed(2)}</td>
    </tr>` : '';

  const subtotal = Number(bill.subtotal) || 0;
  const grandTotal = Number(bill.grandTotal) || 0;
  const totalQty = Number(bill.totalQty) || 0;
  const tableName = bill.tableName || 'Dine In';
  const billNo = bill.billNo || 1;

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/>
<title>Bill #${billNo} — ${dealerName}</title>
<style>
  @page {
    size: 80mm auto;
    margin: 0mm !important;
  }
  @media print {
    @page {
      size: 80mm auto;
      margin: 0mm !important;
    }
    html, body {
      margin: 0 !important;
      padding: 0 !important;
      width: 100% !important;
      max-width: 80mm !important;
      height: max-content !important;
      min-height: 0 !important;
      overflow: hidden !important;
      background: #ffffff !important;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    .receipt-wrapper {
      width: 100% !important;
      max-width: 76mm !important;
      margin: 0 auto !important;
      padding: 2mm 2mm 0mm 2mm !important;
      height: auto !important;
      overflow: hidden !important;
      page-break-after: avoid !important;
      page-break-inside: avoid !important;
      break-after: avoid !important;
      break-inside: avoid !important;
    }
  }
  * { 
    margin: 0; 
    padding: 0; 
    box-sizing: border-box; 
    -webkit-print-color-adjust: exact; 
    print-color-adjust: exact; 
  }
  html, body {
    margin: 0 !important;
    padding: 0 !important;
    width: 100% !important;
    height: auto !important;
    min-height: 0 !important;
    background: #ffffff;
    color: #000000;
  }
  body {
    font-family: 'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, Arial, 'Helvetica Neue', sans-serif;
    font-size: 11.5px;
    font-weight: 600;
    line-height: 1.35;
    -webkit-font-smoothing: antialiased;
    text-rendering: geometricPrecision;
  }
  .receipt-wrapper {
    width: 100%;
    max-width: 76mm;
    margin: 0 auto;
    padding: 2.5mm 2mm 1mm 2mm;
    box-sizing: border-box;
  }
  .c  { text-align: center; }
  .b  { font-weight: 800; }
  .dsh { border-top: 1.5px dashed #000000; margin: 5px 0; }
  .sld { border-top: 1.5px solid #000000;  margin: 5px 0; }
  .row { display: flex; justify-content: space-between; align-items: center; }
  table { width: 100%; border-collapse: collapse; }
  th { 
    font-size: 11px; 
    font-weight: 800; 
    padding: 2.5px 0;
    border-bottom: 1.5px solid #000000; 
    color: #000000; 
  }
  td { 
    font-size: 11.5px; 
    font-weight: 600; 
    padding: 2px 0; 
    vertical-align: top; 
    color: #000000; 
  }
  .th-no  { width: 20px; text-align: right; }
  .th-name{ text-align: left; padding: 0 4px; }
  .th-qty { width: 28px; text-align: center; }
  .th-price{ width: 44px; text-align: right; }
  .th-amt { width: 56px; text-align: right; }
  .grand-row { font-size: 15px; font-weight: 800; }
</style>
</head>
<body>
<div class="receipt-wrapper">
  <div class="c b" style="font-size:16px;letter-spacing:.3px;line-height:1.2;text-transform:uppercase;">${dealerName}</div>
  ${addrLine1 ? `<div class="c" style="font-size:11px;font-weight:600;margin-top:2px;">${addrLine1}</div>` : ''}
  ${addrLine2 ? `<div class="c" style="font-size:11px;font-weight:600;">${addrLine2}</div>` : ''}
  ${dealerPhone ? `<div class="c b" style="font-size:12px;margin-top:2px;">Mobile: ${dealerPhone}</div>` : ''}
  <div class="dsh"></div>
  <div class="row" style="font-size:11.5px;font-weight:600;">
    <span>Date: <strong>${dateStr} ${timeStr}</strong></span>
    <span>Dine In: <strong>${tableName}</strong></span>
  </div>
  <div style="font-size:11.5px;font-weight:700;margin-top:2px;">Bill No.: <strong style="font-size:13px;">${billNo}</strong></div>
  <div class="dsh"></div>
  <table>
    <thead>
      <tr>
        <th class="th-no">No</th>
        <th class="th-name">Item</th>
        <th class="th-qty">Qty</th>
        <th class="th-price">Price</th>
        <th class="th-amt">Amt</th>
      </tr>
    </thead>
    <tbody>${itemRows}</tbody>
  </table>
  <div class="dsh"></div>
  <table>
    <tr>
      <td style="font-size:11.5px;font-weight:600;">Total Qty: <strong style="font-weight:800;">${totalQty}</strong></td>
      <td style="text-align:right;font-size:11.5px;font-weight:600;">Sub Total</td>
      <td style="text-align:right;font-size:11.5px;width:58px;"><strong style="font-weight:800;">&#8377;${subtotal.toFixed(2)}</strong></td>
    </tr>
    ${roundOffRow}
  </table>
  <div class="sld"></div>
  <div class="row grand-row">
    <span>Grand Total</span>
    <span>&#8377;${grandTotal}.00</span>
  </div>
  <div class="dsh"></div>
  ${fssai ? `<div class="c" style="font-size:11px;font-weight:700;">FSSAI Lic No.: ${fssai}</div>` : ''}
  <div class="c b" style="font-size:12px;margin-top:4px;letter-spacing:0.3px;">Thanks &amp; Visit Us Again!!!</div>
</div>
</body>
</html>`;

  const win = window.open('', '_blank', 'width=420,height=680,scrollbars=no');
  if (!win) {
    showToast('Pop-up blocked! Allow pop-ups for printing.', 'error');
    return;
  }
  win.document.write(html);
  win.document.close();
  win.focus();
  setTimeout(() => { win.print(); win.close(); }, 600);
}

// ============================================================
//   DISHES TAB
// ============================================================
async function loadDishes() {
  try {
    const dealerid = getSession('dealerid');
    const endpoint = dealerid ? `/dishes?dealerid=${encodeURIComponent(dealerid)}` : '/dishes';
    const res = await callAPI('GET', endpoint);
    dishes = Array.isArray(res) ? res : [];
    renderDishList();
    updateCategoryDatalist();
  } catch (e) {
    showToast('Could not load dishes: ' + (e?.message || e), 'error');
  }
}

function renderDishList() {
  const container = document.getElementById('dishesList');
  if (!container) return;

  const safeDishes = Array.isArray(dishes) ? dishes.filter(Boolean) : [];
  if (safeDishes.length === 0) {
    container.innerHTML = `
      <div class="glass-card" style="text-align:center;padding:50px;color:var(--text-40);">
        <div style="font-size:3rem;margin-bottom:14px;">🍽️</div>
        <p>No dishes added yet. Click <strong>+ Add New Dish</strong> to start.</p>
      </div>`;
    return;
  }

  // Group by category
  const grouped = {};
  safeDishes.forEach(d => {
    if (!d) return;
    const cat = d.category || 'General';
    if (!grouped[cat]) grouped[cat] = [];
    grouped[cat].push(d);
  });

  container.innerHTML = Object.entries(grouped)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([cat, items]) => `
      <div class="glass-card dish-category-group">
        <div class="category-group-header">
          <span class="category-group-title">${cat}</span>
          <span class="category-count">${items.length} item${items.length > 1 ? 's' : ''}</span>
        </div>
        <div class="dish-items-grid">
          ${items.map(d => `
            <div class="dish-item-card">
              <div>
                <div class="dish-item-name">${d.name || ''}</div>
                <div class="dish-item-price">₹${d.price || 0}</div>
              </div>
              <div class="dish-item-actions">
                <button class="btn-icon" 
                  onclick="editDish('${d._id}','${escapeAttr(d.name || '')}',${d.price || 0},'${escapeAttr(d.category || 'General')}','${escapeAttr(d.dealerid || '')}')"
                  title="Edit" aria-label="Edit ${d.name || ''}">✏️</button>
                <button class="btn-icon delete"
                  onclick="deleteDish('${d._id}','${escapeAttr(d.name || '')}')"
                  title="Delete" aria-label="Delete ${d.name || ''}">🗑️</button>
              </div>
            </div>`).join('')}
        </div>
      </div>`).join('');
}

function updateCategoryDatalist() {
  const safeDishes = Array.isArray(dishes) ? dishes.filter(Boolean) : [];
  const cats = [...new Set(safeDishes.map(d => d.category || 'General'))];
  const listEl = document.getElementById('categoryList');
  if (listEl) {
    listEl.innerHTML = cats.map(c => `<option value="${c}">`).join('');
  }
}

// ---- Dish Form ----
function initDishForm() {
  const btnAdd = document.getElementById('btnAddDish');
  const btnCancel = document.getElementById('btnCancelDish');
  const btnSave = document.getElementById('btnSaveDish');
  const dName = document.getElementById('dishName');
  const dPrice = document.getElementById('dishPrice');

  if (btnAdd) {
    btnAdd.addEventListener('click', () => {
      resetDishForm();
      const form = document.getElementById('dishForm');
      if (form) form.style.display = 'block';
      if (dName) dName.focus();
    });
  }
  if (btnCancel) {
    btnCancel.addEventListener('click', () => {
      const form = document.getElementById('dishForm');
      if (form) form.style.display = 'none';
    });
  }
  if (btnSave) btnSave.addEventListener('click', saveDish);
  if (dName) {
    dName.addEventListener('keydown', e => {
      if (e.key === 'Enter' && dPrice) dPrice.focus();
    });
  }
  if (dPrice) {
    dPrice.addEventListener('keydown', e => {
      if (e.key === 'Enter') saveDish();
    });
  }
}

function resetDishForm() {
  const idEl = document.getElementById('editDishId');
  const nameEl = document.getElementById('dishName');
  const priceEl = document.getElementById('dishPrice');
  const catEl = document.getElementById('dishCategory');
  const titleEl = document.getElementById('dishFormTitle');

  if (idEl) idEl.value = '';
  if (nameEl) nameEl.value = '';
  if (priceEl) priceEl.value = '';
  if (catEl) catEl.value = '';
  const dealerIdEl = document.getElementById('editDishDealerid');
  if (dealerIdEl) dealerIdEl.value = '';
  if (titleEl) titleEl.textContent = 'Add New Dish';
}

function editDish(id, name, price, category, dealerid) {
  const idEl = document.getElementById('editDishId');
  const nameEl = document.getElementById('dishName');
  const priceEl = document.getElementById('dishPrice');
  const catEl = document.getElementById('dishCategory');
  const titleEl = document.getElementById('dishFormTitle');
  const formEl = document.getElementById('dishForm');
  const dealerIdEl = document.getElementById('editDishDealerid');

  if (idEl) idEl.value = id;
  if (nameEl) nameEl.value = name;
  if (priceEl) priceEl.value = price;
  if (catEl) catEl.value = category;
  if (dealerIdEl) dealerIdEl.value = dealerid || '';
  if (titleEl) titleEl.textContent = 'Edit Dish';
  if (formEl) formEl.style.display = 'block';
  switchTab('dishes');
  if (nameEl) setTimeout(() => nameEl.focus(), 100);
}

async function saveDish() {
  const nameEl = document.getElementById('dishName');
  const priceEl = document.getElementById('dishPrice');
  const catEl = document.getElementById('dishCategory');
  const editIdEl = document.getElementById('editDishId');
  const dealerIdEl = document.getElementById('editDishDealerid');

  const name = nameEl ? nameEl.value.trim() : '';
  const price = priceEl ? parseFloat(priceEl.value) : 0;
  const category = (catEl ? catEl.value.trim() : '') || 'General';
  const editId = editIdEl ? editIdEl.value : '';
  // Use the hidden dealerid field if set, otherwise fall back to logged-in dealer
  const dealerid = (dealerIdEl && dealerIdEl.value) ? dealerIdEl.value : getSession('dealerid', '');

  if (!name) { showToast('Enter dish name', 'error'); return; }
  if (isNaN(price) || price < 0) { showToast('Enter valid price', 'error'); return; }

  try {
    if (editId) {
      await callAPI('PUT', `/dishes/${editId}`, { name, price, category, dealerid });
      showToast(`"${name}" updated!`, 'success');
    } else {
      await callAPI('POST', '/dishes', { name, price, category, dealerid });
      showToast(`"${name}" added!`, 'success');
    }
    const formEl = document.getElementById('dishForm');
    if (formEl) formEl.style.display = 'none';
    await loadDishes();
  } catch (e) {
    showToast('Error: ' + (e?.message || e), 'error');
  }
}

async function deleteDish(id, name) {
  if (!confirm(`Delete "${name}"? This action cannot be undone.`)) return;
  try {
    await callAPI('DELETE', `/dishes/${id}`);
    showToast(`"${name}" removed`, 'success');
    await loadDishes();
  } catch (e) {
    showToast('Error: ' + (e?.message || e), 'error');
  }
}

// ============================================================
//   REPORTS TAB
// ============================================================
function initReports() {
  const today = new Date().toISOString().split('T')[0];
  const fromEl = document.getElementById('reportFrom');
  const toEl = document.getElementById('reportTo');

  if (fromEl) fromEl.value = today;
  if (toEl) toEl.value = today;

  const btnLoad = document.getElementById('btnLoadReport');
  const btnDownload = document.getElementById('btnDownloadExcel');

  if (btnLoad) btnLoad.addEventListener('click', loadReport);
  if (btnDownload) btnDownload.addEventListener('click', downloadExcel);
}

async function loadReport() {
  const fromEl = document.getElementById('reportFrom');
  const toEl = document.getElementById('reportTo');
  const btnLoad = document.getElementById('btnLoadReport');
  const btnDownload = document.getElementById('btnDownloadExcel');

  const from = fromEl ? fromEl.value : '';
  const to = toEl ? toEl.value : '';
  if (!from || !to) { showToast('Select date range', 'error'); return; }

  try {
    if (btnLoad) btnLoad.textContent = '⏳ Loading…';
    const dealerid = getSession('dealerid', '1');
    const res = await callAPI('GET', `/records?from=${from}&to=${to}&dealerid=${encodeURIComponent(dealerid)}`);
    reportData = Array.isArray(res) ? res : [];
    renderReportTable();
    if (btnDownload) btnDownload.disabled = reportData.length === 0;
    showToast(reportData.length > 0 ? `${reportData.length} records loaded` : 'No records found', reportData.length > 0 ? 'success' : 'info');
  } catch (e) {
    showToast('Error: ' + (e?.message || e), 'error');
  } finally {
    if (btnLoad) btnLoad.textContent = '📊 Load Report';
  }
}

function renderReportTable() {
  const summaryEl = document.getElementById('reportSummary');
  const wrapperEl = document.getElementById('reportTableWrapper');

  if (!summaryEl || !wrapperEl) return;

  const safeReport = Array.isArray(reportData) ? reportData.filter(Boolean) : [];

  if (safeReport.length === 0) {
    summaryEl.style.display = 'none';
    wrapperEl.style.display = 'none';
    return;
  }

  summaryEl.style.display = 'grid';
  wrapperEl.style.display = 'block';

  const totalBills = safeReport.length;
  const totalQty = safeReport.reduce((s, r) => s + (Number(r.totalQty) || 0), 0);
  const totalRevenue = safeReport.reduce((s, r) => s + (Number(r.grandTotal) || 0), 0);

  const billsEl = document.getElementById('summaryBills');
  const qtyEl = document.getElementById('summaryQty');
  const revEl = document.getElementById('summaryRevenue');

  if (billsEl) billsEl.textContent = totalBills;
  if (qtyEl) qtyEl.textContent = totalQty;
  if (revEl) revEl.textContent = `₹${totalRevenue.toFixed(2)}`;

  const tbody = document.getElementById('reportTableBody');
  if (!tbody) return;

  tbody.innerHTML = safeReport.map(r => {
    const d = r.date ? new Date(r.date) : new Date();
    const dStr = d.toLocaleDateString('en-IN');
    const tStr = d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
    const items = Array.isArray(r.items) ? r.items.filter(Boolean) : [];
    const itemsSummary = items.map(i => `${i.name || ''}(×${i.qty || 1})`).join(', ');
    const subtotal = Number(r.subtotal) || 0;
    const roundOff = Number(r.roundOff) || 0;
    const grandTotal = Number(r.grandTotal) || 0;

    return `<tr>
      <td class="bill-no-cell">#${r.billNo || 1}</td>
      <td>${dStr}<br><span style="color:var(--text-40);font-size:0.75rem">${tStr}</span></td>
      <td>${r.tableName || ''}</td>
      <td style="font-size:0.78rem;color:var(--text-40);max-width:200px;">${itemsSummary}</td>
      <td style="text-align:center;">${r.totalQty || 0}</td>
      <td>₹${subtotal.toFixed(2)}</td>
      <td style="text-align:center;">${roundOff !== 0 ? roundOff.toFixed(2) : '—'}</td>
      <td class="grand-total-cell">₹${grandTotal}</td>
    </tr>`;
  }).join('');
}

function downloadExcel() {
  const safeReport = Array.isArray(reportData) ? reportData.filter(Boolean) : [];
  if (safeReport.length === 0) {
    showToast('Load report first', 'error');
    return;
  }

  const fromEl = document.getElementById('reportFrom');
  const toEl = document.getElementById('reportTo');
  const from = fromEl ? fromEl.value : '';
  const to = toEl ? toEl.value : '';

  // ---- Sheet 1: Summary ----
  const summaryRows = [
    ['GANESH BHOJANALAY — Sales Report'],
    ['Address', 'S-48, Nursery Circle, Vaishali Nagar Yojna, Jaipur - 302021'],
    ['Mobile', '9359424804'],
    ['FSSAI', '12226026000736'],
    [],
    ['Report Period', `${from}  to  ${to}`],
    ['Generated On', new Date().toLocaleString('en-IN')],
    [],
    ['Total Bills', safeReport.length],
    ['Total Qty', safeReport.reduce((s, r) => s + (Number(r.totalQty) || 0), 0)],
    ['Total Revenue (₹)', safeReport.reduce((s, r) => s + (Number(r.grandTotal) || 0), 0)],
  ];

  // ---- Sheet 2: Bill-wise detail ----
  const detailHeader = ['Bill No.', 'Date', 'Time', 'Table', 'Item', 'Qty', 'Unit Price (₹)', 'Amount (₹)'];
  const detailRows = [detailHeader];

  safeReport.forEach(r => {
    const d = r.date ? new Date(r.date) : new Date();
    const dStr = d.toLocaleDateString('en-IN');
    const tStr = d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
    const items = Array.isArray(r.items) ? r.items.filter(Boolean) : [];

    items.forEach(item => {
      const p = Number(item.price) || 0;
      const q = Number(item.qty) || 1;
      detailRows.push([
        r.billNo || 1, dStr, tStr, r.tableName || '',
        item.name || '', q, p,
        parseFloat((p * q).toFixed(2))
      ]);
    });
    detailRows.push(['', '', '', '', 'Sub Total', r.totalQty || 0, '', Number(r.subtotal) || 0]);
    if (r.roundOff)
      detailRows.push(['', '', '', '', 'Round Off', '', '', Number(r.roundOff)]);
    detailRows.push(['', '', '', '', 'Grand Total', '', '', Number(r.grandTotal) || 0]);
    detailRows.push([]);
  });

  // ---- Sheet 3: Tally-friendly ----
  const tallyHeader = ['Date', 'Voucher Type', 'Particulars', 'Dr/Cr', 'Amount (₹)', 'Narration'];
  const tallyRows = [tallyHeader];

  safeReport.forEach(r => {
    const d = r.date ? new Date(r.date) : new Date();
    const dStr = d.toLocaleDateString('en-IN');
    const items = Array.isArray(r.items) ? r.items.filter(Boolean) : [];
    tallyRows.push([
      dStr, 'Sales', 'Cash', 'Dr',
      Number(r.grandTotal) || 0,
      `Bill #${r.billNo || 1} | ${r.tableName || ''} | ${items.map(i => `${i.name || ''}×${i.qty || 1}`).join(', ')}`
    ]);
  });

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(summaryRows), 'Summary');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(detailRows), 'Bill Details');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(tallyRows), 'Tally Import');

  XLSX.writeFile(wb, `GaneshBhojanalay_Report_${from}_to_${to}.xlsx`);
  showToast('Excel downloaded!', 'success');
}

// ============================================================
//   SETTINGS TAB
// ============================================================
function initSettings() {
  const btnAdd = document.getElementById('btnAddTable');
  const tName = document.getElementById('newTableName');

  if (btnAdd) btnAdd.addEventListener('click', addTable);
  if (tName) {
    tName.addEventListener('keydown', e => {
      if (e.key === 'Enter') addTable();
    });
  }
}

async function loadTablesList() {
  try {
    const dealerid = getSession('dealerid', '1');
    const res = await callAPI('GET', `/settings?dealerid=${encodeURIComponent(dealerid)}`);
    tables = Array.isArray(res) ? res : [];
    renderTablesList();
  } catch (e) {
    showToast('Could not load tables: ' + (e?.message || e), 'error');
  }
}

function renderTablesList() {
  const container = document.getElementById('tablesList');
  if (!container) return;

  const safeTables = Array.isArray(tables) ? tables.filter(Boolean) : [];
  if (safeTables.length === 0) {
    container.innerHTML = `<p style="text-align:center;color:var(--text-40);padding:20px;font-size:0.875rem;">
      No tables added yet</p>`;
    return;
  }
  container.innerHTML = safeTables.map(t => `
    <div class="settings-list-item">
      <div>
        <div class="settings-item-name">🪑 ${t.name || ''}</div>
        <div class="settings-item-cap">Capacity: ${t.capacity || 4}</div>
      </div>
      <button class="btn-icon delete"
        onclick="deleteTable('${t._id}','${escapeAttr(t.name || '')}')"
        title="Remove ${t.name || ''}"
        aria-label="Remove table ${t.name || ''}">🗑️</button>
    </div>`).join('');
}

async function addTable() {
  const nameEl = document.getElementById('newTableName');
  const capEl = document.getElementById('newTableCapacity');

  const name = nameEl ? nameEl.value.trim() : '';
  const capacity = capEl ? (parseInt(capEl.value) || 4) : 4;
  if (!name) { showToast('Enter table name', 'error'); return; }

  const tableId = 'T' + Date.now();
  const dealerid = getSession('dealerid', '1');
  try {
    await callAPI('POST', '/settings', { tableId, name, capacity, dealerid });
    if (nameEl) nameEl.value = '';
    if (capEl) capEl.value = '';
    await loadTablesList();
    await loadTables();
    showToast(`Table "${name}" added!`, 'success');
  } catch (e) {
    showToast('Error: ' + (e?.message || e), 'error');
  }
}

async function deleteTable(id, name) {
  if (!confirm(`Remove table "${name}"?`)) return;
  try {
    await callAPI('DELETE', `/settings/${id}`);
    await loadTablesList();
    await loadTables();
    showToast(`Table "${name}" removed`, 'success');
  } catch (e) {
    showToast('Error: ' + (e?.message || e), 'error');
  }
}

// ============================================================
//   UTILITIES
// ============================================================
function escapeAttr(str) {
  return String(str || '')
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}
