/* DOM rendering, navigation and delegated actions */
const $ = selector => document.querySelector(selector); // $ used to improve readability and shorten code; sql concept
const money = value => `TT$${Number(value || 0).toFixed(2)}`; // TTD formating (2 dp)
const safeText = value => String(value ?? ""); // Initial validation for values (convert to string if not empty)

// Displays feedback message to officer
function showFeedback(message, type = "success") {
  const box = document.getElementById("feedback");
  if (!box) {
    // Keep an unexpected markup problem visible during development.
    console.error("TechLend feedback region is missing:", message);
    return;
  }

  box.textContent = String(message);
  box.className = `feedback feedback-banner ${type}`;
  box.hidden = false;
  box.setAttribute("role", type === "error" ? "alert" : "status");
}

// Displays the selected page section
function showSection(section) {
  const pages = document.querySelectorAll(".page-section");
  const buttons = document.querySelectorAll(".nav-link");

  pages.forEach(page => {
    page.hidden = page.id !== `${section}Section`;
  });

  buttons.forEach(button => {
    const isActive = button.dataset.section === section;
    button.classList.toggle("active", isActive);
  });

  setSessionPreference("techlendSection", section);
}

// Create status pill; Creates a text-labelled status badge; colour supplements
function statusPill(status) {
  let cls = "";

  if (status === "Available" || status === "Returned") {
    cls = "pill-success";
  } else if (status === "Overdue" || status === "Under Maintenance") {
    cls = "pill-danger";
  } else if (status === "Service Due") {
    cls = "pill-warning";
  }

  const pill = document.createElement("span");
  pill.className = `pill ${cls}`;
  pill.textContent = status;

  return pill;
}

// Adds cell to the table row
function addCell(row, value) {
  const cell = document.createElement("td");

  if (value instanceof Node) {
    cell.append(value);
  } else {
    cell.textContent = safeText(value);
  }

  row.append(cell);
  return cell;
}

// Creates an action button
function actionButton(label, action, id, danger = false) {
  const button = document.createElement("button");

  button.type = "button";
  // ???
  button.className = danger ? "small-button danger" : "small-button";
  button.textContent = label;
  button.dataset.action = action;
  button.dataset.id = id;

  return button;
}

// Higher-order renderer: invokes the caller-supplied callback once per item or shows an empty state.
function renderDashboardList(container, items, renderItem, emptyMessage) {
  container.replaceChildren();
  if (items.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-state";
    empty.textContent = emptyMessage;
    container.append(empty);
    return;
  }
  items.forEach(item => renderItem(item, container));
}

const compareLoansByDueDate = function (firstLoan, secondLoan) {
  return firstLoan.dueDate.localeCompare(secondLoan.dueDate);
};

// Rendering the equipment table
// Filters and sorts the equipment array, then builds the Equipment table rows and actions.
function renderEquipment() {
  const body = $("#equipmentTable"); body.replaceChildren();

  const search = ($("#equipmentSearch").value || "").toLowerCase();
  const category = $("#equipmentCategoryFilter").value, status = $("#equipmentStatusFilter").value;

  const sortKey = state.equipmentSort || "assetTag", direction = state.equipmentDirection || 1;

  // Filtering the equipment
  const filtered = state.equipment.filter(item => {
    const matchesSearch = `${item.assetTag} ${item.name}`.toLowerCase().includes(search);
    const matchesCategory = !category || item.category === category;
    const matchesStatus = !status || item.status === status;

    return matchesSearch && matchesCategory && matchesStatus;
  });

  // Sorting the equipment
  filtered.sort((a, b) => {
    const comparison = String(a[sortKey]).localeCompare(String(b[sortKey]));
    return comparison * direction;
  });

  // Display all equipment by row
  filtered.forEach(item => {
    // Retrieve row then add data cells for each iteration/equipment
    const row = document.createElement("tr");
    addCell(row, item.assetTag); addCell(row, item.name); addCell(row, item.category);
    addCell(row, money(item.replacementValue)); addCell(row, statusPill(item.status)); addCell(row, item.completedLoans);

    const actions = document.createElement("div");
    actions.className = "row-actions";

    const needsService = ["Under Maintenance", "Service Due"].includes(item.status);
    if (needsService) {
      actions.append(actionButton("Mark serviced", "service", item.assetTag));
    }

    if (item.status === "Available") {
      actions.append(actionButton("Retire", "retire", item.assetTag, true));
    }

    addCell(row, actions); body.append(row);
  });

  $("#equipmentEmpty").hidden = filtered.length > 0;
}

