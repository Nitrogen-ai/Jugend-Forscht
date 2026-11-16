/**
 * Jugend forscht AG – Forschungs- und Laborjournal
 * =================================================
 *
 * Legt ein Google Formular an, das die AG-Teams in jeder Sitzung
 * ausfüllen: einmalig die Projekt-Stammdaten (angelehnt an die
 * offiziellen Jugend-forscht-Sparten und Fachgebiete,
 * https://www.jugend-forscht.de/teilnahme.html), danach in jeder
 * Sitzung einen Journal-Eintrag mit Forschungsfrage, Vorgehen,
 * Ergebnissen und den nächsten Schritten.
 *
 * Nach jeder Abgabe:
 *  - werden die Projekt-Stammdaten in einem Index-Tabellenblatt
 *    "Projekte" aktuell gehalten (ein Datensatz pro Projekt),
 *  - wird ein chronologisches Journal-Tabellenblatt je Projekt
 *    neu aufgebaut (druckbar, wie ein klassisches Laborjournal),
 *  - bekommt das Team eine E-Mail mit Kurz-Rückmeldung UND einem
 *    persönlichen, vorausgefüllten Formular-Link für die nächste
 *    Sitzung: Stammdaten sind schon ausgefüllt, die "Forschungsfrage
 *    dieser Sitzung" ist bereits mit den "nächsten Schritten" von
 *    heute vorbelegt. So bleibt der rote Faden über viele Sitzungen
 *    erhalten, ganz ohne dass die Gruppen Stammdaten erneut abtippen.
 *
 * Einrichtung: siehe README.md im selben Ordner.
 */

// ---------------------------------------------------------------------
// Konfiguration
// ---------------------------------------------------------------------

var CONFIG = {
  FORM_TITLE: 'Jugend forscht AG – Forschungs- und Laborjournal',
  SPREADSHEET_TITLE: 'Jugend forscht AG – Laborjournal (Antworten)',
  RAW_RESPONSES_SHEET: 'Formularantworten 1', // Standardname, den Google Forms vergibt
  PROJECTS_SHEET: 'Projekte',
  TIMEZONE: Session.getScriptTimeZone() || 'Europe/Berlin'
};

// Offizielle Sparten, https://www.jugend-forscht.de/teilnahme.html
var SPARTEN = [
  'Jugend forscht junior (4. Klasse bis 14 Jahre)',
  'Jugend forscht (15 bis 21 Jahre)'
];

// Offizielle Fachgebiete, https://www.jugend-forscht.de/teilnahme.html
var FACHGEBIETE = [
  'Arbeitswelt',
  'Biologie',
  'Chemie',
  'Geo- und Raumwissenschaften',
  'Mathematik/Informatik',
  'Physik',
  'Technik'
];

// Property-Keys, unter denen IDs zwischen den Aufrufen gespeichert werden
var PROP = {
  FORM_ID: 'LABORJOURNAL_FORM_ID',
  SPREADSHEET_ID: 'LABORJOURNAL_SPREADSHEET_ID',
  ITEM_MAP: 'LABORJOURNAL_ITEM_MAP',
  TRIGGER_ID: 'LABORJOURNAL_TRIGGER_ID'
};

// ---------------------------------------------------------------------
// Einmaliges Setup
// ---------------------------------------------------------------------

/**
 * Einmal manuell aus dem Apps-Script-Editor ausführen (Run ▶ setupLaborjournal).
 * Danach in den Logs (Anzeigen ▶ Protokolle) die beiden Links notieren.
 * Erneutes Ausführen ist ungefährlich: bereits angelegte Ressourcen werden
 * wiederverwendet statt dupliziert.
 */
function setupLaborjournal() {
  var props = PropertiesService.getScriptProperties();
  var form = getOrCreateForm_(props);
  var ss = getOrCreateSpreadsheet_(props, form);
  ensureProjectsSheet_(ss);
  ensureSubmitTrigger_(props, form);

  Logger.log('Formular:     ' + form.getPublishedUrl());
  Logger.log('Formular (Editor): ' + form.getEditUrl());
  Logger.log('Tabelle:      ' + ss.getUrl());
  Logger.log('Fertig. Den Formular-Link an die AG-Teams weitergeben.');
}

