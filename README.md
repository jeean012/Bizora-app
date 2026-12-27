# BIZORA

A worldwide business directory: search, discover, list a business, reviews, saved items, profiles (profile icon, top right), and an AI guide.
No build step. Plain HTML, CSS and JavaScript, with Supabase for accounts and data and one small serverless function for the AI.

## Files
- `index.html`, `style.css`, `app.js`: the website. Main menu: Home, Discover, Businesses, Saved, Account.
- `config.js`: your Supabase keys
- `favicon.svg`, `favicon.ico`, `apple-touch-icon.png`, `icon-*.png`, `logo.svg`, `manifest.webmanifest`: logo, browser tab icon and installable-app icons
- `terms.html`, `privacy.html`: starter drafts only. Have a lawyer review them and add your contact email before launch
- `locations.js`: countries and cities (add more any time)
- `schema.sql`: database tables and security rules
- `api/chat.js`: the AI guide, runs on Vercel so your key stays secret

## Setup (about 20 minutes)
1. **Database.** Create a free project at supabase.com. Open SQL Editor, paste all of `schema.sql`, click Run.
	If the database is already set up, run the latest `schema.sql` again after pulling changes so new columns, buckets, and policies are applied.
2. **Keys.** In Supabase go to Project Settings > API. Copy the Project URL and the anon public key into `config.js`.
3. **Sign-in.** In Authentication > Providers, enable Google and enter the Google OAuth client ID and secret. Under Authentication > URL Configuration, set Site URL to `https://bizora-web-app.vercel.app` and add `https://bizora-web-app.vercel.app/**` to Redirect URLs. In Google Cloud, add `https://YOUR-PROJECT-REF.supabase.co/auth/v1/callback` as an authorized redirect URI.
4. **Test locally (optional).** Serve the folder over HTTP with VS Code Live Server. Add its exact local origin (for example `http://localhost:5500/**`) to Supabase Redirect URLs and its origin to Google OAuth authorized JavaScript origins. Do not use a `file://` URL for OAuth.
5. **Deploy.** Put this folder in a GitHub repository, then import it at vercel.com (no framework, no build command).
6. **AI guide.** In Vercel > Project Settings > Environment Variables add `ANTHROPIC_API_KEY` with your key from console.anthropic.com, then redeploy.
7. **Domain.** If you add a custom domain, set `AUTH_REDIRECT_URL` in `config.js` and update Supabase Site URL, Redirect URLs, and Google authorized JavaScript origins to that domain.

## Running the platform
- **Business cover photos:** owners can upload an optional JPG, PNG, or WebP cover image up to 5 MB. Images are stored in the public `business-images` bucket; upload policies restrict writes to each owner's folder. The latest `schema.sql` creates the bucket and adds the listing image column.
- **Profile privacy:** full profile fields are readable only by the profile owner. Public review attribution uses the limited `profile_public` view, which exposes only display name and avatar.
- **Verified badge and Promoted listings:** open Supabase > Table Editor > `businesses` and tick `verified` or `promoted` on a row. Owners cannot set these themselves. When you start charging for promotion, tick `promoted` after payment.
- **Removing bad listings:** delete the row in the Table Editor.

## Before you launch publicly
- Add rate limiting or a login requirement to `api/chat.js` so nobody can run up your AI bill.
- Add Terms of Service and a Privacy Policy, and turn on email confirmation in Supabase.
- Add payments (Stripe, or mobile money such as Flutterwave) for promoted listings.
- Next features: owner analytics, photo galleries for listings, a report button, messaging.
