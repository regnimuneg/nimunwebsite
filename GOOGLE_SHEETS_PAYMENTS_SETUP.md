# IC'27 Payments Sheet Setup

The payment page (`/payment`) saves each confirmation to the responses sheet of the "NIMUN IC'27
Payment Confirmation" Google Form, and the uploaded files (National ID and proof of payment) to a
private Google Drive folder. The same spreadsheet holds each wave's prices, seats, deadline, refunds
and policy images, and its script tells the website which wave is open.

**Only want to change a price, date, seat count, image or wave?** Go to
[section 4](#4-change-waves-prices-dates-and-policy-images). You don't need the script or a deploy.

## 1. Open the responses sheet

Use the account that owns the form. Open the form, go to **Responses** and choose **View in Sheets**
(or **Link to Sheets → Create a new spreadsheet** if it has no sheet yet).

## 2. Add the script

1. In the sheet, open **Extensions → Apps Script** and replace everything in `Code.gs` with the code
   below. Leave the project's other files (such as `NimunEmails.gs` and `AcceptanceEmails.gs`) alone.
   Apps Script joins all files, so a function name may only be used once across them.
2. Save, choose **setup** next to the Run button, click **Run** and approve the permissions. It adds
   the missing columns and the **Waves** and **Payment Settings** tabs, and creates the Drive folder
   **IC'27 Payment Files**. The folder will hold National IDs: share it only with the people who check payments, never "Anyone with the link".

```javascript
// NIMUN IC'27 payments: one script for all waves.
//
// You don't edit waves here. Run "setup" once and it adds two tabs to this spreadsheet:
//   Waves             seats, prices, deadline and policy images of each wave
//   Payment Settings  opening day, seat carry over, Terms & Conditions image
// Changes in those tabs count straight away, without deploying again. After changing them, run
// "checkSettings" to see mistakes and which wave is open.

const FOLDER_NAME = "IC'27 Payment Files";
const TIME_ZONE = 'Africa/Cairo';
const WAVES_TAB = 'Waves';
const SETTINGS_TAB = 'Payment Settings';

// What setup writes the first time. It never overwrites tabs that already exist.
// Refund columns hold the last day for that refund; "--" means the wave doesn't offer it.
const WAVE_HEADERS = ['Wave', 'Active', 'Seats', 'Full payment (EGP)', 'Deposit (EGP)', 'Deadline',
  '75% refund until', '50% refund until', '25% refund until', 'Policy image links'];
const FIRST_WAVES = [
  ['Wave 1', 'Yes', 15, 1200, 600, '01/01/2027', '--', '--', '05/01/2027',
    'https://drive.google.com/file/d/196wy7749iOSOwTsa-dCwBbSErMCOdOp8/view'],
  ['Wave 2', 'Yes', 15, 1400, 700, '05/01/2027', '06/01/2027', '08/01/2027', '10/01/2027',
    'https://drive.google.com/file/d/1_P811FqwprjELv_UFDyLt2T_qZ22AKhQ/view'],
  ['Wave 3', 'Yes', 20, 1500, 750, '10/01/2027', '11/01/2027', '13/01/2027', '15/01/2027',
    'https://drive.google.com/file/d/1zo3tiMUIPXVLaCmz06UMmUP4AFsh8Jiq/view'],
  ['Wave 4', 'Yes', 40, 1600, 800, '20/01/2027', '--', '--', '23/01/2027',
    'https://drive.google.com/file/d/1aH1b4gTk9UmmB0N0gtsRO9hPsEfCF1xd/view'],
];
const FIRST_SETTINGS = [
  ['Payments open on', '29/12/2026'],
  ['Carry over unsold seats', 'Yes'],
  ['Terms & Conditions image link', 'https://drive.google.com/file/d/1UaJXzD9B4Y9waFBoNB-u34zZzpaFPhO9/view'],
];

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
  addTab(WAVES_TAB, [WAVE_HEADERS].concat(FIRST_WAVES));
  addTab(SETTINGS_TAB, [['Setting', 'Value']].concat(FIRST_SETTINGS));
  checkSettings();
}

// Puts both tabs back to the values at the top of this script. Edits made in the tabs are lost;
// the payments themselves are not touched.
function resetWaves() {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  [WAVES_TAB, SETTINGS_TAB].forEach(function (name) {
    const tab = book.getSheetByName(name);
    if (tab) book.deleteSheet(tab);
  });
  setup();
}

// Run this by hand after changing the tabs. The answer is in the execution log.
function checkSettings() {
  const settings = readSettings();
  const images = settings.waves.reduce(function (all, wave) { return all.concat(wave.imageIds); }, settings.termsIds);
  images.forEach(function (id) {
    const file = DriveApp.getFileById(id);
    if (file.getMimeType().indexOf('image/') !== 0) throw new Error(file.getName() + ' is not an image');
    const access = file.getSharingAccess();
    if (access !== DriveApp.Access.ANYONE_WITH_LINK && access !== DriveApp.Access.ANYONE) {
      throw new Error(file.getName() + ' must be shared as "Anyone with the link: Viewer"');
    }
  });
  const status = currentStatus(readAllRows(), settings);
  console.log('Settings are fine. Payments: ' + status.state + (status.wave ? ', ' + status.wave.name : ''));
}

// What the website shows right now. The wave is worked out on every visit, so it moves on by
// itself when the seats are taken or the deadline passes.
function doGet() {
  return run(function () {
    const settings = readSettings();
    const status = currentStatus(readAllRows(), settings);
    const answer = {
      ok: true,
      state: status.state, // soon, open, full or ended
      opensOn: settings.opensOn.text,
      termsImages: settings.termsIds.map(imageUrl),
    };
    if (status.wave) {
      answer.wave = {
        name: status.wave.name,
        fullPayment: status.wave.fullPayment,
        deposit: status.wave.deposit,
        deadline: status.wave.deadline.text,
        refunds: status.wave.refunds,
        policyImages: status.wave.imageIds.map(imageUrl),
      };
    }
    return answer;
  });
}

function doPost(e) {
  return run(function () {
    const data = JSON.parse(e.postData.contents);
    if (data.action === 'upload') {
      if (!currentStatus(readAllRows(), readSettings()).wave) return { ok: false, error: 'CLOSED' };
      return saveFile(data);
    }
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

    // The website answers WAVE_FULL by loading the current wave and its prices
    const settings = readSettings();
    const wave = currentStatus(rows, settings).wave;
    if (!wave || !same(wave.name, data.wave)) return { ok: false, error: 'WAVE_FULL' };
    const amount = answers['Payment Option'] === 'Deposit' ? wave.deposit : wave.fullPayment;
    if (Number(answers['Amount (EGP)']) !== amount) return { ok: false, error: 'WAVE_FULL' };

    // Waves that aren't active don't count, so people from a cancelled wave can register again
    const isDuplicate = activeRows(rows, settings).some(function (row) {
      return same(row['Email Address'], answers['Email Address']) || same(row['Phone Number'], answers['Phone Number']);
    });
    if (isDuplicate) return { ok: false, error: 'DUPLICATE' };

    const values = Object.assign({}, answers, {
      'Timestamp': new Date(),
      'Wave': wave.name,
      'Phone Number': "'" + answers['Phone Number'], // keeps the leading zero
      'Kindly upload your National ID': fileLink(data.nationalIdFile),
      'Proof of Payment': [].concat(data.proofFile).map(fileLink).join('\n'), // one link per receipt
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

function readAllRows() {
  const sheet = getSheet();
  return readRows(sheet, findColumns(sheet));
}

// ---- Waves ----

// The first active wave whose deadline hasn't passed and that still has seats
function currentStatus(rows, settings) {
  const now = Utilities.formatDate(new Date(), TIME_ZONE, 'yyyy-MM-dd HH:mm');
  if (now < settings.opensOn.key) return { state: 'soon' };

  const allTaken = activeRows(rows, settings).length;
  let allSeats = 0;
  let allEnded = true;
  for (const wave of settings.waves) {
    if (!wave.active) continue;
    allSeats += wave.seats;
    if (now > wave.deadline.key) continue;
    allEnded = false;
    const taken = rows.filter(function (row) { return same(row['Wave'], wave.name); }).length;
    const hasSeats = settings.carryOver ? allTaken < allSeats : taken < wave.seats;
    if (hasSeats) return { state: 'open', wave: wave };
  }
  return { state: allEnded ? 'ended' : 'full' };
}

// Test answers sent through the Google Form have no wave, so they are left out too
function activeRows(rows, settings) {
  return rows.filter(function (row) {
    return settings.waves.some(function (wave) { return wave.active && same(wave.name, row['Wave']); });
  });
}

// A mistake in the tabs stops with an error: the website then asks people to try again later,
// which is better than showing a wrong price.
function readSettings() {
  const values = {};
  readTab(SETTINGS_TAB).forEach(function (row) { values[clean(row[0])] = row[1]; });
  const setting = function (name) {
    if (!(clean(name) in values)) throw new Error('"' + name + '" is missing in the ' + SETTINGS_TAB + ' tab');
    return values[clean(name)];
  };

  const waves = readTab(WAVES_TAB).filter(function (row) { return String(row[0]).trim(); }).map(function (row) {
    const name = String(row[0]).trim();
    const wave = {
      name: name,
      active: yesNo(row[1], name + ' Active'),
      seats: wholeNumber(row[2], name + ' Seats'),
      fullPayment: wholeNumber(row[3], name + ' Full payment'),
      deposit: wholeNumber(row[4], name + ' Deposit'),
      deadline: readDate(row[5], '23:59', name + ' Deadline'),
      refunds: [75, 50, 25].map(function (percent, i) {
        const day = row[6 + i];
        if (!clean(day)) return null; // empty or "--"
        return { percent: percent, until: readDate(day, '23:59', name + ' ' + percent + '% refund').text };
      }).filter(Boolean),
      imageIds: driveIds(row[9], name + ' Policy image links'),
    };
    if (wave.deposit > wave.fullPayment) throw new Error(name + ': the deposit is more than the full payment');
    return wave;
  });
  waves.forEach(function (wave, i) {
    if (waves.findIndex(function (other) { return same(other.name, wave.name); }) !== i) {
      throw new Error(wave.name + ' is in the ' + WAVES_TAB + ' tab twice');
    }
  });

  return {
    waves: waves,
    opensOn: readDate(setting('Payments open on'), '00:00', 'Payments open on'),
    carryOver: yesNo(setting('Carry over unsold seats'), 'Carry over unsold seats'),
    termsIds: driveIds(setting('Terms & Conditions image link'), 'Terms & Conditions image link'),
  };
}

function readTab(name) {
  const tab = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name);
  if (!tab) throw new Error('The ' + name + ' tab is missing. Run setup.');
  return tab.getDataRange().getValues().slice(1);
}

function addTab(name, rows) {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  if (book.getSheetByName(name)) return;
  const tab = book.insertSheet(name, book.getSheets().length);
  // Plain text, so Sheets can't turn 03/01/2027 into 1 March
  tab.getRange(1, 1, 50, rows[0].length).setNumberFormat('@');
  tab.getRange(1, 1, rows.length, rows[0].length).setValues(rows.map(function (row) { return row.map(String); }));
  tab.getRange(1, 1, 1, rows[0].length).setFontWeight('bold');
  tab.setFrozenRows(1);
}

function yesNo(value, label) {
  const answer = clean(value);
  if (answer === 'yes' || answer === 'true') return true;
  if (answer === 'no' || answer === 'false') return false;
  throw new Error(label + ' must be Yes or No');
}

function wholeNumber(value, label) {
  const text = String(value).replace(/[,\s]/g, '');
  if (!/^\d+$/.test(text) || Number(text) === 0) throw new Error(label + ' must be a whole number above 0');
  return Number(text);
}

// A dd/mm/yyyy day, and a key to compare it with the time now in Cairo
function readDate(value, time, label) {
  const text = value instanceof Date
    ? Utilities.formatDate(value, SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone(), 'dd/MM/yyyy')
    : String(value).trim();
  const parts = text.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (parts) {
    const day = ('0' + parts[1]).slice(-2);
    const month = ('0' + parts[2]).slice(-2);
    const date = new Date(Date.UTC(Number(parts[3]), Number(month) - 1, Number(day)));
    if (date.getUTCDate() === Number(day) && date.getUTCMonth() === Number(month) - 1) {
      return { text: day + '/' + month + '/' + parts[3], key: parts[3] + '-' + month + '-' + day + ' ' + time };
    }
  }
  throw new Error(label + ' must be a date like 15/01/2027');
}

// One or more Drive links in a cell, separated by spaces, commas or new lines
function driveIds(value, label) {
  return String(value).split(/[\s,]+/).filter(Boolean).map(function (link) {
    const id = link.match(/(?:\/d\/|[?&]id=)([\w-]{20,})/);
    if (!id) throw new Error(label + ': "' + link + '" is not the link of a Drive file');
    return id[1];
  });
}

function imageUrl(id) {
  return 'https://drive.google.com/thumbnail?id=' + id + '&sz=w1600';
}

// ---- Helpers ----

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

After changing the script, use **Deploy → Manage deployments → Edit → New version**. Saving isn't
enough, and **New deployment** would create a different URL that the website doesn't know.

## 4. Change waves, prices, dates and policy images

Edit the **Waves** and **Payment Settings** tabs, not the script. The wave values at the top of the
script are only what `setup` writes the first time. Changes count straight away, with no deploy, and
open pages pick them up within about a minute.

- **Moving to a wave by hand**: set **Active** to `No` for the waves before it.
- **Active**: `No` skips a wave completely. Its old payments don't take seats, and those people can
  register again. Leave it on `Yes` for a wave that simply ended.
- **Dates**: dd/mm/yyyy. A deadline day counts until 11:59 PM, Cairo time.
- **Image links**: Drive links of images shared as "Anyone with the link: Viewer". A cell can hold
  several, separated by new lines. When a price or date changes, update the wave's image too. Without a Terms & Conditions link the website shows its own copy.
- Don't rename a wave once people have paid for it: its payments are counted by name.
- **Carry over unsold seats**: `Yes` gives a wave the seats earlier active waves didn't sell.

Afterwards run **checkSettings** in Apps Script. It names any mistake, and the wave that is open. With
a mistake in the tabs, the payment page shows "Please try again" instead of a wrong price.

**resetWaves** puts both tabs back to the values at the top of the script and loses every change made in
them. Payments are not touched. Normally you never need it.

## 5. What happens when the wave changes

A wave closes when its deadline passes or its seats are filled, and the next active one opens by itself.
Someone who is filling in the form at that moment:

- sees a popup with the new prices, and the difference to pay if they already paid the old price;
- keeps their answers and receipts, but has to choose the payment option again;
- can't send the old receipt alone if the price went up: they add the one for the difference too. The
  form takes up to 5 receipts, and their links go in the same cell.

**Amount (EGP)** is then the new wave's full amount, so check that the receipts add up to it.

What counts is when the payment is **saved**, not when Submit is pressed. The script checks the wave and
the price again at that moment, one submission at a time, so nothing is saved under a closed wave and two
people can't take the same last seat. Someone who submits seconds before midnight can therefore end up in
the next wave: their receipt shows when they paid.

If all waves are closed, the page asks people who already paid to email their proof of payment.

## 6. Where the code is

| File | What it does |
| --- | --- |
| `src/pages/payment.tsx` | The page, the popup and the check for a new wave every minute |
| `src/pages/api/payment-status.ts` | Current wave, for the page |
| `src/pages/api/payment-upload.ts` | Saves one file to Drive |
| `src/pages/api/submit-payment.ts` | Checks the answers and saves the payment |
| `src/lib/server/payment.ts` | Talks to the script |
| `src/lib/ic27Payment.ts` | Choices, limits and checks the page and API share |
| `src/lib/ic27Waves.ts` | Telda and InstaPay details, and the preview's copy of the waves |

## Something is wrong

| What you see | What to check |
| --- | --- |
| "Please Try Again" on the page | Run **checkSettings**. If it's fine, check that the latest script is deployed and that `PAYMENT_WEBHOOK_URL` in Vercel is its URL. A single slow answer from Google fixes itself within a minute |
| The page shows the wrong wave | The **Active**, **Deadline** and **Seats** columns of the **Waves** tab |
| A policy image doesn't show | The image's sharing: "Anyone with the link: Viewer" |
| "Already been sent" for a real person | Their email or phone is already in an active wave. Delete the old row if it was a mistake or a test |

After testing on the live site, delete the test rows (each takes a seat) and the test files.

## Good to know

- The form asks for proof of payment in a different section for each payment method, so the sheet
  has a proof column for each. The script puts each receipt in its method's column: the column whose
  title names the method, or else the first proof column for Telda and the second for Instapay.
- Keep the Google Form itself closed, so everyone pays through the website. Answers sent through the
  form have no **Wave**, so they don't take a seat.
- Each website payment takes one seat. If a payment turns out to be invalid, delete its row to free
  the seat and let that person submit again.
- The script finds the form's columns by their words ("proof", "national id", "phone" and so on), so
  small differences in a question's title are fine. Don't put those words in other questions. You can
  add your own columns to the right.
- Without `PAYMENT_WEBHOOK_URL`, `npm run dev` runs the page as a preview that saves nothing. Open
  `/payment?date=2027-01-05` to see it on a given day. The preview uses the waves in
  `src/lib/ic27Waves.ts`, which can differ from the spreadsheet.
