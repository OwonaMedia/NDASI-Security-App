# Datenbank einrichten (Neon über den Vercel Marketplace)

1. Vercel → Projekt `ndasi-security-app` → **Storage** → **Create Database** → **Neon** → Tarif **Free**.
2. Region nahe den Nutzern wählen (z. B. Frankfurt).
3. Mit dem Projekt verbinden, Umgebungen **Production** und **Preview**. Dadurch wird `DATABASE_URL` gesetzt.
4. Neu deployen (Deployments → letztes Deployment → **Redeploy**). Der Build führt `database/schema.sql` aus.
5. `/compte` öffnen und registrieren.

Hinweise: Preview und Production nutzen so dieselbe Datenbank; vor echten Kunden trennen.
Ohne `DATABASE_URL` zeigt `/compte` „NICHT KONFIGURIERT“, die Demo funktioniert weiter.
Später auf Contabo genügt eine andere `DATABASE_URL` (normales PostgreSQL).

## Sicherheit
Passwörter: scrypt mit Salt. Sitzungen und Einladungen: Zufallstoken, nur als SHA-256 gespeichert.
Cookie HttpOnly/Secure/SameSite=Lax, Origin-Prüfung, Versuchsbegrenzung, Audit-Log, serverseitige Mandantentrennung.
