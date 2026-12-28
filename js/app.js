/* Application startup and event wiring */
// const $ = selector => document.querySelector(selector);
// Application state
const state = { equipment: [], borrowers: [], loans: [], equipmentSort: "assetTag", equipmentDirection: 1 };

// Produce today's date
const today = () => toISODate(new Date());

// The theme controller uses this when its method is registered as an event callback.
class ThemeController {
  constructor(button) {
    this.button = button;
  }
  apply(theme) {
    const isDark = theme === "dark";
    document.body.classList.toggle("theme-dark", isDark);
    this.button.setAttribute("aria-pressed", String(isDark));
  }
  toggle() {
    const nextTheme = document.body.classList.contains("theme-dark")
      ? "light"
      : "dark";
    this.apply(nextTheme);
    setDisplayCookie(nextTheme);
  }
}

// Save and refresh interface
function refresh() {
  const saved = saveAll(); renderAll();
  return saved;
}

// find active loans for the borrower
function activeLoansFor(borrowerId) {
  return state.loans.filter(loan => {
    const matchesBorrower = loan.borrowerId === borrowerId;
    const isActive = ["Active", "Overdue"].includes(loan.status);

    return matchesBorrower && isActive;
  });
}

// Checks if the borrower is blocked **-BR5-**
function isBorrowerBlocked(borrower) {
  const exceedsBalance = borrower.unpaidBalance > CONFIG.borrowerBalanceLimit;

  const hasOverdueLoan = activeLoansFor(borrower.id).some(loan => {
    return loan.daysOverdue() > 0;
  });
  return exceedsBalance || hasOverdueLoan;
}

// Issues a new loan; validates **-BR2-BR6-**
function issueLoan(event) {
  event.preventDefault();

  const borrower = state.borrowers.find(b => b.id === $("#loanBorrower").value);
  const item = state.equipment.find(e => e.assetTag === $("#loanAsset").value);

  const loanDate = $("#loanDate").value, dueDate = $("#dueDate").value;

  // Validation conditions
  const validBorrower = borrower !== undefined;
  const validItem = item !== undefined;
  const validLoanDate = loanDate !== "";
  const validDueDate = dueDate !== "" && dueDate > loanDate;

  // Validation rules
  const rules = [
    { id: "loanBorrower", valid: validBorrower, message: "Select a registered borrower." },
    { id: "loanAsset", valid: validItem, message: "Select available equipment." },
    { id: "loanDate", valid: validLoanDate, message: "Enter the loan date." },
    { id: "dueDate", valid: validDueDate, message: "Due date must be after the loan date." }
  ];

  // change checks to rules
  if (!validateFields($("#loanForm"), rules)) return;

  // Determine maximum loan period by student or staff
  const maxDays = borrower.type === "Student" ? CONFIG.studentMaxLoanDays : CONFIG.staffMaxLoanDays;

  const startDate = new Date(`${loanDate}T00:00:00`);
  const endDate = new Date(`${dueDate}T00:00:00`);
  const length = (endDate - startDate) / 86400000;

  if (length > maxDays) {
    addFieldError($("#dueDate"), `Maximum loan period for ${borrower.type.toLowerCase()} borrowers is ${maxDays} days.`);

    $("#dueDate").focus();
    return;
  }

  // Borrower restrictions check
  if (isBorrowerBlocked(borrower)) {
    showFeedback("Loan refused: borrower has an overdue loan or an unpaid balance above TT$100.00.", "error");
    return;
  }
  const activeCount = activeLoansFor(borrower.id).length;

  // Loan limit for borrower
  if (activeCount >= borrower.activeLoanLimit) {
    showFeedback(
      `Loan refused: ${borrower.type.toLowerCase()} limit is ${borrower.activeLoanLimit} active loans.`,
      "error"
    );
    return;
  }

  // Equipment eligibility
  if (!item.canBeBorrowedBy(borrower)) {
    showFeedback("Loan refused: this equipment category is not permitted for this borrower, or the item is unavailable.", "error");
    return;
  }

  // Create new loan
  const loanData = {
    reference: createLoanReference(),
    assetTag: item.assetTag,
    borrowerId: borrower.id,
    loanDate: loanDate,
    dueDate: dueDate,
    depositHeld: item.depositAmount(),
    status: "Active"
  };

  const loan = new Loan(loanData);

  state.loans.push(loan);
  item.setStatus("On Loan");

  $("#loanForm").reset();
  $("#loanDate").value = today();

  const saved = refresh();

  if (saved) {
    showFeedback(
      `Loan ${loan.reference} issued. Deposit held: ${money(loan.depositHeld)}.`
    );
  }
}

