# 🧾 Ganesh Restaurant GST Billing & ERP System

[![Node.js](https://img.shields.io/badge/Node.js-18+-green?logo=node.js)](https://nodejs.org/)
[![Express.js](https://img.shields.io/badge/Express.js-4.x-black?logo=express)](https://expressjs.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-brightgreen?logo=mongodb)](https://www.mongodb.com/)
[![GST Ready](https://img.shields.io/badge/GST-Compliant-blue)]()

> A robust, high-performance offline/online GST billing, table-mapping, and restaurant operations platform engineered for Ganesh Restaurant. Features seamless ESC/POS 58mm/80mm thermal bill printing, Kitchen Order Tickets (KOT), Tally-compatible Excel data exports, dealer access control, and sales analytics.

---

## 🌟 Key Features

- **🧾 Full GST Compliance**: Automatic computation of CGST & SGST with customizable tax slabs, FSSAI number tracking, and legal receipt formats.
- **🖨️ Thermal Printer Support**: One-click direct printing for both customer invoices and Kitchen Order Tickets (KOT) on standard 58mm/80mm ESC/POS thermal rolls.
- **🪑 Table & Section Mapping**: Dynamic table creation (Dine-in, AC Lounge, Rooftop, Takeaway) scoped per dealer/franchise.
- **📊 Sales Reporting & Tally Integration**: Filter reports by custom date ranges and export directly to Tally-ready Excel spreadsheets (`.xlsx`).
- **🛡️ Dealer & Role-Based Access**: Multi-user authentication model with isolated dish menus, scoped records, and WhatsApp onboarding workflows.
- **⚡ Offline-Resilient Architecture**: Fast local Express/Node server backed by MongoDB for reliable uninterrupted counter operations.

---

## 🏗️ System Architecture

```mermaid
graph TD
    UI[Frontend: Single-Page HTML5/CSS3/Vanilla JS UI] -->|REST API Requests| API[Express.js Server Router]
    API --> Auth[Authentication & Session Guard]
    API --> Billing[Billing & Tax Calculation Engine]
    API --> Menu[Menu & Category Manager]
    API --> Tables[Table Allocation Engine]
    API --> Reports[Tally Export & Sales Aggregator]
    
    Billing --> DB[(MongoDB Database)]
    Reports --> DB
    Menu --> DB
    Billing --> Thermal[ESC/POS Thermal Printer Output]
```

---

## 🛠️ Tech Stack

- **Backend**: Node.js, Express.js, Mongoose ODM
- **Database**: MongoDB (Local or Atlas)
- **Frontend**: Responsive HTML5, CSS3, Modern Modular JavaScript (ES6+)
- **Exports & Utilities**: ExcelJS / SheetJS for Tally formatting, JWT / Session Auth

---

## 🚀 Setup & Installation

### 1. Prerequisites
- Node.js (v18+)
- MongoDB daemon running

### 2. Installation
```bash
# Clone the repository
git clone https://github.com/Harshxu/GaneshResturantGST.git
cd GaneshResturantGST

# Install backend dependencies
cd backend
npm install
```

### 3. Configuration & Seeding
```bash
# In backend directory
node seed_masters.js
node seed_menu.js
```

### 4. Running the Server
```bash
node server.js
```
Access the application at `http://localhost:3000`.
