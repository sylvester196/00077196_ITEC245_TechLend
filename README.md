# TechLend – Campus Equipment Desk

TechLend is a browser-based equipment lending desk application for an Equipment Desk Officer. It is designed for an Equipment Desk Officer to register borrowers and equipment, issue and return loans, monitor overdue items, record payments, manage maintenance and review reports.

## 1. Technology and launch

- HTML5, CSS3 and JavaScript (ES6).
- No server, database, JavaScript framework or external JavaScript library is required.
- Open `index.html` in a modern-browser, or open the folder in VS Code and run `index.html` using Live Server.
- Keep the project folder structure intact. The CSS, JavaScript and local icon image paths are relative to `index.html`.
- Browser storage is scoped to the browser profile and origin. Use the same browser and origin to see previously saved data.
- Clearing site data may erase saved records.

## 2. Personalised business parameters

The supplied parameter set uses last digit **6** (_ID: 00077196_):

| Parameter                               |             Value |
| --------------------------------------- | ----------------: |
| P1 – Student maximum loan period        |            5 days |
| P2 – Late fee                           |  TT$20.00 per day |
| P3 – Service interval between servicing | 6 completed loans |
| P4 – Student camera usage fee           |  TT$30.00 per day |

## 3. Business rules summary

- Students may borrow laptops and cameras; staff may borrow projectors.
- Student loans are limited to 5 days; staff loans to 14 days.
- Students may have 2 active loans; staff may have 4.
- A borrower is blocked when an overdue loan exists or unpaid balance exceeds TT$100.
- Only Available equipment may be issued.
- Camera/projector deposits are 10% of replacement value; laptops have no deposit.
- Laptop usage is free. Student camera usage is TT$30/day and student projector usage is TT$40/day. Staff usage fees are waived. Partial days count as full days, with a minimum of one day.
- Late fees are TT$20/day, capped at 50% of replacement value.
- Damaged returns incur 20% of replacement value and require maintenance.
- After six completed loans, equipment becomes Service Due until marked serviced.

## 4. Features

- Dashboard totals, equipment status summary and overdue preview.
- Equipment registration, category/tag validation, search, filters, sorting, retirement and servicing.
- Borrower registration, ID/email/mobile validation, search, mobile editing and deletion when no active loans exist.
- Loan issuance with borrower/equipment/date checks, borrower limits and category restrictions.
- Return processing with usage, late and damage charges, deposit deduction and refund/amount-due calculation.
- Immediate partial or full payment at the return desk; the payment field appears only when the return produces a positive amount due.
- Later partial/full payments from the Loans table. The Payment column appears after Actions and is available only for returned loans with a positive outstanding settlement.
- Overdue monitoring, service-due workflow, receipts, reports and clipboard report summary.
- Sample-data reset with confirmation.

## 4. Payment and settlement model

The application stores `charges`, `amountPaid` and `settlement` separately:

- `charges`: assessed usage, late and damage charges before deposit deduction.
- `amountPaid`: cumulative payments received against the loan.
- `settlement`: remaining amount; positive means owed, zero means settled, negative means refund due.

An immediate payment reduces the positive amount due. A later payment reduces both the loan settlement and the borrower's unpaid balance. Refunds do not display payment controls. Payments cannot be negative, zero, or exceed the outstanding amount.

## 5. Project structure

```text
00077196_ITEC245_TechLend/
├── index.html
├── README.md
├── css/
│   ├── styles.css
│   └── media.css
├── js/
│   ├── config.js
│   ├── models.js
│   ├── storage.js
│   ├── validation.js
│   ├── ui.js
│   ├── receipts.js
│   └── app.js
├── assets/images/             # Local navigation icons; no Font Awesome CDN
└── docs/
    ├── 00077196_TechLend_Presentation.pdf
    ├── 00077196_TechLend_REPORT.pdf
```

Scripts load in dependency order: configuration → models → storage → validation → UI → receipts → application startup.

## 6. Browser storage

- `localStorage`: equipment, borrowers and loans; JSON data is parsed with error handling and model objects are rehydrated after loading.
- `sessionStorage`: current section, search terms and filters for the current tab session.
- Cookie: non-sensitive light/dark display preference with a 30-day expiry.
- No passwords or authentication credentials are stored.

## 7. Important files

| File            | Responsibility                                                                                 |
| --------------- | ---------------------------------------------------------------------------------------------- |
| `config.js`     | Personalised parameters and business-rule constants.                                           |
| `models.js`     | Equipment hierarchy, Borrower and Loan classes, fee calculations and payment/settlement logic. |
| `storage.js`    | Sample data, safe JSON loading/saving, class hydration and browser preferences.                |
| `validation.js` | Regex patterns and borrower/equipment/loan form validation helpers.                            |
| `ui.js`         | Feedback, navigation, DOM rendering, dashboard, reports and return preview.                    |
| `receipts.js`   | Clipboard receipt creation for completed loans.                                                |
| `app.js`        | Application state, event handlers, issue/return/payment workflows and initialization.          |
| `index.html`    | Application structure and accessible forms/dialogs.                                            |
| `css/`          | Shared styling and responsive layout.                                                          |

## 9. Known limitations

- This is a client-side coursework prototype, not a secure multi-user production system. Anyone with access to the browser profile can inspect or alter local data.
- It has no server-side authentication, role enforcement, audit trail, remote backup or database synchronization.
- Clipboard operations depend on browser permissions and a secure context (localhost is generally treated as secure).
- The sample borrower records are fictional.
- The loan reference counter is generated in memory from loaded loan references; a production system should allocate references centrally.
- Borrower editing currently supports mobile-number changes; other fields can be extended.

## Repository

Git remote recorded in the supplied repository: https://github.com/sylvester196/00077196_ITEC245_TechLend.git

## 10. Sources and acknowledgements

The interface icons are stored locally in `assets/images/`, but they were sourced from Font Awesome.
