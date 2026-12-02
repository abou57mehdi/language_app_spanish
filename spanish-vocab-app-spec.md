# Spanish Vocab Capture — Specification (v1)

Working name: **Palabras**
Status: Draft v1 · Owner: Mehdi

## 1. Goal

While watching Spanish-subtitled series, capture an unknown **word, phrase, or sentence** in seconds, get its **English** translation, save it with its context (show + episode), and **review it later** across phone and laptop until it sticks.

Success = lookup-and-save takes under ~5 seconds, saved items sync seamlessly between devices, and items resurface automatically for review.

## 2. Scope

### In scope (v1)
- Type or paste a word, phrase, or sentence (ES → EN).
- Translation via Gemini API, with base form (lemma) and part of speech for words/phrases.
- Accounts & login via **Supabase Auth**, with cloud persistence and cross-device sync via **Supabase Postgres**.
- Save items with show / episode context.
- Library with search, filter, edit, delete.
- Review: flashcards, spaced repetition (SM-2), fill-in-the-blank, episode quiz.
- Export / import (JSON) and CSV export for Anki.
- Phone + laptop responsive UI, deployed on Vercel.

### Out of scope (v1)
- `.srt` subtitle upload (possible later add-on).
- Offline-first bidirectional sync / local write queue (v2; v1 requires network for sync and translation).
- Video playback or integration with streaming apps.
- Audio pronunciation (v2, via browser text-to-speech).

## 3. Users and context

Single primary user (Mehdi), beginner Spanish, native in Arabic/French. Uses the app on a phone next to the TV and on a laptop. Deployed to a public Vercel URL, gated by Supabase Auth (with optional email allowlist / disabled public signups for personal use).

## 4. Functional requirements

### 4.1 Capture
| ID | Requirement | Priority |
|----|-------------|----------|
| C1 | Single input box accepts a word, phrase, or sentence (max 300 chars). | Must |
| C2 | On submit, show: English translation; for a word or phrase also lemma and part of speech; optional short usage note. Provide **Regenerate** and inline edit before/after saving. | Must |
| C3 | One-tap **Save**. Saves text, type (`word` \| `phrase` \| `sentence`), translation, lemma, optional context sentence (for words/phrases, to enable fill-in-the-blank later), show, episode, timestamp. | Must |
| C4 | **Current session** (show + episode) is set once in a top bar and auto-attached to every save. | Must |
| C5 | Optional "context sentence" field when saving a word or phrase, to enable fill-in-the-blank later. | Should |
| C6 | Translation results are cached locally by normalized input (trimmed, lowercased, collapsed whitespace); repeated lookups never call the API unless **Regenerate** is clicked (which overwrites the cache). | Must |
| C7 | Deduplication: if an item with the same normalized `text` already exists for the user, do not duplicate — increment `seen_count` and add the current episode to `episodes_seen` (if an episode is active and not already listed). | Must |
| C8 | Items saved with no active session go to "Uncategorized". | Must |

### 4.2 Organization
| ID | Requirement | Priority |
|----|-------------|----------|
| O1 | Hierarchy: Show → Episode → Items (plus "Uncategorized" for items with no show/episode). | Must |
| O2 | Create / rename / delete shows and episodes. Deleting a show or episode asks for confirmation and lets the user choose to either remove its items or keep them (moving unlinked items to "Uncategorized" and pruning deleted episode IDs from `episodes_seen`). | Must |
| O3 | Library groups items by show, then episode (matching `episodes_seen`, or primary `episode_id`), and displays counts (e.g. "S1E3 — 14 items"). | Must |
| O4 | Search by Spanish or English text; filter by type (`word` / `phrase` / `sentence`), show, episode, and learned status (`New`: 0 reps, `Learning`: interval < 7 days, `Learned`: interval ≥ 7 days, `Due`: due now). | Should |
| O5 | Optional free tags (e.g. verb, slang, food). | Could |

