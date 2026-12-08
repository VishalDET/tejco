# Tejco ERP — Payment Management API (Phase 1D)

Frontend integration guide & cURL reference for the **Payment Management** endpoints under `AccountsController`.

Payments can be recorded at **Proforma Invoice level** (even before a Sales Order is created) **and/or** at **Sales Order level**. When a Proforma Invoice is converted to a Sales Order (`LinkedProformaInvoiceId`), all payments recorded at the Proforma level automatically carry forward to the Sales Order and keep both statuses in sync.

- **Base URL (Live):** `http://tejco.digitaledgetech.in/api`
- **Base URL (Local Dev):** `https://localhost:44305/api`
- **Authentication:** All endpoints require a Bearer JWT token (`Authorization: Bearer <TOKEN>`).

---

## 1. Get Payment Dropdown Options
Returns configured lists of Payment Modes, Payment Statuses, and Currencies for dropdowns.

- **Endpoint:** `GET /api/Accounts/PaymentOptions`
- **Permission Required:** `Accounts.Dashboard.View`

### cURL
```bash
curl -X GET "http://tejco.digitaledgetech.in/api/api/Accounts/PaymentOptions" \
  -H "Authorization: Bearer <YOUR_JWT_TOKEN>"
```

### Sample Response (`200 OK`)
```json
{
  "statusCode": 200,
  "success": true,
  "message": "Payment options retrieved successfully.",
  "data": {
    "paymentModes": [
      "Cash",
      "NEFT/RTGS",
      "IMPS",
      "UPI",
      "Cheque",
      "Card",
      "Bank Transfer"
    ],
    "paymentStatuses": [
      "Unpaid",
      "Partially Paid",
      "Paid"
    ],
    "currencies": [
      "INR",
      "USD",
      "EUR",
      "GBP"
    ]
  },
  "totalCount": null,
  "error": null
}
```

---

## 2. Proforma Invoice — Get Payment Summary & History
Returns totals (`TotalAmount`, `TotalReceived`, `OutstandingBalance`, `PaymentStatus`) and payment history for a Proforma Invoice (including any payments made after conversion to a Sales Order).

- **Endpoint:** `GET /api/Accounts/ProformaInvoice/{proformaInvoiceId}/Payments`
- **Permission Required:** `Accounts.Dashboard.View`

### cURL
```bash
curl -X GET "http://tejco.digitaledgetech.in/api/api/Accounts/ProformaInvoice/12/Payments" \
  -H "Authorization: Bearer <YOUR_JWT_TOKEN>"
```

### Sample Response (`200 OK`)
```json
{
  "statusCode": 200,
  "success": true,
  "message": "Proforma invoice payment summary retrieved successfully.",
  "data": {
    "orderId": null,
    "orderNumber": "",
    "proformaInvoiceId": 12,
    "piNo": "PI-2026-0012",
    "invoiceNumber": null,
    "clientId": 14,
    "clientName": "Dr. Mehta Skin Clinic",
    "currency": "INR",
    "totalAmount": 61950.00,
    "totalReceived": 25000.00,
    "outstandingBalance": 36950.00,
    "paymentStatus": "Partially Paid",
    "payments": [
      {
        "paymentId": 1,
        "orderId": null,
        "proformaInvoiceId": 12,
        "invoiceNumber": null,
        "paymentMode": "NEFT/RTGS",
        "receivedAmount": 25000.00,
        "receiptDate": "2026-12-08T10:30:00",
        "currency": "INR",
        "paymentStatus": "Partially Paid",
        "referenceNumber": "UTR98237492834",
        "remarks": "Advance against Proforma",
        "recordedBy": 14,
        "createdAt": "2026-12-08T10:31:00"
      }
    ]
  },
  "totalCount": null,
  "error": null
}
```

---

## 3. Proforma Invoice — Record a Payment Receipt
Records an advance or full payment against a Proforma Invoice, updates `proformainvoices.PaymentStatus`, and if the PI is already linked to a Sales Order, syncs `salesorders.PaymentStatus` automatically.

