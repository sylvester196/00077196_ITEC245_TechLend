/* Browser persistence with guarded parsing and class hydration */
const STORAGE_KEYS = { equipment: "techlend_equipment", borrowers: "techlend_borrowers", loans: "techlend_loans" };

// This matrix array is converted into an array of objects with 3 properties with defaults
const SAMPLE_EQUIPMENT = [
  ["LAP-1001", "Dell Latitude 5440", "Laptop", 5200],
  ["LAP-1002", "HP ProBook 450", "Laptop", 4800],
  ["LAP-1003", "Lenovo ThinkPad E14", "Laptop", 5100],
  ["LAP-1004", "Acer TravelMate", "Laptop", 4300],

  ["CAM-2001", "Canon EOS 250D", "Camera", 6000],
  ["CAM-2002", "Nikon D3500", "Camera", 5700],
  ["CAM-2003", "Sony Alpha a6000", "Camera", 6500],
  ["CAM-2004", "Canon PowerShot", "Camera", 2800],

  ["PRJ-3001", "Epson PowerLite", "Projector", 7500],
  ["PRJ-3002", "BenQ MW560", "Projector", 6900],
  ["PRJ-3003", "ViewSonic PA503W", "Projector", 6200],
  ["PRJ-3004", "Optoma HD146X", "Projector", 8100]
].map(([assetTag, name, category, replacementValue]) => {
  return {
    assetTag,
    name,
    category,
    replacementValue,
    condition: "Good",
    status: "Available",
    completedLoans: 0
  }; //returns named object properties
});

// An array of objects for Borrowers
const SAMPLE_BORROWERS = [
  { id: "00088123", name: "Alicia James", type: "Student", email: "alicia.james@my.costaatt.edu.tt", mobile: "868-123-1001", unpaidBalance: 0 },
  { id: "00088456", name: "Marcus Pierre", type: "Student", email: "marcus.pierre@my.costaatt.edu.tt", mobile: "868-123-1002", unpaidBalance: 0 },
  { id: "00077123", name: "Nia Roberts", type: "Student", email: "nia.roberts@my.costaatt.edu.tt", mobile: "868-123-1003", unpaidBalance: 0 },
  { id: "STF-0412", name: "Dwayne Charles", type: "Staff", email: "dwayne.charles@my.costaatt.edu.tt", mobile: "868-123-2001", unpaidBalance: 0 },
  { id: "STF-0413", name: "Renee Lewis", type: "Staff", email: "renee.lewis@my.costaatt.edu.tt", mobile: "868-123-2002", unpaidBalance: 0 },
  { id: "STF-0414", name: "Peter Singh", type: "Staff", email: "peter.singh@my.costaatt.edu.tt", mobile: "868-123-2003", unpaidBalance: 0 }
];

// Gets info from localStorage
function safeRead(key, fallback) {
  try {
    // retrieves stored value
    const raw = localStorage.getItem(key);

    // Is null check; use fallback if the key does not exist in local storage
    if (raw === null) return { value: fallback, exists: false };

    const parsed = JSON.parse(raw); // conversion of JSON to js object if the key exists

    // Checks if -parsed- is an array; must be an array
    if (!Array.isArray(parsed)) { throw new Error("Stored data is not a list."); }

    return { value: parsed, exists: true };

  } catch (error) {
    // Invalid/damaged data error handling for storage key
    console.error(`TechLend could not read ${key}:`, error);

    return { value: fallback, exists: false, damaged: true };
  }
}

// Saves the 3 arrays (or tables) from the app: equipment, borrowers and loans
function saveAll() {
  try {
    // *-6.1-*
    const equipment = JSON.stringify(state.equipment);
    const borrowers = JSON.stringify(state.borrowers);
    const loans = JSON.stringify(state.loans);
    localStorage.setItem(STORAGE_KEYS.equipment, equipment);
    localStorage.setItem(STORAGE_KEYS.borrowers, borrowers);
    localStorage.setItem(STORAGE_KEYS.loans, loans);

    return true;
  } catch (error) {
    // Saving data error handling
    showFeedback("Your changes could not be saved. Check browser storage availability.", "error");
    console.error("TechLend storage error:", error);
    return false;
  }
}

// Retrieve/load data from local storage on start to populate the fields
function loadData() {
  const equipment = safeRead(STORAGE_KEYS.equipment, []);
  const borrowers = safeRead(STORAGE_KEYS.borrowers, []);
  const loans = safeRead(STORAGE_KEYS.loans, []); // the fall back is an empty array

  // Checks to ensure all storage items are empty
  const records = [equipment, borrowers, loans];
  const nothingStored = records.every(record => !record.exists && !record.damaged);

  // sample records are only loaded on an empty first launch
  if (nothingStored) {
    // Loads sample data for equipment and borrowers (loans is empty)
    state.equipment = SAMPLE_EQUIPMENT.map(hydrateEquipment); // hydrate to ensure all methods remain intact
    state.borrowers = SAMPLE_BORROWERS.map(item => new Borrower(item));
    state.loans = [];
    saveAll();
    return;
  }

  // Preserve valid stored arrays; missing/damaged keys are replaced with empty arrays
  state.equipment = equipment.value.map(hydrateEquipment); //restores correct class after load
  state.borrowers = borrowers.value.map(item => new Borrower(item));
  state.loans = loans.value.map(item => {
    // Explicitly return each restored Loan instance to the new array.
    return new Loan(item);
  });

  if (records.some(record => !record.exists)) {
    saveAll();
  }
}

// Used to saved current session preferences/data, with error handling
function setSessionPreference(key, value) {
  try { sessionStorage.setItem(key, value); } catch (error) { showFeedback("Session preference could not be saved.", "error"); }
}

// Retrieve session preferences from previous session
function getSessionPreference(key, fallback) {
  try {
    const value = sessionStorage.getItem(key);
    return value || fallback;
  } catch (error) {
    return fallback;
  }
}

// Create browser cookie for theme selected
function setDisplayCookie(value) {
  const theme = encodeURIComponent(value);
  document.cookie = `techlendTheme=${theme}; max-age=2592000; path=/; SameSite=Lax`;
}

// Reads the cookie theme
function getDisplayCookie() {
  const cookies = document.cookie.split("; ");

  const match = cookies.find(cookie => {
    return cookie.startsWith("techlendTheme=");
  });

  if (!match) { return "light"; }

  const value = match.split("=")[1];

  return decodeURIComponent(value);
}