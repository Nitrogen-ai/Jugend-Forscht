# Forschungs- und Laborjournal (Google Formular + Apps Script)

Ein Google Formular für die AG-Teams, das wie ein Laborjournal funktioniert:
Projekt-Stammdaten einmal erfassen, danach in jeder Sitzung einen kurzen
Journal-Eintrag – und automatisch einen vorausgefüllten Link für die
nächste Sitzung, damit der rote Faden nicht verloren geht.

Die Stammdaten-Felder (Sparte, Fachgebiet) folgen den offiziellen
Jugend-forscht-Kategorien, siehe
[jugend-forscht.de/teilnahme.html](https://www.jugend-forscht.de/teilnahme.html):

- **Sparten:** Jugend forscht junior (4. Klasse bis 14 Jahre) · Jugend forscht (15 bis 21 Jahre)
- **Fachgebiete:** Arbeitswelt, Biologie, Chemie, Geo- und Raumwissenschaften,
  Mathematik/Informatik, Physik, Technik

Die eigentliche Online-Anmeldung zum Wettbewerb läuft über das offizielle,
login-geschützte Portal (anmeldung.jugend-forscht.de) – dieses Formular
ersetzt sie nicht, sondern bereitet die AG-Arbeit inhaltlich vor und sichert
sie über die Sitzungen hinweg.

## Was das Script tut

- Legt ein Google Formular mit zwei Abschnitten an:
  - **A. Projekt-Stammdaten** – Projekttitel, Sparte, Fachgebiet, Team, Schule,
    Betreuung, Kontakt-E-Mail, langfristige Forschungsfrage, Kurzfassung,
    Meilensteine. Nur beim ersten Mal nötig.
  - **B. Sitzungseintrag** – Datum, Fokusfrage der Sitzung, Bezug zur
    langfristigen Frage, Hypothese, Vorgehen, Material, Beobachtungen,
    Ergebnisse, Probleme, Erkenntnisse, offene Fragen, nächste Schritte,
    Zeitaufwand, Selbsteinschätzung, Datei-/Fotolink.
- Legt eine Google-Tabelle mit den Rohantworten an (Standard-Formularziel).
- Baut bei **jeder** Abgabe automatisch:
  - ein Tabellenblatt **„Projekte"** – ein Datensatz pro Projekt, immer
    aktuell (Stammdaten, letzte Sitzung, letzte „nächste Schritte").
  - ein eigenes, druckbares Journal-Tabellenblatt **je Projekt**
    („Journal – <Projekttitel>") mit allen Sitzungen chronologisch
    sortiert – das eigentliche Laborjournal.
  - einen **persönlichen, vorausgefüllten Formular-Link** für die nächste
    Sitzung: Abschnitt A ist schon ausgefüllt, und die Frage „Fokus dieser
    Sitzung" ist mit den heutigen „nächsten Schritten" vorbelegt.
- Verschickt nach jeder Abgabe eine E-Mail an die im Formular angegebene
  Kontaktadresse: kurze Rückmeldung + Link zum Journal + der
  Vorbereitungs-Link für die nächste Sitzung.

## Einrichtung (einmalig, ca. 5 Minuten)

1. [script.google.com](https://script.google.com) öffnen → **Neues Projekt**.
2. Den Inhalt von `Code.gs` aus diesem Ordner komplett in den Editor
   einfügen (den mitgelieferten `Code.gs`-Tab in der IDE ersetzen).
3. Projekt benennen, z. B. „Jugend forscht AG – Laborjournal".
4. Oben die Funktion **`setupLaborjournal`** auswählen und auf **Ausführen** (▶)
   klicken.
5. Beim ersten Ausführen erscheint eine Berechtigungsanfrage (Formulare,
   Tabellen, Trigger, E-Mail-Versand) – mit dem eigenen Google-Konto
   bestätigen ("Erweitert" → "Zu Projekt … (unsicher) wechseln", falls die
   App nicht verifiziert ist – das ist bei einem privaten Script normal).
6. Nach dem Lauf **Anzeigen ▶ Protokolle** (bzw. „Ausführungsprotokoll")
   öffnen. Dort stehen:
   - der **Formular-Link** (an die AG-Teams weitergeben),
   - der **Tabellen-Link** (für die Betreuung, zur Übersicht).
7. Fertig. Ab jetzt läuft alles automatisch bei jeder Formular-Abgabe.

`setupLaborjournal` ist gefahrlos mehrfach ausführbar – bereits angelegte
Formulare/Tabellen werden wiederverwendet, nichts wird dupliziert.

### Bei Bedarf: alles neu aufbauen

Falls nachträglich Antworten in der Rohdaten-Tabelle korrigiert wurden und
alle Journal-Tabellenblätter neu erzeugt werden sollen, im Apps-Script-Editor
die Funktion **`rebuildAllJournals`** ausführen.

## Ablauf für die AG-Teams

1. **Erste Sitzung:** Formular-Link öffnen, Abschnitt A und B komplett
   ausfüllen, absenden.
2. Kurz danach kommt eine E-Mail mit Rückmeldung und einem **persönlichen
   Link für die nächste Sitzung**.
3. **Jede weitere Sitzung:** diesen persönlichen Link aus der letzten E-Mail
   öffnen (nicht das leere Formular!) – Abschnitt A ist schon ausgefüllt,
   die Fokusfrage ist mit den letzten „nächsten Schritten" vorbelegt.
   Abschnitt B ausfüllen, absenden – die nächste E-Mail mit dem nächsten
   Link kommt automatisch.

## Grenzen / Hinweise

- Die Konsistenz der Projekt-Stammdaten hängt am **Projekttitel als
  Schlüssel**. Solange die Teams den persönlichen Link statt eines leeren
  Formulars nutzen, ist das automatisch gesichert. Wird der Titel doch von
  Hand abweichend eingegeben, entsteht ein zweiter Projekt-Datensatz.
- Datenschutz: In der Google-Tabelle stehen echte Namen und
  Geburtsdaten der Teilnehmenden. Dieses `formular/`-Verzeichnis enthält
  nur Quellcode (keine personenbezogenen Daten) und darf daher wie der
  Rest des Repos öffentlich bleiben – die erzeugte Tabelle und das
  Formular selbst aber **nicht** öffentlich teilen bzw. nur mit
  eingeschränktem Zugriff (siehe Repo-`README.md`).
- Die genauen Felder der offiziellen Jugend-forscht-Online-Anmeldung
  ändern sich mitunter von Jahr zu Jahr und liegen hinter einem Login
  (anmeldung.jugend-forscht.de); vor der echten Wettbewerbsanmeldung immer
  die aktuellen Vorgaben auf jugend-forscht.de prüfen.