- **Endpoint:** `POST /api/Accounts/ProformaInvoice/{proformaInvoiceId}/Payments`
- **Permission Required:** `Sales.Invoice.Generate`

### Request Body Fields
| Field | Type | Required | Notes |
| :--- | :--- | :---: | :--- |
| `paymentMode` | `string` | ✅ Yes | e.g., `"Cash"`, `"NEFT/RTGS"`, `"UPI"`, `"Cheque"`, `"Card"` |
| `receivedAmount` | `decimal` | ✅ Yes | Must be greater than `0` |
| `receiptDate` | `datetime` | Optional | ISO-8601 date/time; defaults to current UTC time if omitted |
| `currency` | `string` | Optional | Defaults to the Proforma Invoice's `CurrencyType` (or `"INR"`) |
| `referenceNumber` | `string` | Optional | UTR / Cheque No. / Transaction ID |
| `remarks` | `string` | Optional | Payment notes |

### cURL
```bash
curl -X POST "http://tejco.digitaledgetech.in/api/api/Accounts/ProformaInvoice/12/Payments" \
  -H "Authorization: Bearer <YOUR_JWT_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "paymentMode": "NEFT/RTGS",
    "receivedAmount": 25000.00,
    "receiptDate": "2026-12-08T10:30:00Z",
    "currency": "INR",
    "referenceNumber": "UTR98237492834",
    "remarks": "Advance against Proforma"
  }'
```

---

## 4. Sales Order — Get Payment Summary & History
Returns totals and full payment history for a Sales Order (automatically including any advance payments previously recorded on its linked Proforma Invoice).

- **Endpoint:** `GET /api/Accounts/SalesOrder/{orderId}/Payments`
- **Permission Required:** `Accounts.Dashboard.View`

### cURL
```bash
curl -X GET "http://tejco.digitaledgetech.in/api/api/Accounts/SalesOrder/5/Payments" \
  -H "Authorization: Bearer <YOUR_JWT_TOKEN>"
```

---

## 5. Sales Order — Record a Payment Receipt
Records a payment against a Sales Order, recalculates `totalReceived` and `outstandingBalance` (including any Proforma advances), and updates `salesorders.PaymentStatus` (and linked `proformainvoices.PaymentStatus`).

- **Endpoint:** `POST /api/Accounts/SalesOrder/{orderId}/Payments`
- **Permission Required:** `Sales.Invoice.Generate`

### cURL
```bash
curl -X POST "http://tejco.digitaledgetech.in/api/api/Accounts/SalesOrder/5/Payments" \
  -H "Authorization: Bearer <YOUR_JWT_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "paymentMode": "NEFT/RTGS",
    "receivedAmount": 36950.00,
    "receiptDate": "2026-12-08T14:00:00Z",
    "currency": "INR",
    "referenceNumber": "UTR9988776655",
    "remarks": "Final balance settled"
  }'
```

---

## 6. Get All Outstanding Payments (Paginated)
Returns all non-cancelled sales orders where `outstandingBalance > 0` (accounting for both Sales Order and linked Proforma Invoice payments).

- **Endpoint:** `GET /api/Accounts/OutstandingPayments`
- **Permission Required:** `Accounts.Dashboard.View`

### Query Parameters
| Parameter | Type | Default | Description |
| :--- | :--- | :---: | :--- |
| `pageNumber` | `int` | `1` | Page number (1-based) |
| `pageSize` | `int` | `10` | Items per page |
| `searchTerm` | `string` | `null` | Searches `OrderNumber`, `InvoiceNumber`, or `ClientName` |
| `clientId` | `int` | `null` | Filter by a specific `ClientId` |

### cURL
```bash
curl -X GET "http://tejco.digitaledgetech.in/api/api/Accounts/OutstandingPayments?pageNumber=1&pageSize=10&searchTerm=Mehta" \
  -H "Authorization: Bearer <YOUR_JWT_TOKEN>"
```
