# Graduation trip planner

A mobile-friendly graduation journal for Singapore, Taiwan and Seoul. Open the local sample trip first, then connect your own private trip when you’re ready.

## Try the sample trip

1. Open a terminal in this project folder.
2. Run `python3 -m http.server 8000 --directory public`.
3. Open **http://localhost:8000**. Use **Trip settings** to change the dates, stop order, nights, companions, currency and exchange rates.
4. Select a destination to add activities, food, itinerary entries, accommodation or flights. Open **Budget** for expenses and **Checklists** for shared tasks and personal packing.

The local preview starts 42 days from your first visit, with 4 nights in Singapore, 5 in Taiwan and 6 in Seoul. AUD and the exchange rates are illustrative. The sample entries have a **Sample** label and a delete button. Preview edits stay in this browser. Connecting Supabase opens a separate shared database.

## Stage 1 — Connect accounts and secure your trip

1. Create a free project at [Supabase](https://supabase.com/dashboard). Save the database password in a password manager.
2. Open **SQL Editor → New query**, paste the entire contents of [setup.sql](supabase/setup.sql), then click **Run** once in your new project. This creates the trip tables, row-level policies and live update signals.
3. Open **Authentication → Sign In / Providers → Email**. Enable email/password signups and **Confirm email**. For delivery to your friends, configure **Authentication → SMTP Settings** with a mail provider and verified sender. Supabase’s default hosted email service restricts recipients. SMTP credentials belong in the dashboard. [Supabase email setup](https://supabase.com/docs/guides/auth/auth-smtp)
4. In **Authentication → URL Configuration**, set **Site URL** to `http://localhost:8000` during local setup and add `http://localhost:8000/` to **Redirect URLs**. Use this exact local address in your browser. [Redirect URL settings](https://supabase.com/docs/guides/auth/redirect-urls)
5. Click **Connect** in the project dashboard to find your project URL and publishable key. Set the two values in [public/config.js](public/config.js). The key should begin with `sb_publishable_`. Only these two public values belong in the browser.
6. Reload the local site, choose **Create account**, enter your email and password, and confirm your address from your inbox. A newly registered user sees **Invitation needed**.
7. Open **Authentication → Users**, find your confirmed account and copy its **User UID**. Run this second query in SQL Editor, replacing the text between the quotes with your UID. This step assigns ownership to the specific account you picked.

   ```sql
   begin;
   insert into public.trip(id, owner_id)
   values (1, 'YOUR-USER-UID');
   insert into public.members(email, user_id)
   select lower(email), id from auth.users
   where id = (select owner_id from public.trip where id = 1)
     and email_confirmed_at is not null;
   commit;
   ```

8. Click **Check invitation** or sign back in. Open **Trip settings** to enter your actual dates, nightly allocations, companions and rates. The return date should match the sum of the nights.
9. In **Trip crew**, enter a traveller’s email and select **Add invitation**. Send that person the site link using the email link beside their pending invitation, or share it yourself. They must confirm that same address and sign in. Removing them from **Trip crew** revokes database access.

**Test before continuing.** Use two browser profiles or different browsers. Keep the owner in the first and sign up with a second email in the other. Before invitation, the second account should see **Invitation needed**. Add its address, click **Check invitation**, and confirm the traveller can open the trip. Remove the member while both browsers are open. Their trip should disappear and database reads should return no rows. Reinvite them for Stage 2. Log out and use **Forgot password?** to check that the email link opens the new-password form. [Supabase password authentication](https://supabase.com/docs/guides/auth/passwords)

## Stage 2 — Add plans and test syncing

1. On an empty connected trip, the owner can choose **Trip crew → Add sample entries**. This adds shared sample records and a personal packing sample for the owner.
2. Create an activity, edit it from the other account, mark it done and delete it. Both open browsers should reflect each change. Verify the original author stays attached after edits.
3. Add a food spot. Tick it and rate it as one traveller. The other traveller should see the food spot with their own unrated, unticked state. Add a personal packing item and confirm only its creator sees it. Repeat with a shared pre-trip task and check that both travellers see it.
4. In **Budget**, enter an expense, select its payer and currency, and check the total. Each expense contributes its local amount times the editable home-currency rate. For example, SGD 10 at 1.15 contributes AUD 11.50. Adjusting a rate recalculates all expenses using that currency.
5. Add two itinerary entries on different days, a stay and a flight. Change tabs, reload and confirm all details persist. Delete the sample entries whenever you like.

The browser subscribes to a per-user change signal and reloads permitted rows after each notification. Only the small signal table is published to Realtime. A visibility-aware periodic check catches missed signals when connectivity returns. Database policies control shared and personal data, including requests made outside the interface. [Supabase row-level security](https://supabase.com/docs/guides/database/postgres/row-level-security) · [Realtime Postgres Changes](https://supabase.com/docs/guides/realtime/postgres-changes)

## Stage 3 — Check the journal on a phone

Open the site on a phone after deploying it. Use each navigation tab, open a destination, edit a long note and check off an item to see the passport stamp. Try moving the Seoul stay into September, October or November in **Trip settings** and check the autumn illustration. The Seoul dates are calculated from departure, stop order and nights.

## Publish with GitHub Pages

1. Open your GitHub repository. Under **Settings → Pages → Build and deployment**, choose **GitHub Actions** as the source. GitHub Free supports Pages on public repositories.
2. Commit the site, database schema, README and included `.github/workflows/pages.yml` workflow, then push to `main`.
3. In **Actions → Deploy trip planner**, open the completed run and follow its deployment link. You can also trigger the workflow manually from this screen after enabling Pages.
4. In Supabase **Authentication → URL Configuration**, set **Site URL** to the published address, including its repository path. Add the same full URL ending in `/` to **Redirect URLs**. Keep `http://localhost:8000/` for local testing.
5. Sign in on your phone at the published URL. Later pushes to `main` publish the updated site. The shared trip stays in Supabase.

[GitHub Pages deployment guide](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)

Keep service-role keys, secret API keys, SMTP passwords and database credentials in your providers’ dashboards. Upload only the site assets in **public**. The public preview works without an account until you configure both Supabase values. Connected mode requires a signed-in user and an owner-assigned invitation.
