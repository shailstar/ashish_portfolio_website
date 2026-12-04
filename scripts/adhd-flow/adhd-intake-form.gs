/**
 * Adult ADHD assessment: screening form + tracker (Google Apps Script)
 *
 * What it makes
 *   - A Google Form: a few questions about the patient, then the ASRS v1.1 (18 items), then consent.  (Step 1)
 *   - A "Tracker" tab: one row per form, with the ASRS scored, flags, and a Status dropdown.
 *   - An "ADHD assessment" menu: click a patient's row and it opens the right WhatsApp message
 *     with their name, booking link and slot filled in, and updates their Status.  (Steps 3 and 4)
 *   - An email to you whenever a new form comes in.
 *
 * Setup (once)
 *   1. Create a blank Google Sheet, e.g. "ADHD Assessment Tracker".
 *   2. Extensions -> Apps Script. Delete the sample code, paste this whole file, click Save.
 *   3. Go back to the sheet and reload it. A menu called "ADHD assessment" appears.
 *   4. ADHD assessment -> "Set up (run once)". Allow the permissions Google asks for.
 *   5. The form link is in the "Setup" tab. Paste it into the /adhd WhatsApp quick reply.
 *
 * Do not rename the column headings in the Tracker tab: the menu finds columns by their heading.
 */

const CONFIG = {
  site: 'https://drashishyadav.com',
  whatsappNumber: '917976304658',
  replyTime: 'usually within 2 working days',
  emailOnNewForm: true, // set to false to stop the email on each new form
}

const SIGN_OFF = 'Dr. Ashish Yadav'
const POLICY_URL = CONFIG.site + '/cancellation-policy'
const CRISIS_LINE =
  'If you are in crisis or having thoughts of harming yourself, call 112 or Tele-MANAS on 14416 (free, 24×7), or go to the nearest emergency.'

// Booking-page modes (src/data/booking.js) and the matching form answers
const MODES = {
  online: { form: 'Online (Google Meet)', label: 'Online' },
  jhotwara: { form: 'In person: Jhotwara clinic (Shri Ram Hospital)', label: 'Jhotwara clinic' },
  vaishali: { form: 'In person: Vaishali Nagar clinic (Asha Clinic)', label: 'Vaishali Nagar clinic' },
}
const MODE_UNSURE = 'Not sure yet'

const CLINIC_LINES = {
  jhotwara:
    'Shri Ram Hospital, A-261, Hanuman Road, Tara Nagar-A, Jhotwara, Jaipur 302012 (near Ganesh Mandir, opposite Reliance Mart)\n' +
    'Map: https://maps.app.goo.gl/CDCSPwMR3seGBLSo6',
  vaishali:
    'Asha Clinic, 69, Sirsi Road, Officers Campus Extension, Khatipura, Vaishali Nagar, Jaipur 302012 (near the petrol pump, opposite DMart)\n' +
    'Map: https://www.google.com/maps/search/?api=1&query=' +
    encodeURIComponent('Asha Clinic, 69, Sirsi Road, Khatipura, Vaishali Nagar, Jaipur 302012'),
}

// ---- ASRS v1.1 (World Health Organization) ----
// "from" is the first answer that falls in the shaded (positive) box on the official checklist.
const SCALE = ['Never', 'Rarely', 'Sometimes', 'Often', 'Very often']
const SOMETIMES = 2
const OFTEN = 3