### 4.3 Review
| ID | Requirement | Priority |
|----|-------------|----------|
| R1 | **Scope selector**: this episode, a show, all due items. | Must |
| R2 | **Flashcards**: front Spanish, back English + context; four answer buttons (Again / Hard / Good / Easy). | Must |
| R3 | **Spaced repetition** (SM-2 style): each answer updates ease, interval, and next due date; due items are shown first. | Must |
| R4 | **Fill-in-the-blank**: for `word` or `phrase` items with a `context_sentence` containing the target text, show the sentence with the target replaced by `____`; user types it; compare ignoring case and (optionally) accents; reveal answer on request. Items without a matchable context sentence fall back to flashcards. | Must |
| R5 | Session summary at the end: cards reviewed, correct, next due date. | Should |
| R6 | Reverse direction (EN → ES) as a toggle for flashcards (shares the same `review_states` per item in v1). | Could |
| R7 | **Episode quiz**: review all items in an episode (ignoring `due_at`) before starting the next episode. | Should |

### 4.4 Account & Data management
| ID | Requirement | Priority |
|----|-------------|----------|
| A1 | Sign up / sign in / sign out via Supabase Auth (email + password or magic link). Unauthenticated users see only the login screen. | Must |
| A2 | All user data syncs automatically across phone and laptop via Supabase Postgres, isolated per user via Row Level Security (RLS). | Must |
| D1 | Export everything as JSON (`shows`, `episodes`, `items`, `review_states`, `user_settings` — no auth tokens); import JSON (merge without duplicates: union `episodes_seen`, max `seen_count`, keep most recent `last_reviewed_at` / `updated_at`). | Must |
| D2 | Export CSV for Anki (Front: Spanish, Back: English + context, Tags: show/episode). | Should |
| D3 | "Reset all data" deletes all user vocabulary/shows/review rows in Supabase after confirmation. | Must |

## 5. Non-functional requirements
- **Latency**: uncached lookup shows a result in under ~2 s; locally cached lookup in under 100 ms.
- **Responsive**: usable one-handed on a phone; keyboard-friendly on laptop.
- **Cost**: runs on Vercel Hobby + Gemini free tier + Supabase free tier.
- **Resilience**: if the Gemini API is rate-limited or down, show a clear message and still allow saving the raw text to Supabase for later translation.
- **Privacy & security**: only the text being translated is sent to Gemini; `GEMINI_API_KEY` stays server-side; all DB tables enforce RLS (`auth.uid() = user_id`).
- **Data safety**: data is persisted in Supabase Postgres; JSON export provides a portable backup at any time.
- **Network**: v1 requires network access for translation and DB sync; local translation caching reduces repeat API calls.

## 6. Architecture

```
Browser (Next.js App Router, React)
  ├─ Local Cache (IndexedDB / localStorage): translation cache
  ├─ Supabase Client (@supabase/ssr) ──► Supabase Auth + Supabase Postgres (RLS)
  └─ POST /api/translate ──► Next.js route handler (Vercel) ──► Gemini API
                              (verifies Supabase session + holds GEMINI_API_KEY)
```

- **Frontend**: Next.js (App Router) + React + TypeScript, Tailwind CSS.
- **Auth & Database**: Supabase Auth + Supabase Postgres (`@supabase/ssr` for cookie-based Next.js App Router sessions).
- **Local Cache**: IndexedDB (or `localStorage`) purely for caching translation responses locally for <100 ms repeat lookups.
- **Backend**: Next.js serverless route `/api/translate` (validates user session, calls Gemini).
- **Translation**: Gemini API, using a Flash-class model; the model name is an env var (`GEMINI_MODEL`) so it can change without code changes.
- **Hosting**: Vercel, deployed from a GitHub repo.

### 6.1 Translation contract

Request: `{ "text": "tengo que irme" }`

