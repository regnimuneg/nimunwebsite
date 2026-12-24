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
// The Google Form's question titles, then the columns only the website fills in
const HEADERS = [
  'Timestamp', 'First Name', 'Last Name', 'Phone Number', 'Email Address', 'Council',
  'Kindly upload your National ID', 'Payment Method', 'Payment Option',
  'Proof of Payment', 'Amount (EGP)', 'Wave',
];

// Run this once by hand before deploying
function setup() {
  getFolderId();
  getSheet();
}

// How many seats are taken, all waves together
function doGet() {
  return run(function () {
    return { ok: true, seatsTaken: countSeats(readRows(getSheet())) };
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
    const rows = readRows(sheet);
    const answers = data.answers;

    const isDuplicate = rows.some(function (row) {
      return same(row['email address'], answers['Email Address']) || same(row['phone number'], answers['Phone Number']);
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
    const byColumn = {};
    Object.keys(values).forEach(function (header) { byColumn[clean(header)] = values[header]; });
    sheet.appendRow(readHeaders(sheet).map(function (header) {
      return header in byColumn ? byColumn[header] : '';
    }));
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

  const existing = readHeaders(sheet);
  const missing = HEADERS.filter(function (header) { return existing.indexOf(clean(header)) === -1; });
  if (missing.length) {
    sheet.getRange(1, sheet.getLastColumn() + 1, 1, missing.length).setValues([missing]);
    SpreadsheetApp.flush();
  }
  return sheet;
}

function readHeaders(sheet) {
  if (sheet.getLastColumn() === 0) return [];
  return sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0].map(clean);
}

function readRows(sheet) {
  const data = sheet.getDataRange().getValues();
  return data.slice(1).map(function (values) {
    const row = {};
    data[0].forEach(function (header, index) { row[clean(header)] = values[index]; });
    return row;
  });
}

// Only rows with a wave count, so test answers sent through the Google Form don't take seats
function countSeats(rows) {
  return rows.filter(function (row) { return row['wave']; }).length;
}

function clean(value) {
  return String(value).trim().toLowerCase();
}

function same(a, b) {
  return clean(a) === clean(b);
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

- Keep the Google Form itself closed, so everyone pays through the website. Answers sent through the
  form have no **Wave**, so they don't take a seat.
- Each website payment takes one seat. Seats a wave doesn't sell carry over to the next wave. If a payment turns out to be invalid, delete its row to free
  the seat and let that person submit again.
- Don't rename the columns or the form's questions. You can add your own columns to the right.
- If the sheet can't be reached, the page shows "Please try again" instead of risking a wrong price.
- Without `PAYMENT_WEBHOOK_URL`, `npm run dev` runs the page as a preview that saves nothing. Open
  `/payment?date=2027-01-05` to see it on a given day.