// Rendering the borrowers table; Searches borrower records and renders contact/balance details with edit/delete actions.
function renderBorrowers() {
  const body = $("#borrowerTable"); body.replaceChildren();

  const search = ($("#borrowerSearch").value || "").toLowerCase();

  const list = state.borrowers.filter(borrower => {
    const details = `${borrower.id} ${borrower.name} ${borrower.email}`.toLowerCase();

    return details.includes(search);
  });

  list.forEach(borrower => {
    const row = document.createElement("tr");

    addCell(row, borrower.id); addCell(row, borrower.name);
    addCell(row, borrower.type); addCell(row, borrower.email);
    addCell(row, borrower.mobile); addCell(row, money(borrower.unpaidBalance));

    const actions = document.createElement("div");
    actions.className = "row-actions";

    actions.append(actionButton("Edit mobile", "edit-mobile", borrower.id));

    const hasActiveLoan = state.loans.some(loan => {
      return loan.borrowerId === borrower.id &&
        ["Active", "Overdue"].includes(loan.status);
    });

    if (!hasActiveLoan) { actions.append(actionButton("Delete", "delete-borrower", borrower.id, true)); }

    addCell(row, actions);
    body.append(row);
  });

  $("#borrowerEmpty").hidden = list.length > 0;
}

// Populate the loan dropdowns; rebuilds borrower and Available-equipment dropdowns and preserves valid selections
function renderLoanOptions() {
  const borrowerSelect = $("#loanBorrower"), assetSelect = $("#loanAsset");
  const oldBorrower = borrowerSelect.value, oldAsset = assetSelect.value;

  borrowerSelect.replaceChildren(new Option("Choose borrower", ""));
  assetSelect.replaceChildren(new Option("Choose equipment", ""));

  // Add borrowers
  state.borrowers.forEach(b => {
    const option = new Option(`${b.name} (${b.id})`, b.id);
    borrowerSelect.add(option);
  });

  // Add available equipment
  const availableEquipment = state.equipment.filter(e => {
    return e.status === "Available";
  });

  availableEquipment.forEach(e => {
    const option = new Option(`${e.assetTag} – ${e.name}`, e.assetTag);
    assetSelect.add(option);
  });

  borrowerSelect.value = oldBorrower;
  assetSelect.value = oldAsset;
}

// Rendering the loans table
function renderLoans() {
  const body = $("#loanTable"); body.replaceChildren();
  const filter = $("#loanStatusFilter").value;
  const list = state.loans.filter(loan => {
    if (!filter) return true;

    if (filter === "Overdue") {
      return loan.status === "Overdue" ||
        (loan.status === "Active" && loan.daysOverdue() > 0);
    }

    return loan.status === filter;
  });

  // Sort loans by outstanding settlement balance or due date.
  const balanceSort = $("#loanBalanceSort").value;

  if (balanceSort === "highest") {
    // Highest outstanding balance appears first.
    list.sort((a, b) => {
      const balanceA = Number(a.settlement) || 0;
      const balanceB = Number(b.settlement) || 0;

      return balanceB - balanceA;
    });

  } else if (balanceSort === "lowest") {
    // Lowest outstanding balance appears first.
    list.sort((a, b) => {
      const balanceA = Number(a.settlement) || 0;
      const balanceB = Number(b.settlement) || 0;

      return balanceA - balanceB;
    });

  } else {
    list.sort(compareLoansByDueDate); // Default sorting: earliest due date first.
  }

  list.forEach(loan => {
    const borrower = state.borrowers.find(b => b.id === loan.borrowerId);
    const item = state.equipment.find(e => e.assetTag === loan.assetTag);

    const overdue = loan.status !== "Returned" && loan.daysOverdue() > 0;
    if (overdue) { loan.status = "Overdue"; }

    const row = document.createElement("tr");
    if (overdue) { row.classList.add("overdue-row"); }

    addCell(row, loan.reference); addCell(row, borrower?.name || "Unknown borrower");
    addCell(row, item?.name || loan.assetTag); addCell(row, loan.loanDate);
    addCell(row, loan.dueDate); addCell(row, statusPill(overdue ? "Overdue" : loan.status));

    const actions = document.createElement("div");
    actions.className = "row-actions";

    if (["Active", "Overdue"].includes(loan.status)) {
      actions.append(actionButton("Return", "return-loan", loan.reference));
    } else { // F9
      actions.append(actionButton("Copy Receipt", "copy-receipt", loan.reference));
    }
    addCell(row, loan.status === "Returned" ? money(loan.settlement) : "—");
    addCell(row, actions); body.append(row);

    const paymentCell = document.createElement("td");
    if (loan.status === "Returned" && loan.settlement > 0) {
      const paymentInput = document.createElement("input");
      paymentInput.type = "number";
      paymentInput.min = "0.01"; paymentInput.max = loan.settlement.toFixed(2);
      paymentInput.step = "0.01"; // each value entered increments by .1
      paymentInput.inputMode = "decimal";
      paymentInput.placeholder = "Amount (TT$)";
      paymentInput.setAttribute("aria-label", `Payment for ${loan.reference}`);
      paymentInput.dataset.paymentInput = "true";

      const payButton = actionButton("Pay", "pay-settlement", loan.reference);
      paymentCell.append(paymentInput, payButton);
      paymentCell.classList.add("payment-cell");
    } else if (loan.status === "Returned") {
      paymentCell.textContent = loan.settlement < 0 ? "Refund" : "Paid";
    } else {
      paymentCell.textContent = "—";
    }
    row.append(paymentCell); body.append(row);
  });

  $("#loanEmpty").hidden = list.length > 0;
}

