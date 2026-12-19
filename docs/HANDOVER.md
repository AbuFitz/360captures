# Handover — 360 Captures & Events

Two parts: **A. Go-live steps** (for the developers, about 30 minutes) and **B. Owner guide** (one page for Zaki).
The site is built and tested, but it is **not declared launch-ready** until every box in part A is ticked and the open items in part C are settled.

---

## A. Go-live steps (developers)

Do these in order. Tick each one.

**1. Database**
- [ ] The booth exists. Run once in Supabase → SQL Editor (safe to repeat):
  ```sql
  insert into app.resources (name)
  select '360 photo booth' where not exists (select 1 from app.resources);
  ```
- [ ] All migrations in `supabase/migrations/` are applied (the latest are `…business_hours`, `…business_hours_grants`, `…default_resource`).

**2. Vercel → Project → Settings → Environment Variables** (Production)

| Name | Value |
|---|---|
| `DATABASE_URL` | already set |
| `SITE_URL` | `https://360captures-events.co.uk` |
| `MAIL_TRANSPORT` | `resend` |
| `RESEND_API_KEY` | the Resend key (never paste it in chat or git) |
| `MAIL_FROM` | `360 Captures & Events <info@360captures-events.co.uk>` |
| `CRON_SECRET` | a long random string (retries failed emails daily) |
| `SETUP_CODE` | a temporary 16+ character code, used once in step 4 |

- [ ] In Resend, the sending domain `360captures-events.co.uk` shows **Verified** (SPF and DKIM). Until it does, emails will fail and be retried.
- [ ] Redeploy after changing variables.

**2b. Speed (do this, it is the biggest single win)**
- [ ] In Supabase → Project Settings → Database, note the project **region** (for example "West EU (London)").
- [ ] Function region: this project's Supabase database is in `eu-west-1` (Ireland), so Vercel functions must run in Dublin (`dub1`). It is set in `vercel.json` (`"regions": ["dub1"]`), so it follows the code to a new Vercel account. If the database is ever moved, change both. A website and database on different continents make every page wait on many slow round trips.
- [ ] Use the Supabase **pooler** connection string (host contains `pooler.supabase.com`, port 6543 or 5432 "session") for `DATABASE_URL`, not the direct `db.<ref>.supabase.co` one. It is far friendlier to serverless functions.
- [ ] Redeploy, then click through the portal on your phone. It should feel instant.

**3. Check the content is true** (all editable by the owner afterwards)
- [ ] Portal → **Pricing**: hire lengths and prices are the real ones.
- [ ] Portal → **Settings**: opening hours, notification addresses, setup/pack-down/travel times.
- [ ] Contact details on the site: email `info@360captures-events.co.uk`, WhatsApp `07455 018885`.
- [ ] Social links go only to the accounts the owner confirms (Instagram, TikTok, Facebook). They must be transferred from the previous owner first.
- [ ] The "Moments" social images on the site are used with the guests' permission (the repo is public).

**4. Create the real owner**
- [ ] Open `/admin/setup`, enter the `SETUP_CODE`, create Zaki's owner account (his email and a password he chooses).
- [ ] Delete `SETUP_CODE` from Vercel afterwards.

**5. Switch off test mode** (details in `docs/LAUNCH-CHECKLIST.md`)
- [ ] Delete `PORTAL_TEST_BYPASS` from Vercel (Production and Preview) and redeploy.
- [ ] Check: pressing **Sign in** with empty fields is now refused.
- [ ] If a "Test owner" team member exists, remove it in Portal → Team.

**6. Open the site to search engines**
- [ ] Set `LAUNCH_APPROVED` = `yes` and redeploy. Until then the site tells search engines **not** to list it (that is deliberate). This also hard-disables the test sign-in.

**7. Smoke test on the live site, on a real phone**
- [ ] Send an enquiry from the site. It appears in Portal → Enquiries; the customer gets the acknowledgement email; the owner gets the alert.
- [ ] Turn it into a booking (New booking). It appears on the calendar.
- [ ] Try the WhatsApp button. Try a second booking on the same date and confirm the system refuses it.
- [ ] Mark the test enquiry/booking as declined/cancelled so it does not look real.

---

## B. Owner guide (for Zaki)

**Your links**
- Website: https://360captures-events.co.uk
- Your portal (where you run everything): https://360captures-events.co.uk/admin/login

**Your day in the portal**
1. **Enquiries**: every request from the website lands here. Tap one to read it. Customers are sent an automatic "we got your enquiry" email; you decide the rest. An enquiry is **not** a booking until you make one.
2. **Make it a booking**: open the enquiry and press *Create booking*. A short step-by-step form asks who, when, where and the price (it suggests one from your Pricing). At the end choose **Hold the date** (keeps the date free for the number of hours set in Settings while the customer decides) or **Confirm now** (the customer has agreed). Held bookings show *Confirm booking* on their page. The system will not let you double-book the booth.
3. **Calendar**: every booking in one place. Tap a booking to open it; tap an empty day to add one or block time off.
4. **Booking page**: everything about the event. The **Manage booking** box has *Confirm*, *Mark as done* (after the event), *Reschedule* and *Cancel booking*. Cancelling frees the date and tells your crew. The customer is **not** emailed automatically, so message them yourself.
5. **Crew**: add team members in **Team** (you get a link to send them). Assign them on a booking and they see only what they need (time, venue, instructions, checklist), never prices or customer contact details.
6. **Customers**: everyone who has enquired or booked, with their history.
7. **Pricing**: change hire lengths and prices; the website updates straight away.
8. **Settings**: opening hours, who gets the email alerts, booth setup and pack-down times.

**What the system does not do (yet)**
- It does not take payments or deposits online. You take cash, card or bank transfer yourself.
- It does not show a "price per extra hour", reviews, or an event gallery you manage yourself, and it does not work out travel charges. These can be added as extras.
- Your booking/cancellation policy (20% deposit, 48-hour rule) is not on the website. You agree it with each customer. Get it in writing (message or email) each time.

**If something goes wrong**
Take a screenshot (include the message on screen) and send it to us with what you pressed.

**Accounts you need to own**
Instagram, TikTok and Facebook should be handed to you by the previous owner (Farhan). Until that is done the links on the website point at accounts you may not control. We will send the business email login details separately and can forward it to any inbox you like.

---

## C. Open items and honest limits

Tested automatically on a production build: the public site (every page at phone, tablet and desktop widths: links, images, console errors, overflow), enquiry and booking flows, calendar, double-booking protection, roles and access control, customers, the booking page actions, and sign-in/test-mode removal.

**Not tested or not done:**
- Real phones and real browsers beyond the automated Chromium runs.
- Email delivery to real inboxes (Resend accepted test sends; inbox rendering in Gmail/Outlook/Apple Mail is unchecked), and the Resend domain verification.
- The `manage.` subdomain (needs `MANAGE_HOST`, a Vercel domain and DNS; optional).
- Google/Microsoft calendar sync: shows "Not configured" by design.
- Invite emails: the portal gives you a link to send yourself; it does not email invitations.
- Live (production) verification that new bookings work after the booth SQL: confirm it in step 7.
- Venue search uses a free public service (OpenStreetMap); it is rate-limited and may occasionally be slow.
- Legal pages (Privacy, Terms) are the owner-approved text from earlier; they should be re-read by the new owner, as the business has changed hands.