const ASRS = [
  // Part A: the screener
  { from: SOMETIMES, text: 'How often do you have trouble wrapping up the final details of a project, once the challenging parts have been done?' },
  { from: SOMETIMES, text: 'How often do you have difficulty getting things in order when you have to do a task that requires organization?' },
  { from: SOMETIMES, text: 'How often do you have problems remembering appointments or obligations?' },
  { from: OFTEN, text: 'When you have a task that requires a lot of thought, how often do you avoid or delay getting started?' },
  { from: OFTEN, text: 'How often do you fidget or squirm with your hands or feet when you have to sit down for a long time?' },
  { from: OFTEN, text: 'How often do you feel overly active and compelled to do things, like you were driven by a motor?' },
  // Part B
  { from: OFTEN, text: 'How often do you make careless mistakes when you have to work on a boring or difficult project?' },
  { from: OFTEN, text: 'How often do you have difficulty keeping your attention when you are doing boring or repetitive work?' },
  { from: SOMETIMES, text: 'How often do you have difficulty concentrating on what people say to you, even when they are speaking to you directly?' },
  { from: OFTEN, text: 'How often do you misplace or have difficulty finding things at home or at work?' },
  { from: OFTEN, text: 'How often are you distracted by activity or noise around you?' },
  { from: SOMETIMES, text: 'How often do you leave your seat in meetings or other situations in which you are expected to remain seated?' },
  { from: OFTEN, text: 'How often do you feel restless or fidgety?' },
  { from: OFTEN, text: 'How often do you have difficulty unwinding and relaxing when you have time to yourself?' },
  { from: OFTEN, text: 'How often do you find yourself talking too much when you are in social situations?' },
  { from: SOMETIMES, text: "When you're in a conversation, how often do you find yourself finishing the sentences of the people you are talking to, before they can finish them themselves?" },
  { from: OFTEN, text: 'How often do you have difficulty waiting your turn in situations when turn taking is required?' },
  { from: SOMETIMES, text: 'How often do you interrupt others when they are busy?' },
]

// ---- Tracker ----
const COLUMNS = [
  ['submitted', 'Submitted'],
  ['name', 'Name'],
  ['phone', 'WhatsApp'],
  ['age', 'Age'],
  ['city', 'City'],
  ['mode', 'Mode'],
  ['date', 'Date or deadline'],
  ['patient', 'Already a patient'],
  ['why', 'Why now'],
  ['partA', 'ASRS Part A (shaded /6)'],
  ['screen', 'Screen'],
  ['partB', 'ASRS Part B (shaded /12)'],
  ['total', 'ASRS total (/72)'],
  ['flags', 'Flags'],
  ['status', 'Status'],
  ['slot', 'Slot'],
  ['meet', 'Meet link'],
  ['notes', 'Notes'],
]

const STATUSES = [
  'New',
  'Reviewed',
  'Suitable: link sent',
  'Consultation first: sent',
  'Under 18: sent',
  'Booked and paid',
  'Confirmed: sent',
  'Seen',
  'Report sent',
  'Closed',
]

// =====================================================================
// Menu
// =====================================================================

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('ADHD assessment')
    .addItem('3A  Suitable: send booking link', 'msgSuitable')
    .addItem('3B  Consultation first', 'msgConsultFirst')
    .addItem('3C  Under 18', 'msgUnder18')
    .addSeparator()
    .addItem('4  Confirmed: online', 'msgConfirmedOnline')
    .addItem('4  Confirmed: Jhotwara clinic', 'msgConfirmedJhotwara')
    .addItem('4  Confirmed: Vaishali Nagar clinic', 'msgConfirmedVaishali')
    .addSeparator()
    .addItem('Set up (run once)', 'setup')
    .addToUi()
}

// =====================================================================
// Setup
// =====================================================================

function setup() {
  const ui = SpreadsheetApp.getUi()
  const props = PropertiesService.getScriptProperties()
  if (props.getProperty('formId')) {
    ui.alert('Setup has already run. The form link is in the Setup tab.')
    return
  }

  const ss = SpreadsheetApp.getActiveSpreadsheet()
  const built = buildForm_()
  const form = built.form

  form.setDestination(FormApp.DestinationType.SPREADSHEET, ss.getId()) // raw answers, kept as a backup
  buildTracker_(ss)
  ScriptApp.newTrigger('onIntakeSubmit').forForm(form).onFormSubmit().create()

  let link = form.getPublishedUrl()
  try {
    link = form.shortenFormUrl(link)
  } catch (err) {
    // keep the long link
  }

  props.setProperties({
    formId: form.getId(),
    spreadsheetId: ss.getId(),
    itemIds: JSON.stringify(built.ids),
  })

  const setupSheet = ss.getSheetByName('Setup') || ss.insertSheet('Setup')
  setupSheet.getRange(1, 1, 4, 2).setValues([
    ['Form link to send patients', link],
    ['Edit the form', form.getEditUrl()],
    ['How to use', 'New forms appear in the Tracker tab. Click a patient\'s row, then choose a message from the ADHD assessment menu.'],
    ['Note', 'Do not rename the column headings in the Tracker tab.'],
  ])
  setupSheet.getRange('A1:A4').setFontWeight('bold')
  setupSheet.autoResizeColumn(1)

  ui.alert('Done.\n\nForm link:\n' + link + '\n\nIt is also in the Setup tab. Paste it into the /adhd WhatsApp quick reply.')
}