function calculateDashboardTotals() {
  const active = state.loans.filter(loan => {
    return ["Active", "Overdue"].includes(loan.status);
  });
  const overdue = active.filter(loan => loan.daysOverdue() > 0);
  const unpaid = state.borrowers.reduce((sum, borrower) => {
    return sum + borrower.unpaidBalance;
  }, 0);

  const collected = state.loans.reduce((sum, loan) => {
    return sum + loan.amountPaid;
  }, 0);

  return {
    unpaid,
    collected,
    active: active.length,
    overdue: overdue.length
  };
}
// Rendering the dashboard; dashboard statistic cards, equipment-by-status counts and overdue-loan previews.
function renderDashboard() {
  const totals = calculateDashboardTotals();

  const active = state.loans.filter(loan => {
    return ["Active", "Overdue"].includes(loan.status);
  });

  const overdue = totals.overdue;

  const unpaid = totals.unpaid;
  const collected = totals.collected;

  // Dashboard statistics
  const stats = [
    ["Equipment items", state.equipment.length, "Across all categories"],
    ["Active loans", active.length, "Currently issued"],
    ["Overdue loans", overdue, "Require follow-up"],
    ["Fees collected", money(collected), "Usage, late and damage fees"],
    ["Unpaid balances", money(unpaid), "Outstanding borrower balances"]
  ];

  const dashboardStats = $("#dashboardStats");
  dashboardStats.replaceChildren();

  stats.forEach(([label, value, note]) => {
    const card = document.createElement("div");
    const title = document.createElement("span");
    const amount = document.createElement("strong");
    const description = document.createElement("small");

    card.className = "stat-card muted";
    title.textContent = label;
    amount.textContent = value;
    description.textContent = note;

    card.append(title, amount, description);
    dashboardStats.append(card);
  });

  // Count equipment by status
  const counts = state.equipment.reduce((obj, item) => {
    obj[item.status] = (obj[item.status] || 0) + 1;
    return obj;
  }, {});

  const statusSummary = $("#statusSummary");
  const statusOrder = [
    "Available", "On Loan", "Under Maintenance", "Service Due", "Retired"
  ];
  const statusItems = state.equipment.length === 0
    ? []
    : statusOrder.map(status => ({
      status,
      count: counts[status] || 0
    }));

  renderDashboardList(
    statusSummary, statusItems,
    (item, container) => {
      const line = document.createElement("div");
      line.className = "status-line";
      const name = document.createElement("span");
      const count = document.createElement("strong");
      name.textContent = item.status;
      count.textContent = item.count;
      line.append(name, count);
      container.append(line);
    },
    "No equipment has been registered."
  );

  const overdueLoans = state.loans
    .filter(loan => ["Active", "Overdue"].includes(loan.status) && loan.daysOverdue() > 0)
    .sort(compareLoansByDueDate);

  $("#overdueCount").textContent =
    `${overdueLoans.length} overdue`;

  renderDashboardList(
    $("#overduePreview"),
    overdueLoans,
    (loan, container) => {
      const borrower = state.borrowers.find(item => item.id === loan.borrowerId);
      const equipment = state.equipment.find(item => item.assetTag === loan.assetTag);
      const days = loan.daysOverdue();
      const lateFee = equipment
        ? loan.calculateLateFee(equipment, new Date())
        : 0;

      const preview = document.createElement("div");
      preview.className = "overdue-preview-item";
      const details = document.createElement("div");
      const title = document.createElement("strong");
      const description = document.createElement("p");
      const fee = document.createElement("span");

      title.textContent = `${loan.reference} · ${borrower?.name || "Unknown borrower"}`;
      description.textContent =
        `${equipment?.assetTag || loan.assetTag} · Due ${loan.dueDate} · ${days} day(s) overdue`;
      fee.className = "overdue-text";
      fee.textContent = `Current late fee: ${money(lateFee)}`;

      details.append(title, description);
      preview.append(details, fee);
      container.append(preview);
    },
    "No overdue loans. Everything is up to date."
  );
}

