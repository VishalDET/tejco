# Frontend Changes Required (Based on Latest API & DB Updates)

This document lists all frontend updates needed to align with the latest `TejcoERPAPI` changes (Phase 1A, Phase 1C, Payment Statuses, Automatic Status Emails, and QA Role Permission fixes).

---

## 1. Warehouse Order Outward — Switch to `PendingSalesOrders` (Fixes `403`)

- **File:** `src/app/inventory/order-outward/page.tsx` (or wherever `salesOrderApi.getAll` is called for picking)
- **Current Issue:** Warehouse (`RoleId = 6`) does not have `SalesOrders.View`, so `GET /api/SalesOrder/GetAll?Status=Approved&PageSize=500` returns `403 Forbidden`.
- **Required Change:** Replace that call with the new Warehouse-accessible endpoint (gated by `OrderOutward.View`):
  ```http
  GET /api/OrderOutward/PendingSalesOrders?status=Approved&pageNumber=1&pageSize=500&searchTerm=
  ```
- **Response Shape (`data` array):**
  ```json
  {
    "orderId": 101,
    "orderNumber": "SO-20261208-1234",
    "orderDate": "2026-12-08T10:00:00Z",
    "targetDeliveryDate": "2026-12-12T00:00:00Z",
    "orderStatus": "Approved",
    "clientId": 45,
    "clientName": "ABC Clinic",
    "shippingAddress": "...",
    "orderNotes": "...",
    "lineItems": [
      {
        "orderItemId": 1,
        "productId": 142,
        "variantId": 210,
        "productName": "Tejco Next PRP 10ml",
        "sku": "TJC-PRP-10",
        "quantity": 5
      }
    ]
  }
  ```
  *(Pricing fields are intentionally omitted for Warehouse.)*

---

## 2. RBAC & Sidebar Navigation (`src/lib/rbac.ts` & Menus)

1. **Warehouse — Goods Return Visibility:**
   - `Returns.Approve` has been **removed** from `Warehouse` (`RoleId = 6`). Warehouse now has `Returns.View`, `Returns.Create`, `Returns.Edit`.
   - Ensure the **Goods Return** sidebar item is shown when the user has `Returns.View` (not only `Returns.Approve`).
   - Keep **Approve / Reject Return** buttons hidden unless the user has `Returns.Approve` (Admin / Super Admin).

2. **User Profile & Header Name (`undefinedu` fix):**
   - `GET /api/User/GetById/{ownId}` and `GET /api/User/GetByEmail/{ownEmail}` now succeed (`200 OK`) for all roles without needing `Users.View`.
   - Update the top-right header / profile component to read the fetched user profile (`firstName`, `lastName`, `email`) so it no longer displays `undefinedu`.

3. **Newly Enabled Actions by Role:**
   - **Sales Person (`RoleId = 3`):** Now has `Quotations.Edit`, `Quotations.Convert`, `ProformaInvoices.View`, `ProformaInvoices.Create`, `SalesAnalytics.View`. Ensure Edit Quotation, Update Quotation Status, Convert to Sales Order, Proforma Invoice list/create, and Sales Dashboard are enabled.
   - **Account Team (`RoleId = 5`):** Now has `Sales.Invoice.Generate`, `Sales.Commercial.Edit`, `CreditNotes.Create`, `CreditNotes.Edit`, `ProformaInvoices.Create`, `ProformaInvoices.Edit`, `Clients.View`, `SalesAnalytics.View`. Ensure those action buttons and views are enabled.

---

## 3. Payment Statuses Updated (`Unpaid`, `25%`, `50%`, `75%`, `Paid`)

- **Backend Change:** `"Partially Paid"` has been replaced with percentage tiers:
  - `Unpaid` (`0%`)
  - `25%` (`> 0%` and `< 50%`)
  - `50%` (`>= 50%` and `< 75%`)
  - `75%` (`>= 75%` and `< 100%`)
  - `Paid` (`>= 100%`)
- **Required Frontend Changes:**
  - Read status options dynamically from `GET /api/Accounts/PaymentOptions` (`paymentStatuses`), or update hardcoded lists/filters/badges to `["Unpaid", "25%", "50%", "75%", "Paid"]`.
  - Add badge styling for `"25%"`, `"50%"`, and `"75%"` wherever `"Partially Paid"` was previously checked.

---

## 4. Quotations — Subject Type, GST-Inclusive/Exclusive Pricing & Validation

