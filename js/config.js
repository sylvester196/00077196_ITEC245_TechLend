/* Note: last digit of ID is 6 */
"use strict";
const CONFIG = Object.freeze({
  studentMaxLoanDays: 5,       // P1
  lateFeePerDay: 20,           // P2 (TTD)
  serviceInterval: 6,          // P3 completed loans
  cameraFeePerDay: 30,         // P4 (TTD)
  staffMaxLoanDays: 14,
  borrowerBalanceLimit: 100,
  lateFeeCapRate: 0.50,
  depositRate: 0.10,
  damageChargeRate: 0.20
});