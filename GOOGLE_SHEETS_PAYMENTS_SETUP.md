# IC'27 Payments Sheet Setup

The payment page (`/payment`) saves each confirmation to the responses sheet of the "NIMUN IC'27
Payment Confirmation" Google Form, and the uploaded files (National ID and proof of payment) to a
private Google Drive folder. It also counts the saved payments to know when a wave's seats are taken. Prices, seats and deadlines are in `src/lib/ic27Waves.ts`.

## 1. Open the responses sheet

Use the account that owns the form. Open the form, go to **Responses** and choose **View in Sheets**
(or **Link to Sheets → Create a new spreadsheet** if it has no sheet yet).

## 2. Add the script

1. In the sheet, open **Extensions → Apps Script** and replace everything with the code below.
2. Save, choose **setup** next to the Run button, click **Run** and approve the permissions. It adds
   the missing columns and creates the Drive folder **IC'27 Payment Files**. The folder will hold
   National IDs: share it only with the people who check payments, never "Anyone with the link".

```javascript
const FOLDER_NAME = "IC'27 Payment Files";
// Each value the website saves, and words that find its column. A column whose title contains
// those words is reused (so "Upload your proof of payment" still counts as Proof of Payment).
// A column that isn't found is added on the right with the name shown here.
const FIELDS = [
  ['Timestamp', 'timestamp'],
  ['First Name', 'first name'],
  ['Last Name', 'last name'],
  ['Phone Number', 'phone'],
  ['Email Address', 'email'],
  ['Council', 'council'],
  ['Kindly upload your National ID', 'national id'],
  ['Payment Method', 'payment method'],
  ['Payment Option', 'payment option'],
  ['Proof of Payment', 'proof'],
  ['Amount (EGP)', 'amount'],
  ['Wave', 'wave'],
];

// Run this once by hand before deploying
function setup() {
  getFolderId();
  getSheet();
}

// How many seats are taken, all waves together
function doGet() {
  return run(function () {
    const sheet = getSheet();
    return { ok: true, seatsTaken: countSeats(readRows(sheet, findColumns(sheet))) };
  });
}

function doPost(e) {
  return run(function () {
    const data = JSON.parse(e.postData.contents);
    if (data.action === 'upload') return saveFile(data);
    if (data.action === 'submit') return savePayment(data);
    return { ok: false, error: 'Unknown action' };
  });
}

function saveFile(data) {
  const blob = Utilities.newBlob(Utilities.base64Decode(data.fileContent), data.fileType, data.fileName);
  return { ok: true, fileId: DriveApp.getFolderById(getFolderId()).createFile(blob).getId() };
}

function savePayment(data) {
  // One at a time, so two people can't take the same last seat
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const sheet = getSheet();
    const columns = findColumns(sheet);
    const rows = readRows(sheet, columns);
    const answers = data.answers;

    const isDuplicate = rows.some(function (row) {
      return same(row['Email Address'], answers['Email Address']) || same(row['Phone Number'], answers['Phone Number']);
    });
    if (isDuplicate) return { ok: false, error: 'DUPLICATE' };
    if (countSeats(rows) >= data.seatLimit) return { ok: false, error: 'WAVE_FULL' };

    const values = Object.assign({}, answers, {
      'Timestamp': new Date(),
      'Wave': data.wave,
      'Phone Number': "'" + answers['Phone Number'], // keeps the leading zero
      'Kindly upload your National ID': fileLink(data.nationalIdFile),
      'Proof of Payment': fileLink(data.proofFile),
    });
    const row = new Array(sheet.getLastColumn()).fill('');
    FIELDS.forEach(function (field) {
      if (field[0] in values) row[columns[field[0]]] = values[field[0]];
    });
    // The form has a proof of payment question for each payment method
    const proofAt = proofColumn(sheet, answers['Payment Method'], columns['Proof of Payment']);
    if (proofAt !== columns['Proof of Payment']) {
      row[proofAt] = row[columns['Proof of Payment']];
      row[columns['Proof of Payment']] = '';
    }
    sheet.appendRow(row);
    SpreadsheetApp.flush();
    return { ok: true };
  } finally {
    lock.releaseLock();
  }
}

// Only accepts files this script saved in the payments folder
function fileLink(fileId) {
  const file = DriveApp.getFileById(fileId);
  const parents = file.getParents();
  while (parents.hasNext()) {
    if (parents.next().getId() === getFolderId()) return file.getUrl();
  }
  throw new Error('File is not in the payments folder');
}

function getFolderId() {
  const properties = PropertiesService.getScriptProperties();
  let id = properties.getProperty('FOLDER_ID');
  if (!id) {
    id = DriveApp.createFolder(FOLDER_NAME).getId();
    properties.setProperty('FOLDER_ID', id);
  }
  return id;
}

// The tab linked to the Google Form, with any missing columns added on the right
function getSheet() {
  const sheets = SpreadsheetApp.getActiveSpreadsheet().getSheets();
  const sheet = sheets.find(function (tab) { return tab.getFormUrl(); });
  if (!sheet) throw new Error('No tab in this spreadsheet is linked to a Google Form');

  const found = findColumns(sheet);
  const missing = FIELDS.filter(function (field) { return found[field[0]] === undefined; })
    .map(function (field) { return field[0]; });
  if (missing.length) {
    sheet.getRange(1, sheet.getLastColumn() + 1, 1, missing.length).setValues([missing]);
    SpreadsheetApp.flush();
  }
  return sheet;
}

// Which column holds each value: the first column whose title contains its words
function findColumns(sheet) {
  const headers = sheet.getLastColumn() === 0 ? [] :
    sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0].map(clean);
  const columns = {};
  const used = [];
  FIELDS.forEach(function (field) {
    const index = headers.findIndex(function (header, i) {
      return used.indexOf(i) === -1 && (' ' + header + ' ').indexOf(' ' + field[1] + ' ') !== -1;
    });
    if (index !== -1) { columns[field[0]] = index; used.push(index); }
  });
  return columns;
}

// With one proof column, that one. With several (one per payment method in the form), the one
// whose title names the method, or else by order: the first for Telda, the second for Instapay.
function proofColumn(sheet, method, fallback) {
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0].map(clean);
  const proofs = [];
  headers.forEach(function (header, i) { if ((' ' + header + ' ').indexOf(' proof ') !== -1) proofs.push(i); });
  if (proofs.length < 2) return fallback;
  const named = proofs.find(function (i) { return headers[i].indexOf(clean(method)) !== -1; });
  if (named !== undefined) return named;
  return clean(method) === 'instapay' ? proofs[1] : proofs[0];
}

function readRows(sheet, columns) {
  return sheet.getDataRange().getValues().slice(1).map(function (values) {
    const row = {};
    Object.keys(columns).forEach(function (name) { row[name] = values[columns[name]]; });
    return row;
  });
}

// Only rows with a wave count, so test answers sent through the Google Form don't take seats
function countSeats(rows) {
  return rows.filter(function (row) { return row['Wave']; }).length;
}

// Lower case, with punctuation and extra spaces taken out: "Proof of Payment *" -> "proof of payment"
function clean(value) {
  return String(value).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

function same(a, b) {
  return String(a).trim().toLowerCase() === String(b).trim().toLowerCase();
}

function run(action) {
  let result;
  try {
    result = action();
  } catch (error) {
    result = { ok: false, error: String(error) };
  }
  return ContentService.createTextOutput(JSON.stringify(result)).setMimeType(ContentService.MimeType.JSON);
}
```