// Coordinates a return: delegates charges/payment to Loan, updates Equipment and persists the result.
function returnLoan(reference, condition, paymentAmount = 0) {
  if (!["Good", "Fair", "Damaged"].includes(condition)) {
    throw new Error("Choose Good, Fair or Damaged as the return condition.");
  }

  const loan = state.loans.find(l => l.reference === reference);

  const validLoan = loan && ["Active", "Overdue"].includes(loan.status);

  if (!validLoan) {
    throw new Error("The selected active loan could not be found.");
  }

  const item = state.equipment.find(e => e.assetTag === loan.assetTag);
  const borrower = state.borrowers.find(b => b.id === loan.borrowerId);

  if (!item || !borrower) {
    throw new Error("Loan data is incomplete. Check the equipment and borrower records.");
  }

  // Calculate and complete return
  const result = loan.settleReturn(item, borrower, condition, new Date(), paymentAmount);

  item.condition = condition;
  item.recordCompletedLoan();
  const serviceDue = item.completedLoans % CONFIG.serviceInterval === 0;

  // Update equipment status
  if (condition === "Damaged") {
    item.setStatus("Under Maintenance");
  } else if (serviceDue) {
    item.setStatus("Service Due");
  } else {
    item.setStatus("Available");
  }

  const saved = refresh();

  const resultType = result.settlement < 0 ? "Refund" : "Amount due";
  const amount = money(Math.abs(result.settlement));

  if (saved) {
    const paymentNote = result.amountPaid > 0 ? ` Payment received: ${money(result.amountPaid)}.` : "";
    showFeedback(`Return completed. ${resultType}: ${amount}.${paymentNote}`);
  }
}

// Borrower register; Handles valid borrower registration and appends a new Borrower instance.
function onBorrowerSubmit(event) {
  event.preventDefault();

  if (!validateBorrowerForm()) return;

  const borrowerData = {
    id: $("#borrowerId").value.trim(),
    name: $("#borrowerName").value.trim(),
    type: $("#borrowerType").value,
    email: $("#borrowerEmail").value.trim(),
    mobile: $("#borrowerMobile").value.trim()
  };

  const borrower = new Borrower(borrowerData);

  state.borrowers.push(borrower);
  $("#borrowerForm").reset();

  const saved = refresh();

  if (saved) { showFeedback(`${borrower.name} registered successfully.`); }
}

// Equipment register; Handles equipment registration and creates the category-specific subclass instance.
function onEquipmentSubmit(event) {
  event.preventDefault();
  if (!validateEquipmentForm()) return;

  const data = {
    assetTag: $("#assetTag").value.trim(),
    name: $("#equipmentName").value.trim(),
    category: $("#equipmentCategory").value,
    replacementValue: Number($("#replacementValue").value),
    condition: $("#equipmentCondition").value
  };

  const item = hydrateEquipment(data);

  state.equipment.push(item);
  $("#equipmentForm").reset();

  const saved = refresh();
  if (saved) { showFeedback(`${item.assetTag} added to the equipment register.`); }
}

// Equipment actions; Handles service/retire buttons through one listener on the Equipment table.
function delegatedEquipmentAction(event) {
  const button = event.target.closest("button[data-action]");
  if (!button) return;

  const item = state.equipment.find(e => e.assetTag === button.dataset.id);
  if (!item) return;

  try {
    if (button.dataset.action === "service") {
      item.markServiced();
      const saved = refresh();
      if (saved) { showFeedback(`${item.assetTag} marked as serviced and Available.`); }
    }

    if (button.dataset.action === "retire") {
      if (!confirm(`Retire ${item.assetTag}?`)) return;
      item.setStatus("Retired");
      const saved = refresh();
      if (saved) { showFeedback(`${item.assetTag} retired.`); }
    }
  } catch (error) { showFeedback(error.message, "error"); }
}

// Borrower actions; Handles borrower edit/delete buttons; deletion is blocked while active loans exist.
function delegatedBorrowerAction(event) {
  const button = event.target.closest("button[data-action]");
  if (!button) return;

  const borrower = state.borrowers.find(b => b.id === button.dataset.id);
  if (!borrower) return;

  // Delete borrower
  if (button.dataset.action === "delete-borrower") {
    const hasActiveLoans = activeLoansFor(borrower.id).length > 0;

    if (hasActiveLoans) {
      showFeedback(
        "A borrower with an active loan cannot be deleted.",
        "error"
      );
      return;
    }

    if (confirm(`Delete borrower ${borrower.name}?`)) {
      state.borrowers = state.borrowers.filter(b => b.id !== borrower.id);

      const saved = refresh();
      if (saved) { showFeedback("Borrower deleted."); }
    }
  }

  // Edit borrower mobile number
  if (button.dataset.action === "edit-mobile") {
    const mobile = prompt(
      "Enter the new mobile number (868-123-4567):",
      borrower.mobile
    );

    if (mobile === null) {
      return;
    }

    const validMobile = PATTERNS.mobile.test(mobile.trim());

    if (!validMobile) {
      showFeedback(
        "Mobile number must use 868-123-4567 format.",
        "error"
      );
      return;
    }

    borrower.mobile = mobile.trim();
    const saved = refresh();
    if (saved) { showFeedback("Borrower mobile number updated."); }
  }
}