1. **New Fields on Quotation Create / Update (`POST /api/Quotation/Create`, `PUT /api/Quotation/Update/{id}`):**
   - `clientId` (`number | null`) — pass the selected `ClientId` so client ownership & propagation link properly.
   - `quotationType` (`"Quotation" | "Revised Quotation"`, defaults to `"Quotation"`).
   - `parentQuotationId` (`number | null`) — pass original `QuotationId` when creating a `"Revised Quotation"`.

2. **Mandatory Client / Doctor Fields (Frontend Form Validation):**
   - API now returns `400 Bad Request` on Create/Update if any of these are missing:
     - `clientName`
     - `doctorName`
     - `clientMobileNo`
     - `billingAddress` (or `clientAddress`)
   - Mark these as required in the Quotation form so users get inline validation before submitting.

3. **GST-Inclusive & GST-Exclusive Fields in Quotation Responses:**
   - **Line Item (`items[]`):** `unitPriceExclGST`, `unitPriceInclGST`, `lineTotalExclGST`, `gstAmount`, `lineTotalInclGST`.
   - **Header:** `subTotalExclGST`, `totalGSTAmount`, `grandTotalInclGST`.
   - Display these fields in Quotation view/preview tables instead of recalculating manually.

---

## 5. Customer Ownership Freeze & Inline Quick Update

1. **Client List & Ownership:**
   - `Client` objects now include `assignedSalesPersonId` (`number | null`) and `ownershipLocked` (`boolean`).
   - Sales Persons now see their own assigned clients **plus** unassigned clients (`assignedSalesPersonId == null`). Selecting an unassigned client in a Quotation or Sales Order automatically assigns it to that Sales Person.
   - Handle `403 Forbidden` gracefully with a toast/alert if a Sales Person attempts to access or create a Quotation/Order for a client locked to another salesperson.

2. **Inline Customer Quick Update (From Quotation / Sales Order Flow):**
   - Instead of sending a partial `PUT /api/Client/Update/{id}` (though `Update` now also preserves omitted fields), you can call:
     ```http
     PATCH /api/Client/{id}/QuickUpdate
     ```
     Body (all fields optional):
     ```json
     {
       "name": "Dr. Sharma Clinic",
       "company": "Sharma Derma Care",
       "doctorName": "Dr. Rajesh Sharma",
       "email": "sharma@clinic.com",
       "phone": "9876543210",
       "gstin": "27AABCU9603R1ZM",
       "dateOfBirth": "1985-05-10",
       "doctorSpeciality": ["Dermatology"]
     }
     ```
   - Updated `Name`, `DoctorName`, and `GSTIN` automatically propagate to linked Quotations, Proforma Invoices, and Sales Orders.

3. **Admin Reassign Ownership UI:**
   - Add an **Admin / Super Admin only** action ("Reassign Salesperson") on Client detail/list calling:
     ```http
     PUT /api/Client/{id}/ReassignSalesPerson
     ```
     Body:
     ```json
     {
       "newSalesPersonId": 7,
       "ownershipLocked": true
     }
     ```

---

## 6. Product Masking & Reorder Level Indicators

1. **Warehouse Product View:**
   - `sellingPrice` is now masked to `0` for the `Warehouse` role (alongside `purchasePrice: 0`, `usdAmount: null`, `vendorName: null`).
   - Hide Selling Price / Purchase Price columns for Warehouse instead of displaying `₹0`.

2. **Low Stock & Reorder Level Badges:**
   - `ProductVariant` now returns `reorderLevel` and `isLowStock` (`boolean`).
   - `Product` now returns `totalReorderLevel` and `lowStockVariantsCount`.
   - Use `isLowStock` and `lowStockVariantsCount` to highlight low-stock items in Product & Inventory tables.

---

## 7. Automatic Status-Change Emails (No Double-Send)

- `PUT /api/Quotation/{id}/Status`, `PUT /api/ProformaInvoice/{id}/Status`, and `PUT /api/SalesOrder/{id}/Status` now **automatically** email the client with the updated PDF attached for key status transitions:
  - **Quotation / Proforma Invoice:** `Sent to Client`, `Accepted`, `Rejected`, `Cancelled`
  - **Sales Order:** `Processing`, `Ready for Dispatch`, `Dispatched`, `Shipped`, `Delivered`, `Cancelled`
- Do **not** call `POST .../SendEmail` immediately after calling `PUT .../Status` for those statuses, or the client will receive duplicate emails.
