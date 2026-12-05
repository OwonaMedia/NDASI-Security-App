# CM REC (by NDASI)

Erste klickbare **Demo** (Next.js). Alle Daten sind fiktiv, die Kameravideos sind frei lizenzierte Beispielaufnahmen (CC BY 4.0, siehe public/demo/ATTRIBUTION.md).

- `/` Startseite (EN (Standard) und FR), `/demo` Demo im Smartphone-Rahmen (immer vollständig sichtbar), `/demo/app` ohne Rahmen
- Registrierung als Nutzer (nur lokal, ohne Passwort), geführte Installation, Betrieb, Kamerafreigabe an eingeladene Personen mit weniger Rechten
- Die Demo hat keinen Adminbereich
- `npm install && npm run dev`, Tests: `npm test`

- `/compte` echte Konten mit PostgreSQL: Registrierung, Anmeldung, Kamerafreigabe per Einladungslink (Einrichtung: docs/DATENBANK.md)
- Integrationstest: `npm run test:db` (benötigt lokale PostgreSQL-Programme)

## Wichtige Einschränkungen
- In der **Demo** (`/demo`) werden Rechte nur im Browser simuliert; Änderungen liegen im localStorage.
- Konten (`/compte`): keine E-Mail-Bestätigung, kein Passwort-Zurücksetzen, keine Zwei-Faktor-Anmeldung; keine echten Kameras.
- Datenbankzugriff mit `pg` und SQL-Schema statt Prisma.
- Styling mit einfachem CSS statt Tailwind/shadcn.

## Offen
Kontakt, echte Registrierung und Einladungen (E-Mail), Speicherverbrauch, vollständige REST-API laut Auftrag,
LiveKit-/MediaMTX-/Recording-Adapter, Edge Gateway, `/deployment/contabo`, Dokumentation unter `/docs`.