// Records a partial or full payment against a returned loan's outstanding settlement.
function payLoanSettlement(reference, paymentAmount) {
  const loan = state.loans.find(item => item.reference === reference);
  const borrower = loan && state.borrowers.find(item => item.id === loan.borrowerId);

  if (!loan || !borrower) {
    throw new Error("The loan or linked borrower could not be found.");
  }
  const result = loan.recordPayment(borrower, paymentAmount);
  const saved = refresh();

  if (saved) {
    const message = result.remaining > 0
      ? `Payment received: ${money(result.amountPaid)}. Remaining settlement: ${money(result.remaining)}.`
      : `Payment received: ${money(result.amountPaid)}. Settlement fully paid.`;
    showFeedback(message);
  }
}

// Handles Return, Copy Receipt and settlement-payment actions through event delegation.
function delegatedLoanAction(event) {
  const button = event.target.closest("button[data-action]");
  if (!button) return;

  // Receipt copying F9
  if (button.dataset.action === "copy-receipt") {
    copyLoanReceipt(button.dataset.id);
    return;
  }

  // Collect a payment against an already-returned loan.
  if (button.dataset.action === "pay-settlement") {
    const paymentInput = button.parentElement.querySelector("input[data-payment-input]");
    try {
      payLoanSettlement(button.dataset.id, paymentInput?.value);
    } catch (error) {
      showFeedback(error.message, "error");
    }
    return;
  }

  // Handle loan returns
  if (button.dataset.action !== "return-loan") return;

  const loan = state.loans.find(l => l.reference === button.dataset.id);
  if (!loan) return;

  $("#returnLoanRef").value = loan.reference;
  $("#returnLoanInfo").textContent = `${loan.reference} · ${loan.assetTag} · Due ${loan.dueDate}`;
  $("#returnCondition").value = "Good";
  $("#returnPayment").value = "";
  previewReturn(loan);
  $("#returnDialog").showModal();
}

// Replaces all records only after confirmation, clears temporary filters, then saves/renders.
function resetSampleData() {
  const confirmed = confirm(
    "Replace all equipment, borrower and loan records with the original sample data?"
  );
  if (!confirmed) return;
  state.equipment = SAMPLE_EQUIPMENT.map(hydrateEquipment);
  state.borrowers = SAMPLE_BORROWERS.map(item => new Borrower(item));
  state.loans = [];
  ["equipmentSearch", "equipmentCategoryFilter", "equipmentStatusFilter",
    "borrowerSearch", "loanStatusFilter"].forEach(id => {
      document.getElementById(id).value = "";
      setSessionPreference(id, "");
    });
  const saved = refresh();
  if (saved) {
    showFeedback("Sample data restored. All previous records were replaced.");
  }
}

