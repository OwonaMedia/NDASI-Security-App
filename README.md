# NDASI Security

Erste klickbare **Demo** (Next.js). Alle Daten sind fiktiv, die Kameravideos sind frei lizenzierte Beispielaufnahmen (CC BY 4.0, siehe public/demo/ATTRIBUTION.md).

- `/` Startseite (FR/DE/EN), `/demo` Demo im Smartphone-Rahmen (immer vollständig sichtbar), `/demo/app` ohne Rahmen
- Registrierung als Nutzer (nur lokal, ohne Passwort), geführte Installation, Betrieb, Kamerafreigabe an eingeladene Personen mit weniger Rechten
- Die Demo hat keinen Adminbereich
- `npm install && npm run dev`, Tests: `npm test`

## Wichtige Einschränkungen
- Es gibt kein Backend: keine Anmeldung, keine Datenbank, keine API. Rechte werden nur im Browser simuliert und sind **kein Sicherheitsmechanismus**.
- Änderungen liegen im localStorage dieses Browsers.
- Styling mit einfachem CSS statt Tailwind/shadcn.

## Offen
Kontakt, echte Registrierung und Einladungen (E-Mail), Speicherverbrauch, Prisma/PostgreSQL, Authentifizierung, API, Audit-Logs,
LiveKit-/MediaMTX-/Recording-Adapter, Edge Gateway, `/deployment/contabo`, Dokumentation unter `/docs`.