Response (JSON, enforced by the prompt and validated server-side):
```json
{
  "kind": "phrase",
  "translation": "I have to leave",
  "lemma": "tener que",
  "pos": "verb phrase",
  "note": "Obligation: tener que + infinitive"
}
```
- Prompt: translate Spanish to English in informal/TV-dialogue register, handle slang and regional usage, classify `kind` as `"word" | "phrase" | "sentence"`, and return only the JSON.
- For `"word"` and `"phrase"`: include `lemma` and `pos`. For `"sentence"`: `lemma` and `pos` may be empty.

### 6.2 Protecting the API key, DB, and quota
- **Database protection**: Supabase Row Level Security (RLS) enabled on every table (`auth.uid() = user_id`).
- **API route protection**: `/api/translate` checks the Supabase session via `supabase.auth.getUser()` and rejects unauthenticated requests with `401`.
- **Personal access lock**: optional `ALLOWED_EMAILS` env var (and disabling open signups in Supabase Auth settings) ensures only Mehdi can sign in and consume Gemini quota.
- **Input & burst guards**: reject inputs over 300 chars; best-effort per-user/IP rate limiting in `/api/translate`.

## 7. Data model (Supabase Postgres + Local Cache)

All Postgres tables use `uuid` primary keys and a `user_id uuid references auth.users(id) on delete cascade` column protected by RLS.

**`shows`**
- `id`, `user_id`, `name`, `created_at`

**`episodes`**
- `id`, `user_id`, `show_id` (FK → `shows.id`), `label` (e.g. `"S1E3"`), `created_at`

**`items`**
- `id`, `user_id`
- `type`: `'word' | 'phrase' | 'sentence'`
- `text`: Spanish as captured
- `normalized_text`: trimmed, lowercased, single-spaced `text` (unique index on `(user_id, normalized_text)`)
- `lemma`: base form (words/phrases)
- `translation`
- `pos`, `note` (optional)
- `context_sentence` (optional; for `word`/`phrase` items)
- `show_id`, `episode_id` (nullable → Uncategorized)
- `episodes_seen`: `uuid[]` (list of episode IDs where encountered)
- `seen_count`: `integer` (default `1`)
- `tags`: `text[]` (optional)
- `created_at`, `updated_at`

**`review_states`** (1-to-1 with `items`)
- `item_id` (PK, FK → `items.id` on delete cascade), `user_id`
- `ease` (float, default `2.5`)
- `interval_days` (integer, default `0`)
- `repetitions` (integer, default `0`)
- `lapses` (integer, default `0`)
- `due_at` (timestamptz, default `now()`)
- `last_reviewed_at` (timestamptz, nullable)

**`user_settings`** (1 per user)
- `user_id` (PK), `current_show_id` (nullable), `current_episode_id` (nullable), `review_direction` (`'es_en' | 'en_es'`), `accent_sensitive` (`boolean`, default `false`)

**Local `TranslationCache` (browser storage)**
- `key` (normalized text), `response`, `cached_at`

## 8. Review logic (SM-2 simplified)

Newly saved items start with `ease = 2.5`, `interval_days = 0`, `repetitions = 0`, `lapses = 0`, `due_at = now()`.

On each answer:
- **Again**: `repetitions = 0`, `interval_days = 1` (also re-queued ~10 min later within the active session), `ease = max(1.3, ease - 0.2)`, `lapses += 1`.
- **Hard**: if `repetitions === 0`, `interval_days = 1`; else `interval_days = max(1, round(interval_days * 1.2))`. `repetitions += 1`, `ease = max(1.3, ease - 0.15)`.
- **Good**: if `repetitions === 0`, `interval_days = 1`; if `repetitions === 1`, `interval_days = 3`; else `interval_days = round(interval_days * ease)`. `repetitions += 1`.
- **Easy**: if `repetitions === 0`, `interval_days = 4`; else `interval_days = round(interval_days * ease * 1.3)`. `repetitions += 1`, `ease += 0.15`.