function getOrCreateForm_(props) {
  var formId = props.getProperty(PROP.FORM_ID);
  if (formId) {
    try {
      return FormApp.openById(formId);
    } catch (e) {
      // gespeicherte ID existiert nicht mehr -> neu anlegen
    }
  }

  var form = FormApp.create(CONFIG.FORM_TITLE);
  form.setDescription(
    'Euer Forschungs- und Laborjournal für die Jugend-forscht-AG.\n' +
    'Abschnitt A (Projekt-Stammdaten) füllt ihr nur beim allerersten Mal komplett aus. ' +
    'Ab der zweiten Sitzung nutzt ihr bitte den persönlichen Vorbereitungs-Link aus der ' +
    'E-Mail der letzten Sitzung – dort ist Abschnitt A schon ausgefüllt.'
  );
  form.setCollectEmail(false);
  form.setProgressBar(true);

  var itemMap = buildFormItems_(form);

  props.setProperty(PROP.FORM_ID, form.getId());
  props.setProperty(PROP.ITEM_MAP, JSON.stringify(itemMap));
  return form;
}

/**
 * Baut alle Formular-Fragen auf und liefert eine Zuordnung
 * Feld-Schlüssel -> Item-ID zurück (wird für Vorausfüll-Links gebraucht).
 */
