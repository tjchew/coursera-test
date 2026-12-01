// Google Apps Script for the free checklist book leads (newlaunch.rsvp homepage).
// Setup (once): new Google Sheet > Extensions > Apps Script > paste this > Deploy > New deployment >
// type "Web app", Execute as "Me", Who has access "Anyone" > Deploy > copy the /exec URL.
// Then put that URL in the home-page Worker as variable LEAD_HOOK (Settings > Variables and secrets).
const NOTIFY = Session.getEffectiveUser().getEmail(); // emails the sheet owner; change to another address if you prefer
function doPost(e) {
  const d = JSON.parse(e.postData.contents || "{}");
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
  if (sh.getLastRow() === 0) sh.appendRow(["Time (SGT)", "Name", "Mobile", "Email", "Consent", "Book", "Page", "IP"]);
  const t = Utilities.formatDate(new Date(d.time || Date.now()), "Asia/Singapore", "yyyy-MM-dd HH:mm");
  // a leading apostrophe stops Sheets from treating values as formulas or numbers
  const safe = v => "'" + String(v || "").slice(0, 200);
  sh.appendRow([t, safe(d.name), safe(d.mobile), safe(d.email), d.consent || "", d.book || "", d.page || "", d.ip || ""]);
  MailApp.sendEmail(NOTIFY, "New checklist lead: " + d.name,
    `${d.name} downloaded the ${d.book}.\n\nMobile: ${d.mobile}\nWhatsApp: https://wa.me/65${d.mobile}\nEmail: ${d.email}\nTime: ${t}\n\nSheet: ${SpreadsheetApp.getActiveSpreadsheet().getUrl()}`);
  return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(ContentService.MimeType.JSON);
}