function buildForm_() {
  const form = FormApp.create('Adult ADHD Assessment: Screening Form')
  form
    .setDescription(
      'This form helps Dr. Ashish Yadav decide whether a full adult ADHD assessment is the right next step for you. ' +
        'It has a few questions about you, then the ASRS v1.1 (Adult ADHD Self-Report Scale, World Health Organization). ' +
        'It takes about 10 minutes.\n\n' +
        'On its own, this form cannot diagnose ADHD. Your answers are seen only by the doctor.\n\n' +
        'This form is not checked round the clock. ' + CRISIS_LINE
    )
    .setConfirmationMessage(
      'Thank you. Your answers have reached Dr. Ashish Yadav, and you will get a reply on WhatsApp, ' + CONFIG.replyTime + '.\n\n' +
        'You can also send a quick WhatsApp message to say you have finished: https://wa.me/' + CONFIG.whatsappNumber +
        '?text=' + encodeURIComponent("I've filled in the ADHD screening form.")
    )
    .setAllowResponseEdits(false)
    .setPublishingSummary(false)
    .setShowLinkToRespondAgain(false)
    .setProgressBar(true)
  if (typeof form.setPublished === 'function') form.setPublished(true) // newer forms can start unpublished

  const ids = {}

  // ---- About you ----
  ids.name = form.addTextItem().setTitle('Full name').setRequired(true).getId()

  ids.phone = form
    .addTextItem()
    .setTitle('WhatsApp number')
    .setHelpText('The number you messaged from. Add the country code if it is not an Indian number.')
    .setValidation(
      FormApp.createTextValidation()
        .setHelpText('Please enter a phone number, e.g. a 10-digit mobile number.')
        .requireTextMatchesPattern('^\\+?[0-9 ()-]{10,18}$')
        .build()
    )
    .setRequired(true)
    .getId()

  ids.age = form
    .addTextItem()
    .setTitle('Age')
    .setValidation(
      FormApp.createTextValidation().setHelpText('Please enter your age in years, as a number.').requireNumberBetween(1, 100).build()
    )
    .setRequired(true)
    .getId()

  ids.city = form.addTextItem().setTitle('City').setRequired(true).getId()

  ids.mode = form
    .addMultipleChoiceItem()
    .setTitle('How would you like the assessment?')
    .setChoiceValues([MODES.online.form, MODES.jhotwara.form, MODES.vaishali.form, MODE_UNSURE])
    .setRequired(true)
    .getId()

  ids.date = form
    .addParagraphTextItem()
    .setTitle('Do you have a preferred date, or a date by which you need the report?')
    .setHelpText('For example, for work or studies. Leave blank if not.')
    .getId()

  ids.patient = form
    .addMultipleChoiceItem()
    .setTitle('Are you already under Dr. Ashish Yadav\'s care?')
    .setChoiceValues(['Yes', 'No'])
    .setRequired(true)
    .getId()

  ids.why = form
    .addParagraphTextItem()
    .setTitle('In a few lines, what made you think about ADHD now?')
    .setHelpText('Optional.')
    .getId()

  // ---- ASRS ----
  const instructions = 'For each question, choose the answer that best describes how you have felt and behaved over the past 6 months.'
  ASRS.forEach((q, i) => {
    if (i === 0) form.addPageBreakItem().setTitle('ASRS v1.1: Part A').setHelpText(instructions)
    if (i === 6) form.addPageBreakItem().setTitle('ASRS v1.1: Part B').setHelpText(instructions)
    ids['asrs' + (i + 1)] = form
      .addMultipleChoiceItem()
      .setTitle(i + 1 + '. ' + q.text)
      .setChoiceValues(SCALE)
      .setRequired(true)
      .getId()
  })

  // ---- Consent ----
  form.addPageBreakItem().setTitle('Consent')
  ids.consent = form
    .addCheckboxItem()
    .setTitle('Consent')
    .setChoiceValues([
      'I agree that Dr. Ashish Yadav may use my answers to decide whether the assessment suits me, keep them securely, and contact me on WhatsApp about it.',
    ])
    .setRequired(true)
    .getId()

  return { form, ids }
}

