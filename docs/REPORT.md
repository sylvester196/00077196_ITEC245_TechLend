# TechLend Technical Report – Completion Template

## 1. Project title

TechLend – Campus Equipment Lending System

## 2. Problem statement

The Equipment Desk uses paper records and a shared spreadsheet. This makes it difficult to detect overdue loans, record damage consistently, check availability and calculate borrower balances. TechLend provides a browser-based desk application to manage equipment, borrowers, loans, returns and maintenance.

## 3. Project objectives

-

## 4. Intended users

The primary user is the Equipment Desk Officer. Borrowers do not operate the system.

## 5. Functional requirements

Map F1–F8 to BR1–BR12. Include a traceability table with columns: Feature, Business rule(s), Implementation file/function, Test evidence.

## 6. Non-functional requirements

Discuss usability, accessibility, responsiveness, reliability, maintainability and client-side security limitations.

## 7. Application features

Insert your own screenshots of Dashboard, Equipment, Borrowers, Loans, Return settlement, Maintenance and Reports. Explain each screenshot.

## 8. System design and application structure

Explain the role of each file. Add a class diagram showing Equipment → Laptop, Camera and Projector; Loan; Borrower.

## 9. JavaScript classes and objects

Explain constructors, `extends`, `super()`, overridden methods, private fields, getters, and `Object.getPrototypeOf(cameraInstance)`. Capture a DevTools screenshot proving the Camera prototype chain reaches Equipment.prototype.

## 10. Important functions and business rules

Explain business-rule functions and calculations. The closure is `createLoanReference`; its private counter is retained between calls. Explain why `bind`, `call` or `apply` is needed if you add it to an event callback; this starter uses delegated arrow/function callbacks and does not yet demonstrate an explicit binding call. Add a real `bind()` use before claiming Module 2.7 is complete.

## 11. DOM manipulation and event handling

Explain selectors, `textContent`, `createElement`, `classList`, event listeners, `preventDefault()` and delegated table actions.

## 12. Form validation and regular expressions

Document:

- Student ID: `/^[0-9]{8}$/`
- Staff ID: `/^STF-[0-9]{4}$/`
- Mobile: `/^868-[0-9]{3}-[0-9]{4}$/`
- Asset tag: category-specific `LAP-`, `CAM-` or `PRJ-` followed by four digits.
  Explain `trim()`, email `checkValidity()`, uniqueness checks and focus on the first invalid field.

## 13. Browser storage

Explain localStorage for long-lived records, sessionStorage for temporary navigation state, and the 30-day cookie for a non-sensitive display preference.

## 14. Browser API

Explain the Clipboard API report-summary action and the Timer API interval that refreshes overdue indicators every minute. Include browser permission/secure-context limitations where relevant.

## 15. Testing and debugging evidence

| Test ID | Input/action                                  | Expected result                        | Actual result      | Pass/Fail | Screenshot |
| ------- | --------------------------------------------- | -------------------------------------- | ------------------ | --------- | ---------- |
| BR1     | Add LAP-1234 as Laptop                        | Accepted                               | Completed; Success | Pending   |            |
| BR2     | Student selects projector                     | Refused                                | Completed; Success | Pending   |            |
| BR3     | Student requests 6 days                       | Refused                                | Completed; Success | Pending   |            |
| BR4     | Student attempts third active loan            | Refused                                | Completed; Success | Pending   |            |
| BR5     | Borrower has overdue loan or balance > TT$100 | Refused                                | Completed; Success | Pending   |            |
| BR6     | Select item not Available                     | Refused                                | Completed; Success | Pending   |            |
| BR7     | Camera loan by student                        | TT$30 per day                          | Completed; Success | Pending   |            |
| BR8     | Camera/projector loan                         | 10% deposit                            | Completed; Success | Pending   |            |
| BR9     | Late return                                   | TT$20 per day, capped at 50% value     | Completed; Success | Pending   |            |
| BR10    | Return as Damaged                             | 20% charge and maintenance status      | Completed; Success | Pending   |            |
| BR11    | Return settlement                             | Charges minus deposit; balance updated | Completed; Success | Pending   |            |
| BR12    | Sixth completed loan                          | Service Due                            | Completed; Success | Pending   |            |

