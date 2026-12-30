# M4: the tool that moves the data and proves it (Opus 5.6, cloud)

Repository antonmarklundcom/idioma, branch from `cloudflare` after M2. Read `prompts/cloudflare/README.md`, `docs/CLOUDFLARE-PLAN.md`, section 5, and
`embarazo-app/docs/MOVE-DATA.md` first. Keep it much smaller than the tool there: four people, 14 tables, no photos.

**Goal.** A copy from Neon to D1 and back that shows nothing was lost. Only invented data in this phase.

**Commands** (`npm run move -- <command>`)
- `read <folder>`: reads Neon. Address from `MOVE_DATABASE_URL`, asked for in the window and never shown or saved. All tables in **one** read-only `REPEATABLE READ`
  transaction through the Neon driver that is already there; `lesson_audio` in pages by id. One file per table, one row per line, sorted by key, and a file with counts and SHA-256.
  Times as milliseconds in UTC. Stop when the database's time zone is not UTC, when a table or column is unknown, or when two addresses differ only in capitals.
- `sql <folder>`: SQL files for a new D1, parents before children. Each statement under 90 KB; longer recordings in pieces. The first statement fails when the database is not empty.
- `compare <folder> <d1 export>`: loads the export into SQLite in memory and compares every table, row and value. Ends with `THE SAME` or the table, the number and the kind of difference.
- `people <folder> <d1 export>`: for each person, by a number and not a name: points, streak, finished lessons, answers, cards in review. Worked out by separate code on each side.
- `back <d1 export>`: SQL for a new, empty Postgres that has the old `drizzle/` migrations; then `read` and `compare` on it.

**Rules.** `sessions` and `verification_tokens` are left out, and the tokens in `accounts` become empty; the link itself is kept. The report says so with numbers. It prints counts, table names
and digests, never a name, address or text. It refuses a folder inside a git repository, and never writes over an older folder. It works on Windows and Linux.

**Files.** `scripts/move/*`, `tests/move/*`, `docs/MOVE-DATA.md` (one page, in simple English, one step after the other), `package.json`.

**Done when**
- With invented data in PGlite (4 people, a year of practice, å, ñ, ¿, emoji, empty and missing values, an empty JSON list, a 1.5 MB recording, times with microseconds): out, into a
  local D1, compared, back, compared. `THE SAME` both ways.
- One changed letter, one missing row, one extra row, two exchanged ids, one time wrong by an hour, one missing `accounts` row: each is found.
- A new column in the schema that the tool does not know makes a test fail.
- A person whose account was moved signs in with the invented Google and has their progress.