`due_at = now() + interval_days`.
- **Normal review queue order**: overdue first, then due today, then new items (`repetitions === 0`).
- **Episode quiz**: includes all items for the selected episode regardless of `due_at`.
- **Reverse direction (`EN → ES`)**: swaps front/back on flashcards while sharing the item's `review_states` row.

**Fill-in-the-blank**: applies to `word` and `phrase` items whose `context_sentence` contains `text` (matched on word boundaries, case- and accent-insensitive). The matched span is replaced by `____`; the user's answer is accepted if it matches `text` or `lemma` (case-insensitive; accent-insensitive when `accent_sensitive` is off). Correct maps to **Good**; wrong or "show answer" maps to **Again**. Items without a matchable `context_sentence` fall back to flashcards.

## 9. Screens

0. **Login (`/login`)**
   - Email + password or magic link via Supabase Auth. Redirects to Capture once authenticated.
1. **Capture (home)**
   - Top bar: current show / episode (tap to change).
   - Input box + Translate button.
   - Result card: translation (editable), lemma, pos, note, optional context sentence field, **Regenerate**, **Save** (plus raw save fallback if API fails).
   - "Recently saved" list below.
2. **Library**
   - Grouped list: Show → Episode → items (plus Uncategorized). Search and filters (type, show, episode, learned status). Tap an item to edit or delete.
3. **Review**
   - Scope picker (this episode / show / all due / episode quiz) → mode picker (flashcards / fill-in-the-blank / mixed) → card view → session summary.
4. **Settings**
   - Account info + Sign out, export / import JSON, Anki CSV, reset all data, accent sensitivity, review direction.

## 10. Milestones

| # | Milestone | Outcome |
|---|-----------|---------|
| M1 | Next.js + Vercel deploy, Supabase project + Auth login, `/api/translate` gated by Supabase session | Authenticated translation online |
| M2 | Supabase Postgres schema + RLS, Capture screen + local cache + session bar | Capture & sync across phone and laptop |
| M3 | Library (grouped, search, filters, edit, delete) + dedupe logic | Organized synced vocabulary |
| M4 | Review: flashcards + SM-2 | Spaced repetition working across devices |
| M5 | Fill-in-the-blank + episode quiz | Full review modes |
| M6 | Export / import JSON, Anki CSV, reset, mobile/keyboard polish | v1 complete |

## 11. Acceptance criteria (v1)
- Signing in on phone and laptop with the same Supabase account displays the exact same shows, episodes, items, and review due dates.
- A word typed on the phone returns a translation and is saved with the current show/episode in two taps.
- Saving the same normalized text twice does not create a duplicate; it updates `seen_count` and `episodes_seen`.
- The Library shows items grouped by show and episode with accurate counts.
- An item appears in review on its due date, and its next due date updates across devices according to the answer.
- Fill-in-the-blank works for word/phrase items with a matching context sentence and falls back cleanly otherwise.
- A JSON export can be re-imported without creating duplicates.
- `GEMINI_API_KEY` is never exposed to the browser, unauthenticated `/api/translate` requests return `401`, and RLS prevents cross-user data access.

## 12. Risks and open questions
- **Supabase free-tier inactivity pause**: Supabase free projects pause after 7 days of no activity. Mitigation: regular use keeps it active; JSON export provides instant backup; can upgrade or keep-alive ping if needed.
- **No offline write queue in v1**: saving/reviewing requires internet to hit Supabase. Mitigation: fast queries + local translation cache; v2 can add an offline IndexedDB write queue (e.g. PowerSync / RxDB / custom outbox).
- **Free-tier Gemini limits**: rate limits and terms change. Mitigation: local translation cache, plus ability to swap the LLM provider behind `/api/translate`.
- **Translation quality on slang**: mitigated by **Regenerate** and editable translation/note fields.
- **Later ideas**: `.srt` import, browser text-to-speech, stats (words per week), direct Anki sync, PWA install.