function buildTracker_(ss) {
  const sheet = ss.getSheetByName('Tracker') || ss.insertSheet('Tracker', 0)
  const width = COLUMNS.length
  sheet
    .getRange(1, 1, 1, width)
    .setValues([COLUMNS.map((c) => c[1])])
    .setFontWeight('bold')
    .setBackground('#e8efe9')
  sheet.setFrozenRows(1)

  const status = COLUMNS.findIndex((c) => c[0] === 'status') + 1
  sheet
    .getRange(2, status, 999, 1)
    .setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(STATUSES, true).setAllowInvalid(false).build())

  const blank = ss.getSheetByName('Sheet1')
  if (blank && blank.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(blank)
}

// =====================================================================
// New form -> Tracker row (+ email)
// =====================================================================

function onIntakeSubmit(e) {
  const props = PropertiesService.getScriptProperties()
  const ids = JSON.parse(props.getProperty('itemIds'))

  const byId = {}
  e.response.getItemResponses().forEach((r) => {
    byId[r.getItem().getId()] = r.getResponse()
  })
  const get = (key) => {
    const v = byId[ids[key]]
    return Array.isArray(v) ? v.join(', ') : String(v || '').trim()
  }

  // ASRS scoring
  const answers = ASRS.map((q, i) => SCALE.indexOf(get('asrs' + (i + 1))))
  const shaded = answers.map((a, i) => a >= ASRS[i].from)
  const partA = shaded.slice(0, 6).filter(Boolean).length
  const partB = shaded.slice(6).filter(Boolean).length
  const total = answers.reduce((sum, a) => sum + Math.max(a, 0), 0)
  const screen = partA >= 4 ? 'Positive' : 'Negative'

  const flags = []
  if (Number(get('age')) < 18) flags.push('Under 18')
  if (get('patient') === 'Yes') flags.push('Already a patient')
  if (get('date')) flags.push('Date or deadline')

  const row = {
    submitted: e.response.getTimestamp(),
    name: get('name'),
    phone: "'" + normalisePhone_(get('phone')), // apostrophe keeps it as text
    age: get('age'),
    city: get('city'),
    mode: get('mode'),
    date: get('date'),
    patient: get('patient'),
    why: get('why'),
    partA: partA,
    screen: screen,
    partB: partB,
    total: total,
    flags: flags.join(', '),
    status: 'New',
  }

  const ss = SpreadsheetApp.openById(props.getProperty('spreadsheetId'))
  const sheet = ss.getSheetByName('Tracker')
  const lock = LockService.getScriptLock()
  lock.waitLock(20000)
  try {
    const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0]
    sheet.appendRow(
      headers.map((h) => {
        const col = COLUMNS.find((c) => c[1] === h)
        return col && col[0] in row ? row[col[0]] : ''
      })
    )
  } finally {
    lock.releaseLock()
  }

  if (CONFIG.emailOnNewForm) {
    MailApp.sendEmail(
      Session.getEffectiveUser().getEmail(),
      'New ADHD screening form: ' + row.name,
      [
        'Name: ' + row.name,
        'Age: ' + row.age + '   Mode: ' + row.mode,
        'ASRS Part A: ' + partA + '/6 shaded (' + screen + ')   Part B: ' + partB + '/12',
        flags.length ? 'Flags: ' + row.flags : '',
        '',
        'Tracker: ' + ss.getUrl(),
      ].join('\n')
    )
  }
}

function normalisePhone_(raw) {
  let digits = String(raw).replace(/\D/g, '')
  if (digits.length === 11 && digits[0] === '0') digits = digits.slice(1)
  if (digits.length === 10) digits = '91' + digits
  return digits
}

// =====================================================================
// Messages (keep in step with whatsapp-templates.md)
// =====================================================================

