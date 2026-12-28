/* Main classes and functions; Models */
// Loan Reference ID Generation
const createLoanReference = (() => {
  let counter = null;
  // this is private and remembered by the closure **--**

  return () => {
    // Used to find the highest existing number; a null counter means first load
    if (counter === null) {
      let highestNumber = 0;

      state.loans.forEach(loan => {
        // Ensures the id matches the required structure
        const match = /^LN-(\d+)$/.exec(loan.reference);

        if (match) {
          const number = Number(match[1]);

          if (number > highestNumber) { highestNumber = number; }
        }
      });
      counter = highestNumber + 1;
    }

    const reference = String(counter).padStart(4, "0");
    counter++; //for next 

    return `LN-${reference}`;
  };
})();

// Equipment Class *-3.1.1-*
// Parent class for shared equipment data, private status/count state and common behaviour.
class Equipment {
  // Encapsulation; private properties
  #status;
  #completedLoans; // *-3.5.1-*

  // Construct common Equipment properties; defaults used
  constructor({ assetTag, name, category, replacementValue, condition = "Good", status = "Available", completedLoans = 0 }) {
    this.assetTag = assetTag;
    this.name = name;
    this.category = category;
    this.replacementValue = Number(replacementValue);
    this.condition = condition;
    // Private properties
    this.#status = status;
    this.#completedLoans = Number(completedLoans);
  }

