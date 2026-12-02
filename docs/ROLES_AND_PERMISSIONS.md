# Tejco ERP — User Roles & Access Guide

This guide explains what each role in Tejco ERP can see and do.  
Depending on your assigned role, the system automatically shows only the menus, pages, buttons, and price details meant for your job.

---

## Roles at a Glance

### 1. Super Admin (Administrator)
The **Super Admin** has complete control over the entire system with no restrictions.

**What Super Admin can do:**
- Access **every module and page** in the system.
- **International Sales**: View and manage all international sales orders *(this section is hidden from all other roles)*.
- **Product Pricing Control**: Set and update product **Cost Price**, **Base Price**, and **International Sale Price**.
- **Order Dispatch Override**: Override normal dispatch steps on outward orders if an exception is needed.
- **User & Role Management**: Create staff accounts, create or edit roles, control who sees what, and check role change history.
- Approve, edit, or delete records across Sales, Purchases, Inventory, Masters, and Returns.

---

### 2. Sales Person
The **Sales Person** role is designed for the sales team to manage clients, quotations, and orders without seeing internal purchase costs or warehouse operations.

**What Sales Person can do:**
- **Dashboard**: View sales overview and key numbers.
- **Sales & Orders**: Create and manage **Quotations**, **Proforma Invoices**, **Sales Orders**, **Invoices**, and **Challans** — *automatically filtered to show only their own assigned quotations, proforma invoices, and sales orders*.
- **Doctors / Clients**: View and manage client/doctor profiles (based on assigned permissions).
- **Products**: Browse products and selling prices.
- **Goods Return**: View return requests and credit notes.
- **Intelligence**: View sales analytics and reports.

**What is hidden or restricted for Sales Person:**
- ❌ **Cost Price, Profit Margin & Vendor Info**: Hidden on product lists and product detail pages.
- ❌ **International Sale Price & Warehouse Stock Locations**: Hidden on product details.
- ❌ **Editing Product Master Prices**: Cannot change Cost Price, Base Price, or International Price.
- ❌ **International Sales**: Not visible.
- ❌ **System Setup & Purchases**: Hidden unless specifically granted.

---

### 3. Warehouse Person
The **Warehouse Person** role is built for store and dispatch staff handling physical stock movement, barcode scanning, and order fulfillment.

**What Warehouse Person can do:**
- **Stock Inward**: Record incoming stock, generate lot numbers, print barcode/QR stickers, scan received items, and complete inward entries once all expected units are scanned.
- **Lots & Barcodes**: View batch/lot records and barcodes.
- **Stock Transfer**: Move stock between warehouses.
- **Order Outward & Dispatch**: Scan items for outward orders and manage dispatch orders.
- **Products & Supply Chain**: View products, warehouses, and vendors.
- **Goods Return**: Handle returned goods and view credit notes.

**What is hidden or restricted for Warehouse Person:**
- ❌ **Sales Actions Blocked**: Even if allowed to view sales orders, a Warehouse user **cannot create, edit, delete, approve, or convert** Quotations, Proforma Invoices, or Sales Orders.
- ❌ **Editing Product Master Prices**: Cannot change Cost Price, Base Price, or International Price.
- ❌ **International Sales**: Not visible.

---

### 4. Custom Roles (e.g., Purchase Manager, Accounts, Viewer)
Admins can create custom roles anytime under **System Setup → Roles & Permissions**.  
For each custom role, the Admin can turn individual permissions **ON or OFF** for each module:
- **View** *(see the page/records)*
- **Create** *(add new records)*
- **Edit** *(update existing records)*
- **Delete** *(remove records)*
- **Special Actions** *(such as Approve Sales Orders, Convert Quotations/Proforma Invoices, or Adjust Inventory)*

*(Note: **International Sales** and **Master Product Price editing** always remain restricted to **Super Admin** only.)*

---

## Quick Module Access Table

| Module | Super Admin | Sales Person | Warehouse Person |
| :--- | :---: | :---: | :---: |
| **Dashboard** | Full Access | View *(if enabled)* | View *(if enabled)* |
| **Products (Selling Price & Catalog)** | Full Access | View Only *(Costs hidden)* | View *(if enabled)* |
| **Product Cost Price, Margin & Master Pricing** | Full Access | ❌ Hidden / Locked | ❌ Locked |
| **Stock Inward, Lots, Barcodes & Transfers** | Full Access | ❌ Not for Sales | Full Operations |
| **Order Outward & Dispatch** | Full Access (with Override) | ❌ Not for Sales | Full Operations |
| **Purchase Orders & Vendors** | Full Access | ❌ Hidden | View *(if enabled)* |
| **Warehouses** | Full Access | ❌ Hidden | View / Manage *(if enabled)* |
| **Quotations, Proforma & Sales Orders** | Full Access (All Records) | Own Records Only | View Only *(No Create/Edit/Approve)* |
| **Invoices & Challans** | Full Access | View / Generate *(if enabled)* | View Only *(if enabled)* |
| **International Sales** | ✅ Full Access | ❌ Hidden | ❌ Hidden |
| **Goods Return & Credit Notes** | Full Access | View *(if enabled)* | View / Intake *(if enabled)* |
| **Doctors / Clients** | Full Access | View / Manage *(if enabled)* | ❌ Usually Hidden |
| **Analytics & Reports** | Full Access | Sales Reports *(if enabled)* | ❌ Usually Hidden |
| **Marketing / Email Templates** | Full Access | Optional | ❌ Hidden |
| **System Setup (Companies, Branches, Users, Roles)** | Full Access | ❌ Hidden | ❌ Hidden |
