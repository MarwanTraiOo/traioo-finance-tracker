# Security and privacy

The current release is a static local-only application, not a protected vault. Browser localStorage is accessible to other scripts running on the same origin and to anyone who can access the browser profile. Backups and CSVs are unencrypted. The app does not collect credentials, connect to financial accounts, or make requests to external services.

Do not publish real transaction records, backups, credentials, or financial identifiers in the Git repository. Do not add untrusted third-party scripts to the application. Restore only trusted JSON backups; imports are validated and require explicit replacement confirmation.

If you find a security issue, contact the repository owner privately rather than posting personal data or exploitation details publicly. If GitHub private vulnerability reporting is enabled, use that channel.