function msgSuitable() {
  const r = selectedRow_()
  if (!r) return
  const mode = modeKey_(r.get('mode'))
  const keys = mode ? [mode] : ['online', 'jhotwara', 'vaishali']
  const links = keys.map((k) => MODES[k].label + ': ' + CONFIG.site + '/book?type=adhd&mode=' + k)

  const text = [
    'Hello ' + firstName_(r) + ', thank you for filling in the form.',
    '',
    "I've gone through your answers, and a full adult ADHD assessment is a reasonable next step for you.",
    '',
    '*What it includes*',
    '• A 60-minute evaluation with me, covering your childhood, studies, work and relationships',
    '• Checks for conditions that can look like ADHD',
    '• A written report with the findings and next steps',
    '',
    '*Fee:* ₹3,500 online (Google Meet), ₹4,000 in person in Jaipur',
    '',
    '*Pick a time and pay here:*',
    links.join('\n'),
    '',
    'A slot left unpaid for 2 hours is released. Once your appointment is confirmed the fee is non-refundable, so please read the policy first: ' + POLICY_URL,
    '',
    'A screening form cannot diagnose ADHD. The assessment may show ADHD, point to something else, or need more time before a clear answer.',
    '',
    SIGN_OFF,
  ].join('\n')
  showMessage_(r, text, 'Suitable: link sent')
}

function msgConsultFirst() {
  const r = selectedRow_()
  if (!r) return
  const ui = SpreadsheetApp.getUi()
  const res = ui.prompt(
    'What should be looked at first?',
    'This finishes the sentence "I\'d suggest we first look at ...". For example: your sleep',
    ui.ButtonSet.OK_CANCEL
  )
  if (res.getSelectedButton() !== ui.Button.OK) return
  const reason = res.getResponseText().trim() || '[what stood out]'

  const text = [
    'Hello ' + firstName_(r) + ', thank you for filling in the form.',
    '',
    "I've gone through your answers. Before a full ADHD assessment, I'd suggest we first look at " + reason +
      ' in a regular consultation. These can cause the same problems with focus and memory as ADHD, and the ADHD question is easier to answer clearly once they have been looked at.',
    '',
    'A first consultation is ₹800 for 30 minutes or ₹1,500 for 60 minutes, online or in person:',
    CONFIG.site + '/book?type=first',
    '',
    'If ADHD still seems likely after that, we can plan the full assessment then.',
    '',
    SIGN_OFF,
  ].join('\n')
  showMessage_(r, text, 'Consultation first: sent')
}

function msgUnder18() {
  const r = selectedRow_()
  if (!r) return
  const text = [
    'Hello, thank you for filling in the form.',
    '',
    'The adult ADHD assessment is for people aged 18 and over. Children and teenagers are assessed differently, and always with a parent or guardian present.',
    '',
    'For someone under 18, the first step is a 60-minute consultation with them and a parent or guardian: ₹1,500, online or in person. A parent or guardian can book it here:',
    CONFIG.site + '/book?type=first&duration=60',
    '',
    'If you are under 18 yourself, please share this message with a parent or guardian.',
    '',
    SIGN_OFF,
  ].join('\n')
  showMessage_(r, text, 'Under 18: sent')
}

function msgConfirmedOnline() {
  confirmed_('online')
}
function msgConfirmedJhotwara() {
  confirmed_('jhotwara')
}
function msgConfirmedVaishali() {
  confirmed_('vaishali')
}

function confirmed_(mode) {
  const r = selectedRow_()
  if (!r) return
  const slot = askIfBlank_(r, 'slot', 'Date and time of the appointment', 'For example: Saturday 12 December, 5:00 PM')
  if (slot === null) return

  let lines
  if (mode === 'online') {
    const meet = askIfBlank_(r, 'meet', 'Google Meet link', 'Paste the link, or leave blank to add it in WhatsApp.')
    if (meet === null) return
    lines = [
      'Hello ' + firstName_(r) + ', your adult ADHD assessment is confirmed.',
      '',
      '*When:* ' + slot,
      '*Where:* Google Meet. Link: ' + (meet || '[MEET LINK]'),
      '',
      '*Before the appointment*',
      '• Find a quiet, private place with a steady connection, and keep your camera on',
      "• If you have old school report cards or teachers' remarks, keep them handy",
      '• If a parent, partner or sibling knows you well, it helps if they can join for the last 10–15 minutes',
      '• Keep a list of any medicines you take',
      '',
      "The session ends at the booked time, so please join on time. You can reschedule once, free, with at least 24 hours' notice by messaging here. Full policy: " + POLICY_URL,
    ]
  } else {
    lines = [
      'Hello ' + firstName_(r) + ', your adult ADHD assessment is confirmed.',
      '',
      '*When:* ' + slot,
      '*Where:* ' + CLINIC_LINES[mode],
      '',
      '*Please bring*',
      "• Old school report cards or teachers' remarks, if you have them",
      '• A list of any medicines you take',
      '• If possible, a parent, partner or sibling who knows you well, for the last 10–15 minutes',
      '',
      "Please arrive 10 minutes early. The session ends at the booked time. You can reschedule once, free, with at least 24 hours' notice by messaging here. Full policy: " + POLICY_URL,
    ]
  }
  showMessage_(r, lines.concat(['', SIGN_OFF]).join('\n'), 'Confirmed: sent')
}

