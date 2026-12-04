# NDASI Security

Erste klickbare **Demo** (Next.js). Alle Daten sind fiktiv, die Kamerabilder werden im Browser erzeugt.

- `/` Startseite (FR/DE/EN), `/demo` Demo mit Rollenwechsel
- `npm install && npm run dev`, Tests: `npm test`

## Wichtige Einschränkungen
- Es gibt kein Backend: keine Anmeldung, keine Datenbank, keine API. Rechte werden nur im Browser simuliert und sind **kein Sicherheitsmechanismus**.
- Änderungen liegen im localStorage dieses Browsers.
- Styling mit einfachem CSS statt Tailwind/shadcn.

## Offen
Produktseiten, Kontakt, restliche Portal- und Adminbereiche (Benachrichtigungen, Abonnement, Einstellungen, Support, Inventar, Rechnungen, Installationen),
Download von Aufzeichnungen, Speicherverbrauch, Benutzereinladungen, Prisma/PostgreSQL, Authentifizierung, API, Audit-Logs,
LiveKit-/MediaMTX-/Recording-Adapter, Edge Gateway, `/deployment/contabo`, Dokumentation unter `/docs`.