function buildFormItems_(form) {
  var map = {};

  // --- Abschnitt A: Projekt-Stammdaten -------------------------------
  form.addSectionHeaderItem()
    .setTitle('A. Projekt-Stammdaten')
    .setHelpText('Bitte nur bei der ersten Sitzung ausfüllen. Später übernimmt der ' +
      'persönliche Vorbereitungs-Link diese Angaben automatisch.');

  map.projekttitel = form.addTextItem()
    .setTitle('Projekttitel')
    .setHelpText('Euer (vorläufiger) Arbeitstitel – bleibt über alle Sitzungen gleich.')
    .setRequired(true).getId();

  map.sparte = form.addMultipleChoiceItem()
    .setTitle('Sparte')
    .setChoiceValues(SPARTEN)
    .setRequired(true).getId();

  map.fachgebiet = form.addListItem()
    .setTitle('Fachgebiet')
    .setHelpText('Offizielle Jugend-forscht-Fachgebiete.')
    .setChoiceValues(FACHGEBIETE)
    .setRequired(true).getId();

  map.team = form.addParagraphTextItem()
    .setTitle('Team')
    .setHelpText('Vor- und Nachname sowie Geburtsdatum aller Teammitglieder, eine Zeile pro Person.')
    .setRequired(true).getId();

  map.schule = form.addTextItem()
    .setTitle('Schule')
    .setRequired(true).getId();

  map.klasse = form.addTextItem()
    .setTitle('Klasse/Jahrgangsstufe')
    .setRequired(false).getId();

  map.betreuer = form.addTextItem()
    .setTitle('Betreuende Lehrkraft / Mentor:in')
    .setRequired(true).getId();

  map.email = form.addTextItem()
    .setTitle('Kontakt-E-Mail für die Rückmeldung')
    .setHelpText('Hierhin gehen die Sitzungs-Zusammenfassung und der Link für die nächste Sitzung.')
    .setValidation(FormApp.createTextValidation().requireTextIsEmail().build())
    .setRequired(true).getId();

  map.langfristigeFrage = form.addParagraphTextItem()
    .setTitle('Langfristige Forschungsfrage / Zielstellung des Projekts')
    .setHelpText('Das große Ziel eures Projekts – ändert sich über die Sitzungen hinweg kaum.')
    .setRequired(true).getId();

  map.kurzfassung = form.addParagraphTextItem()
    .setTitle('Kurzfassung / Zusammenfassung des Projekts')
    .setHelpText('Wie die Kurzfassung im Jugend-forscht-Anmeldeformular: Worum geht es, in wenigen Sätzen?')
    .setRequired(false).getId();

  map.meilensteine = form.addParagraphTextItem()
    .setTitle('Meilensteine / grober Zeitplan')
    .setRequired(false).getId();

  // --- Abschnitt B: Sitzungseintrag -----------------------------------
  form.addSectionHeaderItem()
    .setTitle('B. Sitzungseintrag')
    .setHelpText('Diesen Abschnitt bitte in JEDER AG-Sitzung ausfüllen – das ist euer ' +
      'eigentlicher Laborjournal-Eintrag für heute.');

  map.datum = form.addDateItem()
    .setTitle('Datum der Sitzung')
    .setRequired(true).getId();

  map.anwesende = form.addTextItem()
    .setTitle('Anwesende Teammitglieder heute')
    .setRequired(false).getId();

  map.fokusfrage = form.addParagraphTextItem()
    .setTitle('Forschungsfrage / Fokus dieser Sitzung')
    .setHelpText('Die konkrete Frage, an der ihr heute gearbeitet habt.')
    .setRequired(true).getId();

  map.bezugLangfristig = form.addParagraphTextItem()
    .setTitle('Bezug zur langfristigen Forschungsfrage')
    .setHelpText('Wie hängt die heutige Frage mit eurem großen Ziel zusammen? Welcher Fortschritt wurde gemacht?')
    .setRequired(false).getId();

  map.hypothese = form.addParagraphTextItem()
    .setTitle('Hypothese / erwartetes Ergebnis')
    .setRequired(false).getId();

  map.vorgehen = form.addParagraphTextItem()
    .setTitle('Vorgehen / Methode')
    .setRequired(true).getId();

  map.material = form.addParagraphTextItem()
    .setTitle('Verwendete Materialien, Geräte, Software')
    .setRequired(false).getId();

  map.beobachtungen = form.addParagraphTextItem()
    .setTitle('Beobachtungen / Messwerte / Daten')
    .setRequired(false).getId();

  map.ergebnisse = form.addParagraphTextItem()
    .setTitle('Ergebnisse dieser Sitzung')
    .setRequired(true).getId();

  map.probleme = form.addParagraphTextItem()
    .setTitle('Aufgetretene Probleme / Fehlerquellen')
    .setRequired(false).getId();

  map.erkenntnisse = form.addParagraphTextItem()
    .setTitle('Erkenntnisse / Interpretation')
    .setRequired(false).getId();

  map.offeneFragen = form.addParagraphTextItem()
    .setTitle('Offene Fragen')
    .setRequired(false).getId();

  map.naechsteSchritte = form.addParagraphTextItem()
    .setTitle('Nächste Schritte / Plan für die kommende Sitzung')
    .setHelpText('Das ist die wichtigste Zeile für eure nächste Sitzung – wird automatisch vorgeschlagen.')
    .setRequired(true).getId();

  map.zeitaufwand = form.addTextItem()
    .setTitle('Zeitaufwand heute')
    .setHelpText('z. B. "90 Minuten"')
    .setRequired(false).getId();

  map.selbsteinschaetzung = form.addScaleItem()
    .setTitle('Selbsteinschätzung: Wie zufrieden seid ihr mit dem heutigen Fortschritt?')
    .setBounds(1, 5)
    .setLabels('gar nicht zufrieden', 'sehr zufrieden')
    .setRequired(false).getId();

  map.dateiLink = form.addTextItem()
    .setTitle('Foto-/Datei-/Linkverweis')
    .setHelpText('Link zu Fotos, Messdaten oder Dateien in Drive (falls vorhanden).')
    .setRequired(false).getId();

  return map;
}

function getOrCreateSpreadsheet_(props, form) {
  var ssId = props.getProperty(PROP.SPREADSHEET_ID);
  var ss;
  if (ssId) {
    try {
      ss = SpreadsheetApp.openById(ssId);
    } catch (e) {
      ss = null;
    }
  }
  if (!ss) {
    ss = SpreadsheetApp.create(CONFIG.SPREADSHEET_TITLE);
    props.setProperty(PROP.SPREADSHEET_ID, ss.getId());
  }
  if (form.getDestinationId() !== ss.getId()) {
    form.setDestination(FormApp.DestinationType.SPREADSHEET, ss.getId());
  }
  return ss;
}