// =====================================================================
// Helpers
// =====================================================================

function selectedRow_() {
  const ui = SpreadsheetApp.getUi()
  const sheet = SpreadsheetApp.getActiveSheet()
  const rowNum = sheet.getActiveRange().getRow()
  if (sheet.getName() !== 'Tracker' || rowNum < 2) {
    ui.alert("Click a patient's row in the Tracker tab first.")
    return null
  }
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0]
  const values = sheet.getRange(rowNum, 1, 1, headers.length).getValues()[0]
  const col = (key) => headers.indexOf(COLUMNS.find((c) => c[0] === key)[1])

  const row = {
    rowNum: rowNum,
    get: (key) => String(values[col(key)] || '').trim(),
    set: (key, value) => sheet.getRange(rowNum, col(key) + 1).setValue(value),
  }
  if (!row.get('phone')) {
    ui.alert('This row has no WhatsApp number.')
    return null
  }
  return row
}

// Returns the cell's value, or asks for it and saves it. null means the user cancelled.
function askIfBlank_(r, key, title, hint) {
  const existing = r.get(key)
  if (existing) return existing
  const ui = SpreadsheetApp.getUi()
  const res = ui.prompt(title, hint, ui.ButtonSet.OK_CANCEL)
  if (res.getSelectedButton() !== ui.Button.OK) return null
  const value = res.getResponseText().trim()
  if (value) r.set(key, value)
  return value
}

function modeKey_(answer) {
  return Object.keys(MODES).find((k) => MODES[k].form === answer) || null
}

function firstName_(r) {
  return r.get('name').split(/\s+/)[0] || 'there'
}

function showMessage_(r, text, status) {
  const phone = r.get('phone').replace(/\D/g, '')
  const t = HtmlService.createTemplate(DIALOG_HTML)
  t.text = text
  t.url = 'https://wa.me/' + phone + '?text=' + encodeURIComponent(text)
  t.row = r.rowNum
  t.status = status
  SpreadsheetApp.getUi().showModalDialog(t.evaluate().setWidth(560).setHeight(560), 'WhatsApp message for ' + r.get('name'))
}

// Called from the dialog when "Open in WhatsApp" is clicked
function markStatus(row, status) {
  if (STATUSES.indexOf(status) === -1 || row < 2) return
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Tracker')
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0]
  sheet.getRange(row, headers.indexOf('Status') + 1).setValue(status)
}

const DIALOG_HTML = `
<div style="font-family: Arial, sans-serif; font-size: 13px; color: #222">
  <p style="margin-top: 0">Check the message, then open it in WhatsApp. You can still edit it there before you send it.</p>
  <textarea readonly style="width: 100%; height: 380px; font: inherit; padding: 8px; box-sizing: border-box"><?= text ?></textarea>
  <p>
    <a href="<?= url ?>" target="_blank" onclick="sent()"
       style="display: inline-block; padding: 10px 18px; background: #25d366; color: #fff; border-radius: 20px; text-decoration: none; font-weight: bold">
      Open in WhatsApp
    </a>
  </p>
  <p style="color: #666">Opening it sets this row's status to "<?= status ?>".</p>
</div>
<script>
  function sent() {
    google.script.run.withSuccessHandler(function () { google.script.host.close() }).markStatus(<?!= row ?>, <?!= JSON.stringify(status) ?>)
  }
</script>
`
