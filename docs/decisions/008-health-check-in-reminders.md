# 008 — Health check-in reminders (at least twice a week)

**Status:** accepted · 12/12/2026

- The functional "health check-in" (mobility, energy, sleep quality, everyday tasks, activity) feeds the functional graphs, so SIGNAL reminds people to do it **at least twice a week**.
- Reminder days are chosen in Settings (default Monday and Thursday; at least 2 days required). A reminder is due when a reminder day has passed with no check-in since that day began.
- Where it shows: a banner at the top of the Overview ("1 of 2 done this week, last one 4 days ago"), an entry in the notification bell that opens the check-in directly (`#/?checkin=1`), a once-a-day toast when the app opens, and optionally a browser notification (Notification API, permission asked in Settings) while SIGNAL is open.
- Reminders while the app is closed would need a service worker with push and a server, or the mobile app; not in this prototype.
- Demo check-ins shifted so a reminder is due on load; store key bumped to v6.
