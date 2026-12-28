/* Form validation helpers */

// Save object property patterns
const PATTERNS = {
  studentId: /^[0-9]{8}$/,
  staffId: /^STF-[0-9]{4}$/,
  mobile: /^868-[0-9]{3}-[0-9]{4}$/,
  assetTag: { Laptop: /^LAP-[0-9]{4}$/, Camera: /^CAM-[0-9]{4}$/, Projector: /^PRJ-[0-9]{4}$/ }
  // **-BR1-**
};

// Clear previous validation error messages
function clearFormErrors(form) {
  const errors = form.querySelectorAll(".field-error");
  const invalidFields = form.querySelectorAll("[aria-invalid]");

  errors.forEach(error => { error.textContent = ""; });
  invalidFields.forEach(input => { input.setAttribute("aria-invalid", "false"); });
}

// Input field error message display
function addFieldError(input, message) {
  input.setAttribute("aria-invalid", "true");
  const error = document.getElementById(`${input.id}Error`);
  if (error) error.textContent = message;
}

// Validate each field using -checks-, base validation
function validateFields(form, checks) {
  clearFormErrors(form); // Remove previous error messages
  let firstInvalid = null;

  checks.forEach(check => {
    const input = document.getElementById(check.id);

    if (!check.valid) {
      addFieldError(input, check.message);
      if (firstInvalid === null) { firstInvalid = input; }
    }
  });

  if (firstInvalid !== null) { firstInvalid.focus(); }

  return firstInvalid === null;
}

// Borrower registration form validation
function validateBorrowerForm() {
  const type = document.getElementById("borrowerType").value;
  const id = document.getElementById("borrowerId");
  const name = document.getElementById("borrowerName");
  const email = document.getElementById("borrowerEmail");
  const mobile = document.getElementById("borrowerMobile");

  // Set ID pattern
  const idPattern = type === "Student" ? PATTERNS.studentId : PATTERNS.staffId;

  // Conditions for validation
  const validId = idPattern.test(id.value.trim()) &&
    !state.borrowers.some(b => b.id === id.value.trim());

  const validName = name.value.trim() !== "";
  // checkValidity() checks the email input us valid
  const validEmail = email.value.trim() !== "" && email.checkValidity();
  // mobile number format check
  const validMobile = PATTERNS.mobile.test(mobile.value.trim());

  // ID error messages based on borrower type
  const idMessage = type === "Student"
    ? "Enter exactly 8 digits; ID must be unique."
    : "Use STF- followed by 4 digits; ID must be unique.";

  // Validate all fields (rules)
  const rules = [
    { id: "borrowerId", valid: validId, message: idMessage },
    { id: "borrowerName", valid: validName, message: "Enter the borrower's full name." },
    { id: "borrowerEmail", valid: validEmail, message: "Enter a valid email address." },
    { id: "borrowerMobile", valid: validMobile, message: "Use the format 868-123-4567." }
  ];

  return validateFields(document.getElementById("borrowerForm"), rules);
}

// Equipment registration form validation
function validateEquipmentForm() {
  const tag = document.getElementById("assetTag");
  const category = document.getElementById("equipmentCategory");
  const name = document.getElementById("equipmentName");
  const value = document.getElementById("replacementValue");

  const pattern = PATTERNS.assetTag[category.value];

  // Conditions for validation
  const validTag = Boolean(pattern) && pattern.test(tag.value.trim()) && !state.equipment.some(e => e.assetTag === tag.value.trim());

  const validName = name.value.trim() !== "";
  const validCategory = category.value !== "";
  const validValue = Number(value.value) > 0;

  // Validation rules and error messages
  const rules = [
    { id: "assetTag", valid: validTag, message: "Asset tag must match the selected category and be unique." },
    { id: "equipmentName", valid: validName, message: "Enter an equipment name or model." },
    { id: "equipmentCategory", valid: validCategory, message: "Choose an equipment category." },
    { id: "replacementValue", valid: validValue, message: "Replacement value must be greater than zero." }
  ];

  return validateFields(document.getElementById("equipmentForm"), rules);
}