function ensureProjectsSheet_(ss) {
  var sheet = ss.getSheetByName(CONFIG.PROJECTS_SHEET);
  if (!sheet) {
    sheet = ss.insertSheet(CONFIG.PROJECTS_SHEET);
    var headers = [
      'Projekttitel', 'Sparte', 'Fachgebiet', 'Team', 'Schule', 'Klasse',
      'Betreuer:in', 'Kontakt-E-Mail', 'Langfristige Forschungsfrage',
      'Kurzfassung', 'Meilensteine', 'Anzahl Sitzungen', 'Letzte Sitzung am',
      'Letzte nächste Schritte', 'Journal-Tabellenblatt', 'Letzter Vorbereitungs-Link'
    ];
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold');
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function ensureSubmitTrigger_(props, form) {
  var existingId = props.getProperty(PROP.TRIGGER_ID);
  if (existingId) {
    var triggers = ScriptApp.getProjectTriggers();
    for (var i = 0; i < triggers.length; i++) {
      if (triggers[i].getUniqueId() === existingId) {
        return; // Trigger existiert bereits
      }
    }
  }
  var trigger = ScriptApp.newTrigger('onFormSubmit')
    .forForm(form)
    .onFormSubmit()
    .create();
  props.setProperty(PROP.TRIGGER_ID, trigger.getUniqueId());
}

// ---------------------------------------------------------------------
// Laufender Betrieb: bei jeder Formular-Abgabe
// ---------------------------------------------------------------------

function onFormSubmit(e) {
  var props = PropertiesService.getScriptProperties();
  var form = FormApp.openById(props.getProperty(PROP.FORM_ID));
  var ss = SpreadsheetApp.openById(props.getProperty(PROP.SPREADSHEET_ID));
  var itemMap = JSON.parse(props.getProperty(PROP.ITEM_MAP));

  var answers = readAnswers_(e, itemMap);
  if (!answers.projekttitel || !answers.datum) {
    return; // unvollständige/fehlerhafte Übermittlung, nichts tun
  }

  var projectsSheet = ensureProjectsSheet_(ss);
  var sessionNumber = countPreviousSessions_(ss, answers.projekttitel) + 1;

  var journalSheet = rebuildProjectJournal_(ss, answers);
  var prefillUrl = buildNextSessionPrefillUrl_(form, itemMap, answers);

  upsertProjectRow_(projectsSheet, answers, sessionNumber, journalSheet.getUrl(), prefillUrl);
  sendRecapEmail_(answers, sessionNumber, journalSheet.getUrl(), prefillUrl);
}

function readAnswers_(e, itemMap) {
  var byId = {};
  e.response.getItemResponses().forEach(function (ir) {
    byId[ir.getItem().getId()] = ir.getResponse();
  });

  var out = {};
  Object.keys(itemMap).forEach(function (key) {
    out[key] = byId[itemMap[key]] || '';
  });
  return out;
}

function countPreviousSessions_(ss, projekttitel) {
  var raw = ss.getSheetByName(CONFIG.RAW_RESPONSES_SHEET);
  if (!raw) return 0;
  var data = raw.getDataRange().getValues();
  if (data.length < 2) return 0;
  var headers = data[0];
  var titleCol = headers.indexOf('Projekttitel');
  if (titleCol === -1) return 0;
  var count = 0;
  for (var r = 1; r < data.length; r++) {
    if (String(data[r][titleCol]).trim() === projekttitel.trim()) count++;
  }
  return count;
}

/**
 * Baut das druckbare, chronologische Journal-Tabellenblatt für ein Projekt
 * komplett aus den Rohantworten neu auf (einfach & robust statt inkrementell).
 */
function rebuildProjectJournal_(ss, latestAnswers) {
  var raw = ss.getSheetByName(CONFIG.RAW_RESPONSES_SHEET);
  var data = raw.getDataRange().getValues();
  var headers = data[0];
  var titleCol = headers.indexOf('Projekttitel');
  var dateCol = headers.indexOf('Datum der Sitzung');

  var rows = [];
  for (var r = 1; r < data.length; r++) {
    if (String(data[r][titleCol]).trim() === latestAnswers.projekttitel.trim()) {
      rows.push(data[r]);
    }
  }
  rows.sort(function (a, b) {
    return new Date(a[dateCol]) - new Date(b[dateCol]);
  });

  var sheetName = sanitizeSheetName_('Journal – ' + latestAnswers.projekttitel);
  var sheet = ss.getSheetByName(sheetName);
  if (sheet) {
    sheet.clear();
  } else {
    sheet = ss.insertSheet(sheetName);
  }

  sheet.getRange(1, 1).setValue(latestAnswers.projekttitel).setFontSize(14).setFontWeight('bold');
  sheet.getRange(2, 1).setValue('Sparte: ' + latestAnswers.sparte + '   |   Fachgebiet: ' + latestAnswers.fachgebiet);
  sheet.getRange(3, 1).setValue('Team: ' + latestAnswers.team.replace(/\n/g, '; '));
  sheet.getRange(4, 1).setValue('Schule: ' + latestAnswers.schule + '   |   Betreuung: ' + latestAnswers.betreuer);
  sheet.getRange(5, 1).setValue('Langfristige Forschungsfrage: ' + latestAnswers.langfristigeFrage);
  sheet.getRange(2, 1, 4, 1).setWrap(true);

  var tableHeaders = [
    'Nr.', 'Datum', 'Anwesende', 'Forschungsfrage der Sitzung', 'Bezug zur langfristigen Frage',
    'Hypothese', 'Vorgehen', 'Material/Geräte', 'Beobachtungen', 'Ergebnisse', 'Probleme',
    'Erkenntnisse', 'Offene Fragen', 'Nächste Schritte', 'Zeitaufwand', 'Zufriedenheit', 'Foto/Datei-Link'
  ];
  var headerRow = 7;
  sheet.getRange(headerRow, 1, 1, tableHeaders.length).setValues([tableHeaders]).setFontWeight('bold');
  sheet.setFrozenRows(headerRow);

  var colIndex = {};
  headers.forEach(function (h, i) { colIndex[h] = i; });

  var tableRows = rows.map(function (row, i) {
    return [
      i + 1,
      Utilities.formatDate(new Date(row[dateCol]), CONFIG.TIMEZONE, 'dd.MM.yyyy'),
      row[colIndex['Anwesende Teammitglieder heute']] || '',
      row[colIndex['Forschungsfrage / Fokus dieser Sitzung']] || '',
      row[colIndex['Bezug zur langfristigen Forschungsfrage']] || '',
      row[colIndex['Hypothese / erwartetes Ergebnis']] || '',
      row[colIndex['Vorgehen / Methode']] || '',
      row[colIndex['Verwendete Materialien, Geräte, Software']] || '',
      row[colIndex['Beobachtungen / Messwerte / Daten']] || '',
      row[colIndex['Ergebnisse dieser Sitzung']] || '',
      row[colIndex['Aufgetretene Probleme / Fehlerquellen']] || '',
      row[colIndex['Erkenntnisse / Interpretation']] || '',
      row[colIndex['Offene Fragen']] || '',
      row[colIndex['Nächste Schritte / Plan für die kommende Sitzung']] || '',
      row[colIndex['Zeitaufwand heute']] || '',
      row[colIndex['Selbsteinschätzung: Wie zufrieden seid ihr mit dem heutigen Fortschritt?']] || '',
      row[colIndex['Foto-/Datei-/Linkverweis']] || ''
    ];
  });

  if (tableRows.length > 0) {
    sheet.getRange(headerRow + 1, 1, tableRows.length, tableHeaders.length).setValues(tableRows).setWrap(true);
  }
  sheet.autoResizeColumns(1, 2);
  for (var c = 3; c <= tableHeaders.length; c++) {
    sheet.setColumnWidth(c, 220);
  }

  return sheet;
}

function upsertProjectRow_(sheet, answers, sessionNumber, journalUrl, prefillUrl) {
  var data = sheet.getDataRange().getValues();
  var titleCol = 0; // Projekttitel ist Spalte A
  var rowIndex = -1;
  for (var r = 1; r < data.length; r++) {
    if (String(data[r][titleCol]).trim() === answers.projekttitel.trim()) {
      rowIndex = r + 1; // 1-basiert für getRange
      break;
    }
  }

  var rowValues = [
    answers.projekttitel, answers.sparte, answers.fachgebiet, answers.team,
    answers.schule, answers.klasse, answers.betreuer, answers.email,
    answers.langfristigeFrage, answers.kurzfassung, answers.meilensteine,
    sessionNumber, Utilities.formatDate(new Date(answers.datum), CONFIG.TIMEZONE, 'dd.MM.yyyy'),
    answers.naechsteSchritte, journalUrl, prefillUrl
  ];

  if (rowIndex === -1) {
    sheet.appendRow(rowValues);
  } else {
    sheet.getRange(rowIndex, 1, 1, rowValues.length).setValues([rowValues]);
  }
}

/**
 * Erstellt einen personalisierten, vorausgefüllten Formular-Link für die
 * NÄCHSTE Sitzung: Abschnitt A (Stammdaten) ist übernommen, und die
 * "Forschungsfrage dieser Sitzung" ist mit den heutigen "nächsten Schritten"
 * vorbelegt – das ist die eigentliche Kontinuitäts-Stütze fürs Team.
 */
function buildNextSessionPrefillUrl_(form, itemMap, answers) {
  var response = form.createResponse();
  var prefill = {
    projekttitel: answers.projekttitel,
    sparte: answers.sparte,
    fachgebiet: answers.fachgebiet,
    team: answers.team,
    schule: answers.schule,
    klasse: answers.klasse,
    betreuer: answers.betreuer,
    email: answers.email,
    langfristigeFrage: answers.langfristigeFrage,
    kurzfassung: answers.kurzfassung,
    meilensteine: answers.meilensteine,
    fokusfrage: answers.naechsteSchritte // roter Faden: gestern "nächste Schritte" -> heute "Fokusfrage"
  };

  Object.keys(prefill).forEach(function (key) {
    var value = prefill[key];
    if (!value) return;
    var item = form.getItemById(itemMap[key]);
    response.withItemResponse(createItemResponse_(item, value));
  });

  return response.toPrefilledUrl();
}

function createItemResponse_(item, value) {
  switch (item.getType()) {
    case FormApp.ItemType.TEXT:
      return item.asTextItem().createResponse(value);
    case FormApp.ItemType.PARAGRAPH_TEXT:
      return item.asParagraphTextItem().createResponse(value);
    case FormApp.ItemType.MULTIPLE_CHOICE:
      return item.asMultipleChoiceItem().createResponse(value);
    case FormApp.ItemType.LIST:
      return item.asListItem().createResponse(value);
    case FormApp.ItemType.DATE:
      return item.asDateItem().createResponse(new Date(value));
    case FormApp.ItemType.SCALE:
      return item.asScaleItem().createResponse(Number(value));
    default:
      throw new Error('Unbekannter Item-Typ für Vorausfüllung: ' + item.getType());
  }
}

function sendRecapEmail_(answers, sessionNumber, journalUrl, prefillUrl) {
  if (!answers.email) return;

  var subject = '🔬 ' + answers.projekttitel + ' – Sitzung ' + sessionNumber + ' dokumentiert';
  var body = [
    'Hallo,',
    '',
    'euer Laborjournal-Eintrag für Sitzung ' + sessionNumber + ' (' +
      Utilities.formatDate(new Date(answers.datum), CONFIG.TIMEZONE, 'dd.MM.yyyy') + ') ist gespeichert.',
    '',
    'Heutige Ergebnisse:',
    answers.ergebnisse,
    '',
    'Geplante nächste Schritte:',
    answers.naechsteSchritte,
    '',
    '📓 Euer vollständiges Journal zu diesem Projekt: ' + journalUrl,
    '',
    '➡️ Für die nächste Sitzung: Öffnet einfach diesen persönlichen Link – ' +
      'eure Stammdaten sind schon ausgefüllt und die Forschungsfrage ist mit ' +
      'euren heutigen "nächsten Schritten" vorbelegt:',
    prefillUrl,
    '',
    'Bleibt neugierig und viel Erfolg beim Weiterforschen!',
    '',
    'Jugend forscht AG'
  ].join('\n');

  MailApp.sendEmail(answers.email, subject, body);
}

// ---------------------------------------------------------------------
// Hilfsfunktionen
// ---------------------------------------------------------------------

function sanitizeSheetName_(name) {
  var cleaned = name.replace(/[\[\]\*\?\/\\:]/g, '-');
  return cleaned.length > 100 ? cleaned.substring(0, 100) : cleaned;
}

/**
 * Manuell aus dem Editor ausführbar, falls z. B. nach nachträglichen
 * Korrekturen in den Rohantworten alle Journal-Tabellenblätter und der
 * Projekte-Index einmal komplett neu aufgebaut werden sollen.
 */
function rebuildAllJournals() {
  var props = PropertiesService.getScriptProperties();
  var form = FormApp.openById(props.getProperty(PROP.FORM_ID));
  var ss = SpreadsheetApp.openById(props.getProperty(PROP.SPREADSHEET_ID));
  var itemMap = JSON.parse(props.getProperty(PROP.ITEM_MAP));
  var raw = ss.getSheetByName(CONFIG.RAW_RESPONSES_SHEET);
  var data = raw.getDataRange().getValues();
  var headers = data[0];
  var titleCol = headers.indexOf('Projekttitel');

  var seen = {};
  for (var r = 1; r < data.length; r++) {
    var title = String(data[r][titleCol]).trim();
    if (!title || seen[title]) continue;
    seen[title] = true;

    var colIndex = {};
    headers.forEach(function (h, i) { colIndex[h] = i; });
    var lastRowForProject = null;
    var sessionCount = 0;
    for (var r2 = 1; r2 < data.length; r2++) {
      if (String(data[r2][titleCol]).trim() === title) {
        sessionCount++;
        lastRowForProject = data[r2];
      }
    }

    var answers = {};
    Object.keys(itemMap).forEach(function (key) {
      var header = getHeaderForKey_(key);
      answers[key] = header ? lastRowForProject[colIndex[header]] : '';
    });
    answers.projekttitel = title;

    var journalSheet = rebuildProjectJournal_(ss, answers);
    var prefillUrl = buildNextSessionPrefillUrl_(form, itemMap, answers);
    upsertProjectRow_(ensureProjectsSheet_(ss), answers, sessionCount, journalSheet.getUrl(), prefillUrl);
  }
  Logger.log('Alle Projekte neu aufgebaut: ' + Object.keys(seen).join(', '));
}

function getHeaderForKey_(key) {
  var titles = {
    projekttitel: 'Projekttitel', sparte: 'Sparte', fachgebiet: 'Fachgebiet', team: 'Team',
    schule: 'Schule', klasse: 'Klasse/Jahrgangsstufe', betreuer: 'Betreuende Lehrkraft / Mentor:in',
    email: 'Kontakt-E-Mail für die Rückmeldung',
    langfristigeFrage: 'Langfristige Forschungsfrage / Zielstellung des Projekts',
    kurzfassung: 'Kurzfassung / Zusammenfassung des Projekts',
    meilensteine: 'Meilensteine / grober Zeitplan', datum: 'Datum der Sitzung',
    anwesende: 'Anwesende Teammitglieder heute',
    fokusfrage: 'Forschungsfrage / Fokus dieser Sitzung',
    bezugLangfristig: 'Bezug zur langfristigen Forschungsfrage',
    hypothese: 'Hypothese / erwartetes Ergebnis', vorgehen: 'Vorgehen / Methode',
    material: 'Verwendete Materialien, Geräte, Software',
    beobachtungen: 'Beobachtungen / Messwerte / Daten', ergebnisse: 'Ergebnisse dieser Sitzung',
    probleme: 'Aufgetretene Probleme / Fehlerquellen', erkenntnisse: 'Erkenntnisse / Interpretation',
    offeneFragen: 'Offene Fragen', naechsteSchritte: 'Nächste Schritte / Plan für die kommende Sitzung',
    zeitaufwand: 'Zeitaufwand heute',
    selbsteinschaetzung: 'Selbsteinschätzung: Wie zufrieden seid ihr mit dem heutigen Fortschritt?',
    dateiLink: 'Foto-/Datei-/Linkverweis'
  };
  return titles[key];
}