### Defect log

Record at least three defects that you personally reproduce and fix.

| Defect | What went wrong                                                                      | DevTools evidence and cause                                                                                                                                                          | Fix                                                                                                 | Git commit            |
| ------ | ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------- | --------------------- |
| 1      | TechLend failed during startup because loan records were not restored correctly.     | Console displayed `TypeError: Cannot read properties of undefined (reading 'id')`. A missing `return` statement in the `storage.js` `.map()` callback caused undefined loan entries. | Added `return new Loan(item);` to restore loan instances correctly. The startup error was resolved. | N/a                   |
| 2      | The WebSocket connection failed while running TechLend through VS Code Live Server.  | Console displayed `WebSocket connection failed: Page entered Back-Forward Cache`. The browser interrupted the connection used for automatic page refreshing.                         | Refreshed the browser page, restoring the connection.                                               | N/A (no code changes) |
| 3      | Browser tracking prevention restricted access to the external Font Awesome resource. | Console displayed `Tracking Prevention blocked access to storage` for the Font Awesome CDN stylesheet.                                                                               | Removed the external CDN link from `index.html` and stored the required icons locally.              | N/a                   |

## 16. Known limitations and future improvements

Discuss the client-side-only architecture, reference-counter persistence, reset workflow, extended borrower editing and possible server-side access control/audit trail.

## Competency location table

Update line numbers after final edits.

| Competency                         | File                                  | Function/class                                                | Feature        |
| ---------------------------------- | ------------------------------------- | ------------------------------------------------------------- | -------------- |
| let/const and data types           | js/app.js, js/models.js               | state, classes                                                | F1–F8          |
| operators and business logic       | js/app.js, js/models.js               | isBorrowerBlocked(), Loan                                     | F3–F4          |
| if/else and switch                 | js/models.js                          | category methods / add switch in final version                | BR2, BR7       |
| loops                              | js/app.js                             | initialise()                                                  | startup check  |
| arrays of objects                  | js/storage.js                         | sample data                                                   | F1–F3          |
| bracket notation                   | js/ui.js                              | dynamic sort field to add in final version                    | F5             |
| reusable functions                 | js/models.js                          | Loan methods                                                  | F3–F4          |
| default parameter                  | js/models.js                          | daysOverdue(asOf = new Date())                                | F6             |
| arrow callback                     | js/ui.js                              | filter/map/reduce callbacks                                   | F5, F8         |
| function expression                | js/ui.js                              | `$`                                                           | DOM selection  |
| callback accepted by own function  | js/app.js                             | add a reusable callback-based helper before claiming complete | F1–F8          |
| map/filter/find/reduce/sort        | js/ui.js                              | list/report rendering                                         | F5, F8         |
| closure                            | js/models.js                          | createLoanReference()                                         | F3             |
| bind/call/apply                    | Add and document an explicit real use | To complete                                                   | Event handling |
| classes and inheritance            | js/models.js                          | Equipment, Laptop, Camera, Projector                          | F2–F3          |
| encapsulation                      | js/models.js                          | #status, #completedLoans                                      | F2, F7         |
| prototype chain                    | js/models.js                          | hydrateEquipment()                                            | reload         |
| DOM selectors and updates          | js/ui.js                              | render functions                                              | F1–F8          |
| event delegation                   | js/app.js                             | delegated\*Action()                                           | F1, F2, F4     |
| regular expressions                | js/validation.js                      | PATTERNS                                                      | F1–F3          |
| localStorage/sessionStorage/cookie | js/storage.js                         | loadData(), saveAll(), preferences                            | persistence    |
| browser APIs                       | js/app.js                             | setInterval(), clipboard.writeText()                          | F6, F9         |
| error handling                     | js/storage.js, js/app.js              | try/catch                                                     | reliability    |
