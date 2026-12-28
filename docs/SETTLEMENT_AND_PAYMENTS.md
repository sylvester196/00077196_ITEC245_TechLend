# Settlement and payment workflow

## 1. Financial values

Each `Loan` stores three distinct financial values:

| Property     | Meaning                                                                                                  |
| ------------ | -------------------------------------------------------------------------------------------------------- |
| `charges`    | Total assessed usage, late and damage charges before deposit deduction.                                  |
| `amountPaid` | Cumulative payments received against the loan.                                                           |
| `settlement` | Outstanding amount after deposit and payments. Positive = amount due; zero = settled; negative = refund. |

The return calculation is:

```text
grossSettlement = usageFee + lateFee + damageCharge - depositHeld
settlement = grossSettlement - paymentReceivedNow
```

A positive remaining settlement is added to the borrower's `unpaidBalance`. A negative settlement represents a refund and does not show payment controls.

## 2. Payment during return

1. The officer selects Return in the Loans table.
2. `delegatedLoanAction()` opens the return dialog and calls `previewReturn()`.
3. `previewReturn()` calculates usage, late and damage charges and deducts the deposit.
4. `#returnPaymentField` is displayed only when the gross settlement is greater than zero. For a refund or zero balance, the field is hidden and cleared.
5. The payment input's maximum is set to the amount due. The preview displays the proposed payment and remaining amount.
6. On confirmation, `returnLoan()` passes the payment to `Loan.settleReturn()`.
7. `settleReturn()` validates the payment, records the charges/payment/remaining settlement, marks the loan Returned and adds only the remaining amount due to the borrower's unpaid balance.
8. `refresh()` saves and redraws the interface.

## 3. Payment after return

1. The Loans table displays Settlement and Actions columns, followed by Payment.
2. For a returned loan with `settlement > 0`, the Payment cell displays a numeric input and Pay button.
3. `delegatedLoanAction()` handles the Pay button and calls `payLoanSettlement()`.
4. `Loan.recordPayment()` rejects a non-positive or excessive payment, increments `amountPaid`, reduces `settlement` to a minimum of zero and reduces the borrower's `unpaidBalance` by the same amount.
5. `refresh()` saves and redraws the table. When settlement reaches zero, the input and Pay button are replaced by the Paid status text.

## 4. Worked example

A return produces TT$100.00 after charges and deposit. The officer receives TT$40.00 immediately:

- `charges` and deposit remain recorded as assessed.
- `amountPaid` becomes TT$40.00.
- `settlement` becomes TT$60.00.
- The borrower's unpaid balance increases by TT$60.00.

The borrower later pays TT$20.00:

- `amountPaid` becomes TT$60.00.
- `settlement` becomes TT$40.00.
- The borrower's unpaid balance decreases by TT$20.00.

A final TT$40.00 payment brings `settlement` to TT$0.00 and removes the payment input.

## 5. Validation and edge cases

- Blank return-time payment is treated as zero.
- Payment must be a finite, non-negative amount at return; a later payment must be greater than zero.
- Payment cannot exceed the positive amount due/outstanding.
- A refund or zero settlement cannot accept a payment.
- A payment is not accepted for an active loan through the later-payment column.
- Monetary values are rounded to two decimal places.
- `amountPaid` is cumulative across return-time and later payments.

## 6. Related implementation

- `js/models.js`: `Loan.settleReturn()` and `Loan.recordPayment()`.
- `js/ui.js`: `renderLoans()` and `previewReturn()`.
- `js/app.js`: `returnLoan()`, `payLoanSettlement()` and `delegatedLoanAction()`.
- `index.html`: return payment input and Loans table Payment heading.
- `css/styles.css` and `css/media.css`: payment controls and responsive layout.
