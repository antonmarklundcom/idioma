# Where should Idioma run?

Compared on 30 December 2026, for four people practising daily. Prices are what the official pages
showed that day. Nothing has been moved.

## Recommendation

**Leave it where it is: Vercel Hobby + Neon Free, 0 USD a month.**

The app already runs there: GitHub shows every merge to `main` deployed by Vercel, although PLAN.md
still describes Hostinger. If it ever has to move, choose **Hostinger + Neon**, not Cloudflare
Workers: it is less work and runs the app as it is.

## The comparison

| | Today: Vercel + Neon | Hostinger + Neon | Cloudflare Workers + Neon |
|---|---|---|---|
| Per month | **0 USD** | **0 USD extra** on a plan already paid for. New: 2.99 USD, paid as 143.52 USD for 48 months, then 16.99 USD | **5 USD** |
| Work to move | None | Small: new Node.js app in hPanel, the same keys again, one new address in Google sign-in, one full test | Larger: an adapter, new configuration, the same keys again, the build step that updates the database has to move, one full test |
| Main risk | Limits pause the app until the 30-day period is over; four people are far below them | A shared server; only HTTPS reaches Neon (already handled) | The app checks every page in `proxy.ts`, which the adapter lists as experimental |
| Limits | 1 million calls, 4 hours of computing, 100 GB a month | "Unlimited", under a fair-use policy | 10 million calls, 30 million ms of computing a month |

Why not Cloudflare's free plan: it allows 10 ms of computing per request. Building a page and passing
on a recording will probably not fit in that. This is a judgement, not a measurement.

Neon Free is enough for all three: 1 GB per project and 100 compute hours a month. It sleeps after
five minutes, so the first page of the day is a little slower.

## The same wherever it runs

The tutor (Gemini) and the voice (Google text-to-speech) are paid for by use, not by host.
- NEXT-SESSION.md records an earlier estimate of about 30 kr a month for four people on Gemini.
- The voice is free up to one million characters a month, and the app stops itself at 800 000. All
  lesson recordings together are about 88 000 characters, once.

## Worth tidying

Two Vercel projects, `idioma` and `idioma-wnkl`, both build this repository on every merge. One is
probably left over. Check which one the family uses before removing the other.

## Sources, read 30 December 2026

- [Hostinger Node.js hosting](https://www.hostinger.com/nodejs-hosting): Unlimited plan 2.99 USD for 48 months, renews at 16.99 USD
- [Neon pricing](https://neon.com/pricing) (updated 23 December 2026): Free plan 1 GB and 100 CU-hours per project
- [Cloudflare Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/) and [limits](https://developers.cloudflare.com/workers/platform/limits/): 5 USD minimum; 10 ms of CPU per request on the free plan
- [OpenNext for Cloudflare](https://opennext.js.org/cloudflare): Next.js 16 supported, `proxy.ts` experimental
- [Vercel pricing](https://vercel.com/pricing), [Hobby plan](https://vercel.com/docs/plans/hobby) and [fair use](https://vercel.com/docs/limits/fair-use-guidelines): 0 USD and the limits above. PLAN.md says Hobby is for non-commercial use only. These three pages do not mention it, and the terms of service were not read. Family use is not commercial.
