# Lead alarm

A Cloudflare Worker that checks Meta lead forms every minute and sends each new lead to Telegram.
It has no public URL and stores lead IDs only, never names or phone numbers.

## Setup

1. Create a Telegram bot with @BotFather.
2. In Cloudflare, open Workers > `lead-alarm` > Settings > Variables and Secrets. Add `TELEGRAM_BOT_TOKEN` as a **Secret**.
3. Send the pairing code to the bot. It is in the `state` table of `lead-alarm-db`, under `pair_code`, and is not kept in this repo.
4. Add `META_TOKEN` as a **Secret**: a Meta system user token with the Page assigned to it and these permissions:
   `leads_retrieval`, `pages_show_list`, `pages_read_engagement`, `pages_manage_ads`, `ads_management`.

Only leads submitted after both secrets are set and Telegram is paired will trigger alerts.

## Behaviour

- Problems: warns on Telegram after 3 failed checks in a row, then at most every 6 hours.
- Heartbeat: one silent message a day after 9am Singapore time. If it stops, the alarm is broken.
- Leads that arrive during an outage are sent once it recovers.

## Develop

`npm test` runs the tests. `npx wrangler deploy` deploys and keeps the secrets.
