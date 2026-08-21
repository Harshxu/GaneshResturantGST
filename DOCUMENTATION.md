# 📖 Ganesh Restaurant Billing System — User & Admin Guide

Welcome to the official documentation for the **Ganesh Restaurant Billing System**. This guide covers account registration, user management, table setup, dish management, order creation, bill generation, thermal printing, and sales reporting/Tally export.

---

## 📑 Table of Contents
1. [Account Registration & Access](#1-account-registration--access)
2. [Login & Dashboard Overview](#2-login--dashboard-overview)
3. [Table Management (Tables & Dealer Mapping)](#3-table-management)
4. [Dish / Menu Management](#4-dish--menu-management)
5. [Taking Orders & Generating Bills](#5-taking-orders--generating-bills)
6. [KOT (Kitchen Order Ticket) & Bulk Orders](#6-kot-kitchen-order-ticket--bulk-orders)
7. [Thermal Bill & KOT Printing](#7-thermal-bill--kot-printing)
8. [Sales Reports & Tally Excel Export](#8-sales-reports--tally-excel-export)
9. [Admin Guide: Adding Users & Dealers in MongoDB](#9-admin-guide-adding-users--dealers)

---

## 1. Account Registration & Access

New restaurants or staff members cannot create accounts directly without approval. 

### How New Users Register:
1. Open the login page: `https://<your-app-url>/login.html` (or `http://localhost:3000/login.html`).
2. Click **"Request Account"** below the login button.
3. A popup will display:
   - **WhatsApp QR Code**: Scan with your smartphone to open WhatsApp directly.
   - **"Open in WhatsApp" Button**: Click to open a pre-filled WhatsApp chat with the Admin (`+91 93513 03138`).
   - Pre-filled message:
     > *"Hello Harsh, I want to register as a new User/Dealer for Ganesh Restaurant Billing System. Please provide me login credentials."*
4. The Admin will create your dealer and user credentials in MongoDB and provide your **Username** and **Password**.

---

## 2. Login & Dashboard Overview

1. Enter your assigned **Username** and **Password**.
2. Optional: Keep **"Remember me"** checked to save your username.
3. Click **Log In**.
4. Once verified, the dashboard will dynamically load your restaurant's:
   - Name & Address
   - FSSAI License Number
   - Phone Number
   - Scoped Tables & Dishes

> **Note**: If your account is marked inactive (`isactive: false`), an alert will ask you to contact the administrator.

---

## 3. Table Management

Tables represent physical dining spots in your restaurant (e.g., Table 1, AC Room, Rooftop, Takeaway).

### Adding a New Table:
1. Go to the **⚙️ Settings** tab from the top navigation.
2. Under **Table Management**:
   - Enter **Table Name** (e.g., `Table 5`, `AC Cabin 1`).
   - Enter **Capacity** (e.g., `4`, `6`).
3. Click **+ Add**.
4. The table is automatically mapped to your `dealerid` in the database and appears instantly on the **🧾 Billing** grid.

### Removing a Table:
- Under **Settings** ➔ Table List, click the **🗑️ Delete** icon next to the table to soft-delete it.

---

## 4. Dish / Menu Management

Manage your food and beverage catalog with real-time pricing and categories.

### Adding a Dish:
1. Click the **🍽️ Dishes** tab.
2. Click **+ Add New Dish**.
3. Fill in:
   - **Dish Name**: e.g., `Paneer Butter Masala`, `Veg Thali`, `Cold Coffee`.
   - **Price (₹)**: e.g., `220`.
   - **Category**: e.g., `Main Course`, `Thali`, `Beverages`, `Chinese`.
4. Click **💾 Save Dish**.

### Editing or Deleting a Dish:
- Click the **✏️ Edit** icon to modify prices or categories.
- Click the **🗑️ Delete** icon to remove a dish from your active menu.

---

## 5. Taking Orders & Generating Bills

### Taking an Order:
1. Navigate to the **🧾 Billing** tab.
2. Click on any available table card (e.g., **Table 1**).
3. The **Order Modal** will open:
   - **Left Panel (Menu)**: Filter dishes by category tabs or use the live **Search bar**.
   - Click any dish to add it to the active order.
   - **Right Panel (Order Summary)**: Use `+` and `−` buttons to adjust item quantities.
4. Active orders auto-save in real-time. You can close the modal and return anytime; the table card will display as **Occupied (Red)** with live totals.

### Generating a Bill:
1. Open the occupied table's modal.
2. Verify item quantities and subtotal.
3. Automatic calculations:
   - Subtotal
   - Round Off (if decimal amounts exist)
   - Grand Total
4. Click **🖨️ Generate Bill**.
5. The active order clears from the table, sales record saves to the database, and the **Bill Preview Modal** appears.

---

## 6. 🍳 KOT (Kitchen Order Ticket) & Bulk Orders

The **🍳 KOT / Bulk** tab is a dedicated workspace for managing large orders, banquets, parties, and kitchen dispatch without mixing with regular table billing.

### Key Capabilities:
- **Chef Slips (NO Prices)**: Prints clear, bold kitchen tickets with only the **Dish Name & Quantity** so the kitchen focuses solely on preparation without seeing financial pricing.
- **Smart Incremental Printing**:
  - **🍳 Print New Items**: When extra dishes are ordered mid-meal, this prints a ticket with *only the newly added items* (e.g. `+2 Butter Naan`) so the chef knows exactly what new dishes to prepare.
  - **🔄 Reprint All**: Prints the complete consolidated list of all items ordered so far.
- **Dynamic Bulk Order Slots**: Pre-loaded with **Bulk Order 1, 2, 3, 4** and allows adding custom party/token names (e.g. `Birthday Party`, `Hall Banquet`) on the fly.
- **Final Checkout**: When the bulk order is complete, click **🖨️ Generate Bill** to print the final customer invoice with full prices, totals, and save to sales history.

---

## 7. Thermal Bill & KOT Printing

The system is pre-configured for standard POS thermal receipt printers (such as **EPSON TM-T82 / M352A / 72mm - 80mm thermal rolls**).

### How to Print:
1. When the **Bill Preview** modal opens after checkout (or from Reports), click **🖨️ Print Bill**.
2. A compact, clean receipt window will launch with your browser's Print dialog.
3. Receipt Format includes:
   - **Header**: Dealer / Restaurant Name, Address, Phone Number
   - **Bill Details**: Date, Time, Table Name, Unique Bill Number
   - **Items Table**: No., Item Name, Qty, Price, Amount
   - **Summary**: Total Qty, Subtotal, Round Off, Grand Total
   - **Footer**: FSSAI License Number & *"Thanks & Visit Us Again!"*
4. Press **Enter** or click **Print** to send directly to your POS printer.

---

## 8. Sales Reports & Tally Excel Export

Export accurate daily, weekly, or monthly sales records for accounting and Tally imports.

### Generating a Sales Report:
1. Go to the **📊 Reports** tab.
2. Select **From Date** and **To Date**.
3. Click **📊 Load Report**.
4. The system loads:
   - **Summary Cards**: Total Bills, Total Items Sold, Total Revenue (₹).
   - **Detailed Table**: Bill Number, Date & Time, Table, Item breakdown, Subtotal, Round Off, Grand Total.

### Downloading Excel (Tally-Ready):
1. Click **📥 Download Excel**.
2. The downloaded `.xlsx` file contains 3 organized sheets:
   - **Sheet 1 (`Summary`)**: Executive report period summary & total turnover.
   - **Sheet 2 (`Bill Details`)**: Comprehensive line-item audit trail with table names and quantities.
   - **Sheet 3 (`Tally Import`)**: Standard format (`Date`, `Voucher Type: Sales`, `Particulars: Cash`, `Dr/Cr: Dr`, `Amount`, `Narration`) for direct Tally ERP 9 / Tally Prime import.

---

## 9. Admin Guide: Adding Users & Dealers (MongoDB Atlas)

When a customer contacts the Admin (`+91 93513 03138`), use MongoDB Atlas or MongoDB Compass to create their account.

### Step 1: Add Record to `dealersmaster` Collection
```json
{
  "dealerid": "2",
  "dealername": "Royal Treat Cafe",
  "address": "Shop 12, GT Road, Mansarovar, Jaipur - 302020",
  "fssainumber": "12226000000000",
  "phonenumber": "9876543210"
}
```

### Step 2: Add Record to `usermaster` Collection
```json
{
  "userid": "2",
  "dealerid": "2",
  "username": "royaltreat",
  "password": "Password@123",
  "fullname": "Rahul Sharma",
  "phonenumber": "9876543210",
  "isactive": true
}
```

### Step 3: (Optional) Initial Tables or Dishes
New users can create their own tables and dishes directly from the UI once logged in.
