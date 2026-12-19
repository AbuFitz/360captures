-- Calendar sync via Google/Microsoft APIs is not built: calendars use plain "add to calendar" links and read-only .ics feeds instead.
drop table if exists app.sync_jobs;
drop table if exists app.calendar_event_links;
drop table if exists app.calendar_connections;
