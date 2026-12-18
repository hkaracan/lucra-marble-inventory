# Lucra sales on Cloudflare Access

This is a separate deployment from GitHub Pages. The Worker checks the identity
provided by Cloudflare Access before serving any file. Access must protect **all
traffic** for **lucra-sales**. A missing Access context returns 403. Only the
existing approved sales address in worker.mjs is accepted. Never trust an email
header supplied by a browser.

## Build and test

From the repository root with Node 24, run
`node --test .cloudflare/worker.test.mjs tests/*.test.cjs ui/*.test.cjs`.
The tests build the single module at `.cloudflare/dist/worker.mjs`. To build
alone, run `node .cloudflare/build.mjs`. The build derives the UI from the
catalogue in this commit. Rebuild for UI changes. Published stock changes are
read on each load without a deployment.

The deployment uses a direct module Worker. Do not attach a Static Assets binding,
which would prevent the module from receiving the Access identity. Upload the
built Worker only, or use Wrangler from this directory with wrangler.jsonc.
No inventory dump, environment credentials, Supabase client or analytics is
included. The browser reads the three published JSON files directly from
inventory.lucramarble.com/data/ without authentication cookies or referrers.
The Worker does not relay requests or keep a second copy of stock.
The staff site has separate browser storage. Old shortlists remain on the
inventory origin. Review any existing lists before retiring the old entry point.

## Release and rollback

1. Use the approved workers.dev hostname. Leave the DNS zone, MX records,
   public catalogue and Drive sync workflows unchanged. Disable preview URLs.
2. Apply Access to this Worker only, for all traffic. Allow the exact approved
   email using One-time PIN. Do not change other apps or global session settings.
3. Verify an anonymous session gets Cloudflare sign-in for both / and /app.js.
   Verify a real allowed session, customer links, downloads and sign-out before
   switching the catalogue entry point. Recheck the public and Classic pages.
4. To roll back, restore the previous catalogue entry point before withdrawing
   the Worker. Use the last verified deployment with Access still enabled.
   Do not disable Access as a workaround for failed authentication.

The existing published catalogue is public by design. A Worker protects the
new sales application. Its presence does not make published inventory private.

[Worker Access](https://developers.cloudflare.com/workers/configuration/cloudflare-access/) ·
[Email PIN](https://developers.cloudflare.com/cloudflare-one/integrations/identity-providers/one-time-pin/) ·
[Access sessions and logout](https://developers.cloudflare.com/cloudflare-one/access-controls/access-settings/session-management/)