function renderReports() {
  const totals = calculateDashboardTotals();

  const returned = state.loans.filter(loan => {
    return loan.status === "Returned";
  });

  const feesCollected = returned.reduce((sum, loan) => {
    return sum + loan.amountPaid;
  }, 0);
  const completedLoans = state.equipment.reduce((sum, item) => {
    return sum + item.completedLoans;
  }, 0);

  const cards = [ // Report cards
    ["Total loans", state.loans.length],
    ["Fees collected", money(feesCollected)],
    ["Unpaid balances", money(totals.unpaid)],
    ["Completed loans", completedLoans]
  ];

  const reportCards = $("#reportCards");
  reportCards.replaceChildren();
  cards.forEach(([label, value]) => {
    const card = document.createElement("div");
    const title = document.createElement("span");
    const amount = document.createElement("strong");

    card.className = "stat-card muted";
    title.textContent = label;
    amount.textContent = value;

    card.append(title, amount);
    reportCards.append(card);
  });

  // Equipment utilisation report
  const byCategory = state.equipment.reduce((acc, item) => {
    acc[item.category] = (acc[item.category] || 0) + item.completedLoans;
    return acc;
  }, {});

  const utilisationReport = $("#utilisationReport");
  utilisationReport.replaceChildren();

  Object.entries(byCategory).forEach(([category, count]) => {
    const line = document.createElement("div");

    line.className = "report-line";
    line.textContent = `${category}: ${count} completed loan(s)`;

    utilisationReport.append(line);
  });

  // Unpaid borrower balances
  const tbody = $("#balanceTable");
  tbody.replaceChildren();

  const borrowersWithBalances = state.borrowers.filter(b => {
    return b.unpaidBalance > 0;
  });

  borrowersWithBalances.forEach(b => {
    const row = document.createElement("tr");

    addCell(row, b.name); addCell(row, b.type);
    addCell(row, money(b.unpaidBalance));
    tbody.append(row);
  });

  if (tbody.children.length === 0) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");

    cell.colSpan = 3;
    cell.textContent = "No unpaid borrower balances.";

    row.append(cell);
    tbody.append(row);
  }
}

// To render all page sections
function renderAll() {
  renderEquipment(); renderBorrowers(); renderLoanOptions(); renderLoans(); renderDashboard(); renderReports();
}

// Preview the loan return charges
function previewReturn(loan) {
  const equipment = state.equipment.find(e => e.assetTag === loan.assetTag);
  const borrower = state.borrowers.find(b => b.id === loan.borrowerId);

  if (!equipment || !borrower) {
    $("#settlementPreview").textContent =
      "Cannot preview settlement: the linked equipment or borrower record is missing.";
    return;
  }
  const condition = $("#returnCondition").value;
  const today = new Date();

  const usage = loan.calculateUsageFee(equipment, borrower, today);
  const late = loan.calculateLateFee(equipment, today);

  const damage = condition === "Damaged" ? equipment.replacementValue * CONFIG.damageChargeRate : 0;

  const settlement = Math.round((usage + late + damage - loan.depositHeld) * 100) / 100;
  const amountDue = Math.max(0, settlement);
  const paymentField = $("#returnPaymentField");
  const paymentInput = $("#returnPayment");
  const hasAmountDue = settlement > 0;

  paymentField.hidden = !hasAmountDue;
  if (hasAmountDue) {
    paymentInput.max = amountDue.toFixed(2);
    const proposedPayment = Number(paymentInput.value || 0);
    if (proposedPayment > amountDue) paymentInput.value = amountDue.toFixed(2);
  } else {
    paymentInput.value = "";
  }

  const payment = hasAmountDue
    ? Math.min(amountDue, Math.max(0, Number(paymentInput.value) || 0))
    : 0;
  const remaining = Math.round((settlement - payment) * 100) / 100;

  const resultType = settlement < 0 ? "Refund" : "Amount due";
  const amount = money(Math.abs(settlement));
  const preview = $("#settlementPreview");
  preview.textContent = ""; // clear previous preview

  const rows = [
    ["Usage fee", money(usage)], ["Late fee", money(late)],
    ["Damage", money(damage)],
    ["Deposit held", money(loan.depositHeld)],
    [resultType, amount]
  ];
  if (hasAmountDue) {
    rows.push(["Payment", money(payment)], ["Remaining", money(remaining)]);
  }

  const table = document.createElement("table");
  table.classList.add("settlement-table");

  const tbody = document.createElement("tbody");

  rows.forEach(([label, value], index) => {
    const row = document.createElement("tr");
    if (index === rows.length - 1) { // Make the final result row stand out
      row.classList.add("settlement-result");
    }

    const labelCell = document.createElement("th");
    labelCell.scope = "row"; labelCell.textContent = label;

    const valueCell = document.createElement("td"); valueCell.textContent = value;
    row.append(labelCell, valueCell); tbody.appendChild(row);
  });

  table.appendChild(tbody); preview.appendChild(table);
}