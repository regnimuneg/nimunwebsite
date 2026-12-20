# IC'27 Payments Sheet Setup

The payment page (`/payment`) saves each confirmation to a Google Sheet and the uploaded files
(National ID and proof of payment) to a Google Drive folder. It also counts the rows per wave to
know when a wave's seats are taken. Prices, seats and deadlines are in `src/lib/ic27Waves.ts`.

## 1. Create the sheet and the folder

1. Create a Google Sheet called **IC'27 Payments**.
2. Create a Drive folder called **IC'27 Payment Files**. It will hold National IDs, so keep it
   private: share it only with the people who check payments, never "Anyone with the link".
3. Copy the folder ID from its address: `https://drive.google.com/drive/folders/FOLDER_ID`.

## 2. Add the script

In the sheet, open **Extensions → Apps Script**, replace everything with this code and paste your
folder ID in the first line:

```javascript
const FOLDER_ID = 'PASTE_FOLDER_ID_HERE';
const SHEET_NAME = 'Payments';
const HEADERS = [
  'Timestamp', 'Wave', 'First Name', 'Last Name', 'Phone Number', 'Email Address', 'Council',
  'Payment Method', 'Payment Option', 'Amount (EGP)', 'National ID', 'Proof of Payment',
];

// How many seats are taken in each wave, e.g. { "Wave 1": 12 }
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
  return { ok: true, fileId: DriveApp.getFolderById(FOLDER_ID).createFile(blob).getId() };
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
      return same(row['Email Address'], answers['Email Address']) || same(row['Phone Number'], answers['Phone Number']);
    });
    if (isDuplicate) return { ok: false, error: 'DUPLICATE' };
    if ((countSeats(rows)[data.wave] || 0) >= data.seats) return { ok: false, error: 'WAVE_FULL' };

    const values = Object.assign({}, answers, {
      'Timestamp': new Date(),
      'Wave': data.wave,
      'Phone Number': "'" + answers['Phone Number'], // keeps the leading zero
      'National ID': fileLink(data.nationalIdFile),
      'Proof of Payment': fileLink(data.proofFile),
    });
    sheet.appendRow(HEADERS.map(function (header) { return values[header]; }));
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
    if (parents.next().getId() === FOLDER_ID) return file.getUrl();
  }
  throw new Error('File is not in the payments folder');
}

function getSheet() {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = spreadsheet.getSheetByName(SHEET_NAME) || spreadsheet.insertSheet(SHEET_NAME);
  if (sheet.getLastRow() === 0) sheet.appendRow(HEADERS);
  return sheet;
}

function readRows(sheet) {
  const data = sheet.getDataRange().getValues();
  return data.slice(1).map(function (values) {
    const row = {};
    data[0].forEach(function (header, index) { row[header] = values[index]; });
    return row;
  });
}

function countSeats(rows) {
  const counts = {};
  rows.forEach(function (row) {
    if (row['Wave']) counts[row['Wave']] = (counts[row['Wave']] || 0) + 1;
  });
  return counts;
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
2. Approve the permissions and copy the web app URL. Treat it like a password.
3. In Vercel, add it as `PAYMENT_WEBHOOK_URL`, then redeploy. To use it locally, put it in
   `.env.local`.

After changing the script, use **Deploy → Manage deployments → Edit → New version**.

## Good to know

- Each row takes one seat in its wave. If a payment turns out to be invalid, delete its row to free
  the seat and let that person submit again.
- Keep the column titles as they are. You can add your own columns to the right.
- If the sheet can't be reached, the page shows "Please try again" instead of risking a wrong price.
- Without `PAYMENT_WEBHOOK_URL`, `npm run dev` runs the page as a preview that saves nothing. Open
  `/payment?date=2027-01-05` to see it on a given day.