// Initialise the application - Startup sequence: load/hydrate data, restore preferences, wire events and render the interface.
function initialise() {
  try {
    loadData();
    // Verify restored equipment objects
    for (let index = 0; index < state.equipment.length; index += 1) {
      const item = state.equipment[index];

      if (!(item instanceof Equipment)) {
        throw new Error("Equipment data could not be restored.");
      }
    }

    // Display current date
    const dateFormat = new Intl.DateTimeFormat("en-TT", {
      dateStyle: "medium"
    });

    $("#todayLabel").textContent = dateFormat.format(new Date());
    $("#loanDate").value = today();

    // Restore display preferences
    const theme = getDisplayCookie();
    const themeController = new ThemeController($("#themeButton"));
    themeController.apply(theme);

    const lastSection = getSessionPreference("techlendSection", "dashboard");

    // Restore searches and filters for this tab session.
    const sessionFields = [
      ["equipmentSearch", "equipmentSearch"],
      ["equipmentCategoryFilter", "equipmentCategoryFilter"],
      ["equipmentStatusFilter", "equipmentStatusFilter"],
      ["borrowerSearch", "borrowerSearch"],
      ["loanStatusFilter", "loanStatusFilter"]
    ];
    sessionFields.forEach(([elementId, storageKey]) => {
      document.getElementById(elementId).value =
        getSessionPreference(storageKey, "");
    });

    // Navigation
    $("#mainNav").addEventListener("click", event => {
      const button = event.target.closest("[data-section]");

      if (button) {
        showSection(button.dataset.section);
      }
    });

    // Reset sample data
    $("#resetDataButton").addEventListener("click", resetSampleData);

    // Form submissions
    $("#equipmentForm").addEventListener("submit", onEquipmentSubmit);
    $("#borrowerForm").addEventListener("submit", onBorrowerSubmit);
    $("#loanForm").addEventListener("submit", issueLoan);

    // Table actions
    $("#equipmentTable").addEventListener("click", delegatedEquipmentAction);
    $("#borrowerTable").addEventListener("click", delegatedBorrowerAction);
    $("#loanTable").addEventListener("click", delegatedLoanAction);

    // Equipment, borrower and loan filters are remembered for this tab session.
    const filterSettings = [
      ["equipmentSearch", "input", renderEquipment],
      ["equipmentCategoryFilter", "change", renderEquipment],
      ["equipmentStatusFilter", "change", renderEquipment],
      ["borrowerSearch", "input", renderBorrowers],
      ["loanStatusFilter", "change", renderLoans],
      ["loanBalanceSort", "change", renderLoans]
    ];

    filterSettings.forEach(([id, eventName, renderFunction]) => {
      document.getElementById(id).addEventListener(eventName, event => {
        setSessionPreference(id, event.target.value);
        renderFunction();
      });
    });

    // Validate when category changes
    $("#equipmentCategory").addEventListener("change", () => {
      if ($("#assetTag").value) {
        validateEquipmentForm();
      }
    });

    // Validate when borrower type changes
    $("#borrowerType").addEventListener("change", () => {
      if ($("#borrowerId").value) {
        validateBorrowerForm();
      }
    });
    // Equipment sorting; positive or negative direction (1 or -1)
    document.querySelectorAll(".sort-button").forEach(button => {
      button.addEventListener("click", () => {
        const key = button.dataset.sort;

        if (state.equipmentSort === key) {
          state.equipmentDirection = -state.equipmentDirection;
        } else {
          state.equipmentDirection = 1;
        }
        state.equipmentSort = key;

        renderEquipment();
      });
    });

    // Navigate to loan issuance
    $("#goIssueButton").addEventListener("click", () => {
      showSection("loans");
      $("#loanBorrower").focus();
    });

    // Theme toggle
    // bind() preserves the ThemeController instance as the method's this value.
    $("#themeButton").addEventListener(
      "click",
      themeController.toggle.bind(themeController)
    );

    // Update return preview when condition or proposed payment changes.
    $("#returnPayment").addEventListener("input", () => {
      const loan = state.loans.find(item => item.reference === $("#returnLoanRef").value);
      if (loan) previewReturn(loan);
    });
    $("#returnCondition").addEventListener("change", () => {
      const reference = $("#returnLoanRef").value;
      const loan = state.loans.find(l => l.reference === reference);

      if (loan) {
        previewReturn(loan);
      }
    });

    // Close return dialog
    $("#closeReturnDialog").addEventListener("click", () => {
      $("#returnDialog").close();
    });

    // Submit equipment return
    $("#returnForm").addEventListener("submit", event => {
      event.preventDefault();

      try {
        returnLoan(
          $("#returnLoanRef").value,
          $("#returnCondition").value,
          $("#returnPayment").value || 0
        );

        $("#returnDialog").close();

      } catch (error) {
        showFeedback(error.message, "error");
      }
    });

    // Copy report summary
    $("#copyReportButton").addEventListener("click", async () => {
      const unpaid = state.borrowers.reduce((sum, borrower) => {
        return sum + borrower.unpaidBalance;
      }, 0);

      const text =
        `TechLend report\n` +
        `Equipment: ${state.equipment.length}\n` +
        `Borrowers: ${state.borrowers.length}\n` +
        `Loans: ${state.loans.length}\n` +
        `Unpaid balances: ${money(unpaid)}`;

      try {
        await navigator.clipboard.writeText(text);

        showFeedback("Report summary copied to clipboard.");

      } catch (error) {
        showFeedback(
          "Clipboard access is unavailable. You can still read the report on screen.",
          "error"
        );
      }
    });

    // Initial rendering
    renderAll();
    showSection(lastSection);

    // Refresh information every minute (60 secs)
    window.setInterval(() => {
      renderLoans();
      renderDashboard();
    }, 60000);
  } catch (error) {
    showFeedback(
      "TechLend could not start safely. Try resetting the sample data or clearing damaged browser storage.",
      "error"
    );

    console.error("Startup error:", error);
  }
}

// Start application when HTML has loaded
document.addEventListener("DOMContentLoaded", initialise);