## 3. Deploy it

1. **Deploy → New deployment → Web app**. Execute as: **Me**. Who has access: **Anyone**.
2. Copy the web app URL. Treat it like a password.
3. In Vercel, add it as `PAYMENT_WEBHOOK_URL`, then redeploy. To use it locally, put it in
   `.env.local`.

After changing the script, use **Deploy → Manage deployments → Edit → New version**.

## Good to know

- The form asks for proof of payment in a different section for each payment method, so the sheet
  has a proof column for each. The script puts each receipt in its method's column: the column whose
  title names the method, or else the first proof column for Telda and the second for Instapay.
- Keep the Google Form itself closed, so everyone pays through the website. Answers sent through the
  form have no **Wave**, so they don't take a seat.
- Each website payment takes one seat. Seats a wave doesn't sell carry over to the next wave. If a payment turns out to be invalid, delete its row to free
  the seat and let that person submit again.
- The script finds the form's columns by their words ("proof", "national id", "phone" and so on), so
  small differences in a question's title are fine. Don't put those words in other questions. You can
  add your own columns to the right.
- If the sheet can't be reached, the page shows "Please try again" instead of risking a wrong price.
- Without `PAYMENT_WEBHOOK_URL`, `npm run dev` runs the page as a preview that saves nothing. Open
  `/payment?date=2027-01-05` to see it on a given day.