  // Getter *-3.5.2-*
  get status() { return this.#status; }
  get completedLoans() { return this.#completedLoans; }

  // Checks if it is a valid status before setting it *-3.5.2-*
  setStatus(nextStatus) {
    // initialize all valid -status- values to test
    const allowed = ["Available", "On Loan", "Under Maintenance", "Service Due", "Retired"];

    const validStatus = allowed.includes(nextStatus);

    if (!validStatus) {
      throw new Error("Invalid equipment status")
    };// throws error if status is not valid
    this.#status = nextStatus;
  }

  /* Increase the completed loan count, then changes the status appropriately; part of return processing *-3.5.3-*
  - Record a completed loan*/
  recordCompletedLoan() {
    this.#completedLoans += 1;
  }

  // Status change after maintenance processing
  markServiced() {
    // Check if the equipment is NOT due for servicing or NOT is under maintenance
    const needsService = [
      "Service Due",
      "Under Maintenance"
    ].includes(this.#status);

    if (!needsService) {
      throw new Error("This item is not awaiting service.");
    }
    this.#status = "Available";
    this.condition = "Good";
  }

  // Check equipment availability **-BR6-**
  // Sets available for all borrowers **-BR2-**
  canBeBorrowedBy(borrower) { return this.#status === "Available"; }

  // Initialized (default); these depend on the equipment category
  usageFeePerDay() { return 0; }
  depositAmount() { return 0; }

  // Equipment to object for storage (json)
  toJSON() {
    return { assetTag: this.assetTag, name: this.name, category: this.category, replacementValue: this.replacementValue, condition: this.condition, status: this.#status, completedLoans: this.#completedLoans };
  }
}

// Laptop Class - Equipment
class Laptop extends Equipment {
  // This constructor leaves all other properties the same (...data) but changes the category to -Laptop-
  constructor(data) { super({ ...data, category: "Laptop" }); }

  // Both students and staff can borrow laptops, no method override needed **-BR7-** 
  // Laptop usage is free for students and staff; overrides to authenticate borrower.type from Equipment
  canBeBorrowedBy(borrower) {
    const available = super.canBeBorrowedBy(borrower);
    const validBorrower = borrower.type === "Student" || borrower.type === "Staff";

    return available && validBorrower;
  }
}

// Camera Class - Equipment
class Camera extends Equipment {
  // This constructor leaves all other properties the same (...data) but changes the category to -Camera-
  constructor(data) { super({ ...data, category: "Camera" }); }

  // Both students and staff can borrow Cameras, no method override needed **-BR7-** 

  // Usage fee for camera, free for staff
  usageFeePerDay(borrower) { return borrower.type === "Staff" ? 0 : CONFIG.cameraFeePerDay; }

  // Deposit for camera
  depositAmount() { return this.replacementValue * CONFIG.depositRate; }
}

// Projector Class - Equipment
class Projector extends Equipment {
  // This constructor leaves all other properties the same (...data) but changes the category to -Projector-
  constructor(data) { super({ ...data, category: "Projector" }); }

  // 
  // Method overrides original canBeBorrowed() to alow only staff **-BR2-**
  canBeBorrowedBy(borrower) {
    const available = super.canBeBorrowedBy(borrower);
    const isStaff = borrower.type === "Staff";
    // Only staff can borrow projectors **-BR2-**
    return available && isStaff;
  }

  // Usage fee for projector is TT$40 but staff pays no usage fees; $40 placed as else to save to projecusage fee
  usageFeePerDay(borrower) {
    return borrower.type === "Staff" ? 0 : 40;
  }

  // Projector deposit
  depositAmount() { return this.replacementValue * CONFIG.depositRate; }
}

// Identify and assign the correct equipment class based on the category selected
const equipmentClassFor = category => {
  switch (category) {
    case "Laptop": return Laptop;
    case "Camera": return Camera;
    case "Projector": return Projector;
    default: return Equipment;
  }
};

// Create an instance of the equipment class object to retain the original data
function hydrateEquipment(data) {
  const EquipmentClass = equipmentClassFor(data.category);

  return new EquipmentClass(data);
}

class Borrower {
  // Construct borrower properties
  constructor({ id, name, type, email, mobile, unpaidBalance = 0 }) {
    this.id = id; this.name = name; this.type = type; this.email = email;
    this.mobile = mobile; this.unpaidBalance = Number(unpaidBalance);
  }

  // Assigns the loan limit for students (2) and staff (4) **-BR4-**
  get activeLoanLimit() { return this.type === "Student" ? 2 : 4; }

  // JSon storage of borrower properties
  toJSON() { return { id: this.id, name: this.name, type: this.type, email: this.email, mobile: this.mobile, unpaidBalance: this.unpaidBalance }; }
}

class Loan {
  // Construct Loan properties
  constructor(data) {
    this.reference = data.reference;
    this.assetTag = data.assetTag;
    this.borrowerId = data.borrowerId;
    this.loanDate = data.loanDate;
    this.dueDate = data.dueDate;

    this.returnDate = data.returnDate || null;
    this.depositHeld = Number(data.depositHeld || 0);
    this.charges = Number(data.charges || 0);
    this.status = data.status || "Active";
    this.settlement = Number(data.settlement || 0);
    this.amountPaid = Number(data.amountPaid || 0);
    this.usageFee = Number(data.usageFee || 0);
    this.lateFee = Number(data.lateFee || 0);
    this.damageCharge = Number(data.damageCharge || 0);
    this.returnCondition = data.returnCondition || null;
  }

  // asOf stores/retrieves the current date
  // Calculates the days after the due date (current - due)
  daysOverdue(asOf = new Date()) { //default comparison date is today
    // T00:00:00 indicates the time of midnight
    const due = new Date(`${this.dueDate}T00:00:00`);
    const end = new Date(asOf);
    end.setHours(0, 0, 0, 0); // sets the hour to 0 or 12am that day

    const difference = end - due;
    const days = Math.ceil(difference / 86400000);

    return Math.max(0, days);
  }

  // Calculate the late fees (leeFeePerDay * days-late) **-BR9-**
  calculateLateFee(equipment, asOf = new Date()) {
    const days = this.daysOverdue(asOf);
    const totalFee = days * CONFIG.lateFeePerDay;
    // implements the late fee cap after its calculation above
    const maximumFee = equipment.replacementValue * CONFIG.lateFeeCapRate;

    return Math.min(totalFee, maximumFee);
  }

  // Usage fee calculation
  calculateUsageFee(equipment, borrower, returnDate = new Date()) {
    const start = new Date(`${this.loanDate}T00:00:00`);
    const end = new Date(returnDate); end.setHours(0, 0, 0, 0); const difference = end - start;
    // Since the day day counts as 1 day, default is 1
    const days = Math.max(1, Math.ceil(difference / 86400000));
    const dailyFee = equipment.usageFeePerDay(borrower);

    return days * dailyFee;
  }

  // process loan return
  // Processes the financial side of a return, including an optional payment collected at the desk.
  // Stores the remaining settlement and adds only that unpaid amount to the borrower balance.
  settleReturn(equipment, borrower, condition, returnDate = new Date(), paymentAmount = 0) {
    const usage = this.calculateUsageFee(equipment, borrower, returnDate);
    const late = this.calculateLateFee(equipment, returnDate);

    let damage = 0;
    if (condition === "Damaged") { damage = equipment.replacementValue * CONFIG.damageChargeRate; }

    // Calculate total money owed upon equipment return, then subract by the deposit
    const totalCharges = usage + late + damage;
    const grossSettlement = Math.round((totalCharges - this.depositHeld) * 100) / 100;
    const rawPayment = Number(paymentAmount);
    const amountDue = Math.max(0, grossSettlement);

    if (!Number.isFinite(rawPayment) || rawPayment < 0) {
      throw new Error("Payment must be a valid non-negative amount.");
    }
    const amountPaid = Math.round(rawPayment * 100) / 100;
    if (amountPaid > amountDue) {
      throw new Error(`Payment cannot exceed TT$${amountDue.toFixed(2)}.`);
    }

    const settlement = Math.round((grossSettlement - amountPaid) * 100) / 100;


    // Update the loan details; settlement is the remaining balance after payment.
    this.returnDate = toISODate(returnDate);
    this.usageFee = usage;
    this.lateFee = late;
    this.damageCharge = damage;
    this.charges = totalCharges;
    this.amountPaid = amountPaid;
    this.settlement = settlement;
    this.returnCondition = condition;
    this.status = "Returned";

    // Only the unpaid remainder is added to the borrower's account balance.
    borrower.unpaidBalance = Math.max(0, borrower.unpaidBalance + settlement);

    // Calculate refund or outstanding amount
    const refund = Math.max(0, -settlement);
    const amountOwed = Math.max(0, settlement);

    return {
      usage, late, damage, deposit: this.depositHeld, grossSettlement, amountPaid, settlement, refund, amountOwed
    };
  }

  // Applies a later partial/full payment to this returned loan and the borrower's balance.
  recordPayment(borrower, paymentAmount) {
    const rawPayment = Number(paymentAmount);
    const outstanding = Math.max(0, this.settlement);

    if (this.status !== "Returned" || outstanding <= 0) {
      throw new Error("This loan has no outstanding settlement to pay.");
    }
    if (!Number.isFinite(rawPayment) || rawPayment <= 0) {
      throw new Error("Enter a valid payment greater than TT$0.00.");
    }

    const amount = Math.round(rawPayment * 100) / 100;
    if (amount <= 0 || amount > outstanding) {
      throw new Error(`Payment must not exceed TT$${outstanding.toFixed(2)}.`);
    }
    this.amountPaid = Math.round((this.amountPaid + amount) * 100) / 100;
    this.settlement = Math.max(0, Math.round((outstanding - amount) * 100) / 100);
    borrower.unpaidBalance = Math.max(0, Math.round((borrower.unpaidBalance - amount) * 100) / 100);

    return { amountPaid: amount, remaining: this.settlement };
  }

  // Store every loan property in JSon as storage
  toJSON() { return { ...this }; }
}

// Converts date into the YYYY-MM-DD format
function toISODate(date = new Date()) {
  const d = new Date(date);
  const offset = d.getTimezoneOffset() * 60000;
  const local = new Date(d.getTime() - offset);

  return local.toISOString().slice(0, 10);
}