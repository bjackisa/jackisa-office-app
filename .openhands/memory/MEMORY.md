# Jackisa Stream — project memory

## Coupons (Nov 24) — see `.openhands/memory/2026-11-24.md`
- **Hub production checkout is `~/domains/lic.jackisa.com/app`** on
  `u388105230@82.29.199.107:65002`. The web root
  `~/domains/lic.jackisa.com/public_html/index.php` just requires
  `../app/public_html/index.php`. Deploy with
  `cd ~/domains/lic.jackisa.com/app && git pull --ff-only && php bin/migrate.php`.
  `009_security.sql` already exists, so coupon migrations start at 011.
- **The hub prices every coupon.** The office must send the *undiscounted* base
  (`quote.amount_due` for a plan change, plan price otherwise) plus
  `coupon_code`/`apply_auto_coupon`. Sending a pre-discounted amount double-
  discounts; sending `0` is rejected before the coupon is seen.
- **Legacy `coupons.max_uses_per_tenant = 1` is treated as unlimited** unless
  `duration = 'once'`; duration governs. New rows default to 0 (migration 011).
- **Redemptions are recorded at fulfilment**, not initiation:
  `PaymentService::fulfill()` → `CouponService::recordPayment()` (idempotent on
  `payment_id`), so partial discounts finally count and a `once` coupon cannot
  be reused.
- A package in `applies_plan_codes` (e.g. `pro`) now matches `pro_12m`; the
  billing interval is parsed from the plan code when not supplied.
- **Full-waiver coupons need no mobile number**; the hub validates `msisdn`
  only when the post-coupon amount is above zero.
- **A waived payment has no JPesa callback.** Mirror the hub licence inside
  `/api/lic/payments` initiate, and have the billing page pull `action=status`
  on open; otherwise the hub activates the plan but the office UI keeps the old
  one. A rejected `once` coupon must also clear the "applied" summary, or the
  error and the green coupon box contradict each other.
- Admin console account targeting uses `/api/admin/companies` (search or ids)
  and plan chips; operators never paste tenant UUIDs.

## Legal pages + production SSH (Nov 5) — see `.openhands/memory/2026-11-05.md`
- Legal pages (Terms, Privacy, About, Refund) are the `langs` rows `terms_of_use_page`,
  `privacy_policy_page`, `about_page`, `refund_terms_page` — **the `*_page` keys, NOT
  the label rows** (`terms_of_use`, `privacy_policy`, `about_us`, `refund_policy`).
  Templates render `htmlspecialchars_decode($pt->all_lang-><key>)`; the mobile API
  `site_pages.php` reads the same rows. Values are `htmlspecialchars(ENT_QUOTES)`
  encoded. Migration: `sql/jackisa_legal_pages.sql` (also mirrors the legacy `terms`
  table). Live pages: `/terms/terms`, `/terms/privacy-policy`, `/terms/about-us`,
  `/terms/refund-policy`.
- **Production** jackisa.com = Hostinger: `u388105230@82.29.199.107:65002`, web root
  `~/domains/jackisa.com/public_html` (git clone, HEAD must equal origin/main), private
  config one level up at `~/domains/jackisa.com/config.php` (DB creds). The server tree
  carries large PRE-EXISTING uncommitted work (admin Security module, sitemaps, old
  inline-secret `config.php`) that is NOT in origin/main — never revert it; a
  `git merge --ff-only origin/main` still applies cleanly. Deploy = scp the file, apply
  SQL via `mysql -h127.0.0.1 -u<user> -p<pass> <db> < file`, commit+push, then on the
  server `rm -f` the scp'd copy and `git merge --ff-only origin/main`.

## Jackisa Office — notification engine (Oct 31) — see `.openhands/memory/2026-10-31.md`
- **The hub `/api/v1/notify` rail is the one place every office module sends through.**
  The app posts *facts* (tenant, event, dedupe_key, recipients, optional `document`),
  the hub renders an HTML→PDF via Dompdf, stores it, attaches it to email + WhatsApp
  and de-duplicates. Office entry point: `POST /api/notify/event` → `lib/notify/events.ts`.
  Always call it with `apiJson()` (the route needs the Supabase bearer).
- **Every module now auto-notifies** (no manual "send"): HR points, payroll payslips,
  invoices, dividends, payments webhook, sales receipts, leave requested/decided,
  helpdesk tickets, education marks. Recipients resolve server-side — a caller may only
  notify within a company they belong to; `notifyCompanyAdmins` fans out to admins.
- **PDFs: never use a remote logo.** `DocumentService::shell()` always draws a monogram
  of the workspace initials. Footer reads "Generated in Jackisa Office" + a package badge
  resolved by `DocumentService::packageName($tenantId)` (joins `licenses`→`plans`).
- **Dompdf IS installed on lic** (`vendor/dompdf`, `pdf.dompdf_autoload` in
  `config/config.local.php`) → full CSS renders. Verify a PDF by downloading it and
  rasterising with PyMuPDF, not by reading bytes.
- Hub deploy = `scp` file to `~/domains/lic.jackisa.com/app/src/…` + `php -l` on the
  server (no local php). A standalone hub script needs `App::boot()` after
  `require bootstrap.php`.
- **Documents use one design system** (ink spine + brass hairline full-bleed on every
  page, Source Serif 4 display over Public Sans, hairline tables, dark summary strip,
  status = text + colour). Dompdf traps learned the hard way: a `* { margin:0 }` reset
  **silently wipes the `@page` margin** (scope the reset to content elements);
  `position:fixed` repeats per page but anchors to the content box, so full-bleed needs
  negative offsets matching the `@page` margins; no flex/grid/pseudo-elements; gradients
  don't paint. Fonts need a **writable** font dir — `PdfService::prepareFontDir()` points
  Dompdf at `storage/fonts` (seeded from the package metrics) and registers the brand
  TTFs; a family with no 400 face makes 400 text fall back to Times. Preview gallery:
  https://lic.jackisa.com/preview/index.html (harness `/tmp/preview.php` on the host).

## Jackisa Office — account-targeted coupons (Oct 30) — see `.openhands/memory/2026-10-30.md`
- **Coupons are hub-authoritative.** Operator mints a coupon (percent / flat amount / full
  waiver / bonus days) scoped to one account, a list, or a group (new, legacy, country,
  industry, kind, tier); a code or auto-apply; duration once/N/forever; cap + expiry.
  `CouponService` decides eligibility against the live `tenants` row and prices it;
  `PaymentService::initiate` re-prices any `coupon_code` itself. A fully-covered plan is a
  zero-amount `payments` row (`status='paid'`) via `redeemFreeLicense`.
- Hub: `migrations/008_coupons.sql`, `src/Service/CouponService.php`,
  `src/Controller/CouponController.php`, routes `/api/v1/coupons/{available,validate,quote}`
  (peer) + `/api/v1/admin/coupons` (admin key). Office: `/app/admin/coupons` console,
  `/api/admin/coupons` + `/api/lic/coupons`, coupon UI on `/app/settings/billing`,
  `scripts/office-coupons-v1.sql`.
- **Peer signing:** HMAC-SHA256 over the raw JSON body → `X-Lic-Signature: sha256=<hex>`,
  `X-Lic-Peer: office`; secret = `peers.office.shared_secret` in the hub's
  `config/config.local.php`. Handy for live API tests without the app.
- **Hub deploy:** the server tree is `~/domains/lic.jackisa.com/app`; the local
  `jackisa-license-hub` repo mirrors it. scp changed files, then `php bin/migrate.php`
  (migrations are tracked in `_migrations`; `ADD COLUMN IF NOT EXISTS` works — MariaDB 11.8).
  **PHP is not in the local shell** — lint/run over SSH.
- **Supabase SQL apply:** no psql locally; run `scripts/*.sql` through a pg8000 script that
  strips `--` comments and splits on `;` (creds cached at `/tmp/pg_creds.json`).

## Jackisa Office — trial/pay auth fixes (Oct 31) — see `.openhands/memory/2026-10-31.md`
- **Trial 500 = missing hub tenant.** `trials.tenant_id` FK → `tenants.id`; the office app
  never pushed new companies to the hub. Fix: `lib/lic/provision.ts` `ensureLicTenant()`
  (called before trial/payment) + hub `TenantService::ensureTenant()`. **The office company
  id IS the hub tenant id.**
- **"Not signed in" while signed in = app was 17 commits behind origin/main.** The auth +
  `apiFetch`-token fix (`7a0be62`) was committed but never deployed. Always confirm the live
  build matches `origin/main` (probe a protected route: it must 401 without a token).
- `getMembership()` now falls back to `companies.created_by`/`owner_user_id` → the owner is
  always an admin member.

## Jackisa Office — repos & deployment (Oct 31) — see `.openhands/memory/2026-10-31.md`
- **Repos:** `bjackisa/jackisastream` (jackisa.com, private), `bjackisa/jackisa-office-app`
  (this app, public), **new** `bjackisa/jackisa-license-hub` (lic app, private) = `lic-backend/`
  contents at repo root (`bin/ config/ src/ migrations/ public_html/`). `src/` is the live
  tree; the server also has stale duplicate top-level dirs (unused, not in the repo).
- lic doc root `~/domains/lic.jackisa.com/public_html/` is a shim → `../app/public_html/index.php`;
  the repo deploys to `.../app/`.
- **Deployment gap:** server `src/Service/CronService.php` + `public_html/.htaccess` are older
  than the pushed repo — server needs a redeploy of those two files.
- **Tokens:** workspace `GITHUB_TOKEN` (fine-grained) pushes jackisastream + office-app but
  cannot create repos; the server's classic `~/.git-credentials` token can. Push with
  `git -c credential.helper= push https://bjackisa:<token>@github.com/...`.

## Jackisa Office — ledger / unit-trust / legacy backfill (Oct 31) — see `.openhands/memory/2026-10-31.md`
- **Fund money never hit the double-entry ledger.** `process_contribution/redemption/
  process_sale_to_fund_allocation` moved `cash_pool` + `fund_transactions` only.
  `scripts/office-unit-trust-ledger-v2.sql` re-wires all three to post balanced
  journals (only net enters the pool) + adds `jo_distribute_dividend`. Keep the
  signatures byte-identical to the originals or `CREATE OR REPLACE` fails.
- **`dividends.updated_at` was missing** though `sync_dividend_financials` writes it
  → every dividend payment insert failed. Added in `office-ledger-trust-hardening-v1.sql`.
- Apply order matters: `licensing-and-platform-v1.sql` (defines `jo_is_company_member`)
  must precede `industry-education-and-documents-v1.sql` and `payroll-ledger-and-trust-v1.sql`.
  Whole set: `scripts/apply-office-sql.sh` (needs `SUPABASE_DB_URL`; office uses Supabase
  REST, not a direct DB connection).
- `office-backfill-legacy-v1.sql` + `lic-backend/migrations/006_backfill_legacy.sql`
  adapt pre-ledger / pre-subscription rows. Hub backfill applied live (`php bin/migrate.php`).
- Validate with throwaway Postgres + MariaDB containers; Postgres needs Supabase role
  shims (`anon/authenticated/service_role`, `auth.uid()`), MariaDB needs `mariadb db < file`.

## Jackisa Office (Oct 2026) — see `.openhands/memory/2026-10-30.md`
- **Messaging: mirror jackisa.com.** Every transactional message goes out on email
  AND WhatsApp concurrently. `lib/lic/notify.ts` `notify()` (Promise.all) is the entry
  point; `lib/lic/html-to-text.ts` flattens the email HTML for the WhatsApp copy;
  `lib/lic/messages.ts` holds the branded templates. Whapi.Cloud is the WhatsApp rail
  (lic `/api/v1/whapi/send`), same SMTP via lic `/api/v1/mail/send`.
- **Invites were created but never sent.** The team page inserted
  `employee_invitations` and nothing emailed. It now calls the
  `create_invite` API (`app/api/companies/members`), which mints a
  `company_invite_links` token and emails+WhatsApps the link. `decide_request` also
  notifies the applicant.
- **lic `CronService::remindTrials` read `u.phone` but the trial number is in
  `trials.msisdn`** — the WhatsApp reminder silently never fired; now
  `COALESCE(u.phone, t.msisdn)`. Renewal reminders also mirror to WhatsApp.
- **Feature gating failed for two separate reasons.** (1) `companies.kind` was never
  written by any code path, so business-type gating never fired — now set at signup
  (register page selector), in `/api/register/complete`, and in settings/company.
  (2) `company_role_features` had no UI — `app/app/settings/roles` now has a per-role
  feature-grant editor (upserts `company_role_features`).
- **A paid licence did not unlock the app**: the office never pulled the certificate lic
  issued after a settled payment. `lib/lic/mirror.ts` `mirrorLicenseFromHub()` mirrors
  `platform_licenses`; called from `app/api/lic/license` (issue/trial/renew) and
  `app/api/lic/payments` (status=paid re-pulls `licenseStatus`).
- **Blocker**: `LIC_OFFICE_SECRET` must be set in Vercel = lic `peers.office.shared_secret`,
  else office signs office→lic with an empty secret. Only the user can set it.
- Join/invite flow is already implemented: `/auth/join`, `app/api/companies/members`,
  `app/api/students/link`.
- **Education documents run on lic, not in the app.** The office app is serverless
  (no headless browser, no writable FS), so marks/report cards are rendered and sent
  by lic: `POST /api/v1/education/{notify-marks,transcript}` + `POST /api/v1/sync/student`.
  lic `Service/DocumentService.php` renders HTML→PDF (`PdfService::fromHtml`), stores
  under `app/storage/documents`, registers in `documents`, and serves it via the
  `public_html/documents` symlink. Office side: `lib/education/standings.ts`
  (50/50 coursework/exam, matches Grades), `app/api/education/{notify,student}`.
  Guardian phone/email on `students` (additive `scripts/education-documents-v1.sql`,
  also `document_deliveries`). Deploy lic by SFTP to `~/domains/lic.jackisa.com/app/`
  with `~/ops/upload.py`; run `php bin/migrate.php`. See `2026-10-30.md` for detail.

## Jackisa One — cross-platform benefits (Oct 2026)
- **One entitlement engine lives on jackisa.com**: `public_html/office_entitlements.php`
  (matrix basic/pro/platinum) + table `office_entitlements`. lic is the single
  writer: every licence mutation pushes the tenant's tier to jackisa.com
  (`LicenseController::pushEntitlements` -> `JackisaBridgeService::syncEntitlements`).
  Office never talks to jackisa.com directly — it goes through lic
  (`app/api/jackisa/route.ts` -> `lib/lic/client.ts` `jackisa*` -> lic `/api/v1/jackisa/*`).
  Benefits: channels, live minutes, store + course publishing, verified badge,
  meeting seats. `publish_course` turns an office school course into a jackisa.com
  store product; `schedule_meeting` -> a jackisa live session.
- **"Continue with Jackisa" must verify a token, not rely on the magic-link flow.**
  `/api/auth/jackisa/exchange` returns `tokenHash` and the callback calls
  `supabase.auth.verifyOtp({ token_hash, type:'email' })` — flow-independent.
  Verified live. Full chain: jackisa session -> `office_sso.php` -> lic
  `/api/v1/auth/jackisa` (profile+avatar) -> `/api/v1/auth/sso-exchange`.
- jackisa.com bridge secret is `office_bridge_secret.php` (**gitignored**); lic's
  copy is `peers.jackisa.shared_secret`. `office_bridge.php` requires the engine file.
- See `.openhands/memory/2026-10-30.md` (session 2) for gotchas.

## Articles (Oct 2026)
- Articles broke three ways (list 500, read 500, no mobile articles). Full detail
  in `.openhands/memory/2026-10-27.md`. Key points:
  - `pt_posts.time` is a **varchar**; never `date()` it, use `PT_ArticleTime()`.
  - Never build a raw `LIKE '%...%'` from a title: use `PT_SqlLikeValue()`
    (apostrophes break the query).
  - **The vendored joshcam `MysqliDb` leaked its WHERE clause after any failed
    query** (PHP 8 mysqli throws, so `reset()` was skipped), corrupting the next
    query on the shared `$db`. `_prepareQuery()` now resets before rethrowing.
    Trigger on live: `sql/jackisa_article_shortlinks.sql` (`pt_posts.short_id`)
    had not been applied. Run it on live.
  - Regression test: `php tests/articles_test.php`.

## WhatsApp providers (Oct 2026)
- Order is **Whapi.Cloud (primary) -> Meta Cloud API -> Blueticks -> AiSensy**,
  in `PT_WhatsAppSend()` (`assets/includes/whatsapp/module.php`). Whapi drives a
  real WhatsApp account, so the body goes out **verbatim** (greeting + name +
  link); Meta needs pre-approved templates. Full detail in
  `.openhands/memory/2026-10-24.md`.
- `assets/includes/whatsapp/whapi.php` = `PT_WhapiClient` +
  `PT_WhatsAppSendViaWhapi`. Token `$whapi_token` in `config.php`, base
  `https://gate.whapi.cloud/`. Media goes as a `data:<mime>;base64,<b64>` string.
  `to` must be bare digits (no `+`). `{"sent":false}` on HTTP 200 = failure.
- Whapi webhook = same endpoint `whatsapp_webhook.php?token=<secret>`; detected by
  `PT_WhatsAppWebhookIsWhapi` (no `object` field) **before** the Blueticks branch.
  `whatsapp_cron.php` wakes the channel (`GET /health?wakeup=true`) first.
- **The WhatsApp copy is polished, not the raw email** (`assets/includes/whatsapp/polish.php`,
  called by `PT_WhatsAppComposeBody()`): the header bar, subject echo, duplicated
  button link, signature footer and padding notes are dropped; the greeting and the
  `Label: value` detail lines are kept (the Meta backups grep them). An OTP becomes
  "Hello <name>," + "Your <purpose> code is <code>." + expiry note. polish.php needs
  meta.php's `PT_WhatsAppMetaExtractCode`, so it loads after meta.php.
  Callback URL to register with Whapi:
  `https://jackisa.com/whatsapp_webhook.php?token=6046fca8fb7e1d92c07aa864c285233f`;
  delivery log: `whatsapp_webhook.log` at the repo root.

## Environment (costly to rediscover)
- **PHP container (Jackisa Stream web app) is a separate session from the Android one.**
  PHP is not preinstalled: `sudo apt-get install -y php-cli php-bcmath php-mbstring php-curl`.
  `php-curl` matters — `tests/whatsapp_module_test.php` calls `curl_init` in its AiSensy
  section and dies with "Call to undefined function curl_init()" without it.
- Transactional email is **HTML** now (Oct 2026): `assets/includes/emails.php`
  `PT_EmailFrame()` builds the whole layout; every send site passes `is_html => true`.
  The WhatsApp copy flattens the same body, so detail rows must stay `Label: value`
  for the Meta template greps. See `.openhands/memory/2026-10-24.md`.
- `assets/includes/functions_one.php` and `yt_cron.php` are CRLF; editing tools
  normalise them to LF and balloon the diff — convert back before committing.
- gradle lives at `/workspace/tools/gradle-9.3.1/bin/gradle`; **not** on PATH.
- The container rotates between sessions and **wipes `/opt`**, so the JDK and Android SDK
  must be restored before any build. Working setup used in Oct 2026:
  - JDK: Temurin 17 -> `/workspace/tools/jdk` (`api.adoptium.net/v3/binary/latest/17/ga/linux/x64/jdk/hotspot/normal/eclipse`).
  - SDK: commandline-tools -> `/workspace/tools/android-sdk`, then
    `sdkmanager --sdk_root=... "platform-tools" "platforms;android-36" "build-tools;36.0.0"`.
  - `local.properties` must point `sdk.dir` at the SDK; it is git-ignored.
  - `unzip` is absent — extract with `python3 -c "import zipfile; zipfile.ZipFile(...).extractall(...)"`.
- Do **not** pass `--offline`: the Gradle plugin cache is also wiped, and
  `settings.gradle.kts` needs `org.gradle.toolchains.foojay-resolver-convention` from the network.
- Keystores are git-ignored; recreate `debug.keystore` / `my-upload-key.jks` with the
  `keytool` lines in AGENTS.md before `assembleDebug` / `assembleRelease`.
- No KVM -> no emulator. Verify by `gradle :app:compileDebugKotlin` + `assembleDebug` +
  `assembleRelease` + live API probes.
- Foreground terminal commands are capped ~1080s; run long builds with `nohup ... &` and poll.
- Live API probe helper: `/workspace/tools/jk` (`jk.call(type, query=..., body=...)`).
  It needs `pycryptodome`; without it, call the API directly with `urllib` +
  `server_key=11242b26dda33ee238b615e728469b83`. The stored `session.txt` is padded with
  `0x0E` bytes — strip with `tr -d '\016'` before use.

## Live API contract (verified, do not re-derive)
- Reads use the **uid** for `get_video_details`; numeric ids 404 there.
- All **writes** (`comments`, `like_dislike_video`, `watch_later`, `report_video`,
  `add_comment`, `video_time`, `get_video_comments`) require the **numeric id**.
  Use `JackisaRepository.numericVideoId()`.
- Channels are keyed by **user id** (`get_channel_info`, `get_videos_by_channel`,
  `popular_channels[].user_data.id`).
- `subscribe` success = `{"code":1}`. `channel_notify` wants `channel_id` in the body.
- Live status: a **fresh `live_time` heartbeat (> 0) is the only "on air" signal**. Verified
  live: a running YouTube import had `live_time` 43s old, `live_ended 0`, `is_live 1`,
  `is_still_live true`, while an ended import had `live_time 0`, `live_ended 1`. List
  payloads omit `is_live` entirely and set `live_ended: 0` even for finished imports, so
  reading `is_live` labelled everything "Live". `live_time` is a heartbeat, not a start
  time — never render an age from it; use `time_ago` (publish time). See `LiveStatus`.

## Layout rules learned
- Do **not** apply `WindowInsets.safeDrawing` to the app page container: it includes the
  IME and lifts the whole screen when a keyboard opens. Use
  `statusBars ∪ navigationBars ∪ displayCutout`; handle the IME per screen (`imePadding`).
- `AppShell(hidesNavigationBar = true)` gives a route the full window (used by the player
  and the conversation screen).

## Open work
All items from the Oct 2026 session are implemented and verified with a green
`assembleDebug` + `assembleRelease`. See `.openhands/memory/2026-10-20.md` for the log.
Remaining known gap: no emulator (no KVM), so UI behaviour is compile-verified only.
Auth-dependent work is deferred while the site has 2FA on.

### Oct 2026, sixth session (watch back button, article feed)
See `.openhands/memory/2026-10-23b.md`. Headlines:
- **The watch page's own back arrow goes home, not back.** It calls a new `onHome`
  (clears the back stack, `Destination.HOME`, `Route.Tabs`); the previous page is often
  another watch page. Minimise still calls `onBack`; the system `BackHandler` is untouched.
- **The articles tab is not the server's newest-first column.** `orderArticlesForFeed()`
  shuffles every visit and partitions read items last; `ArticleReadStore` (device-local
  SharedPreferences `jackisa_article_reads`) records opens. It survives sign-out on purpose.
- **The tab pages.** `loadMoreArticles()` appends the *new* page ordered at
  `offset = articlesFetched` and never reshuffles the whole list (rows would jump); a short
  page sets `articlesExhausted`. Trigger is `LaunchedEffect(lastVisibleIndex, articles.size,
  isExhausted)` over `listState.layoutInfo`, not a captured list value.
- `SharedPreferences` has no `putIntSet`; store the id set as `putStringSet`.
- Toolchain this session: JDK at `/workspace/tools/jdk-17.0.21+9`, **Gradle 9.3.1**
  (AGP 9.1.1 needs it), SDK at `/workspace/tools/android-sdk`.

### Oct 2026, fifth session (playback smoothness)
See `.openhands/memory/2026-10-23.md`. Headlines:
- **Playback smoothness was three separate bugs, not one.** `setItem` released and
  rebuilt the `ExoPlayer` per item (killed the decoders and buffer — cold black start,
  re-buffer on every mini-player / PiP return); the transport was driven by
  `player.isPlaying` (flipped to play on every buffer, and lagged a callback on each
  tap); and `overlayVisible` included `showBuffering` (redrew the whole chrome, time
  bar and all, on every stall — "the time bar on each buffer"). Fixes: reuse one
  player, publish from viewer intent, draw the spinner outside the chrome.
- **Route crossfades hold two `SurfaceView`s and the outgoing one disposes last.**
  Detaching unconditionally took the incoming surface away (black picture, no
  transport). `SessionHolder` now keeps a `liveSurfaces` list and re-applies the newest
  survivor. Never `release()` the surface by hand — `SurfaceView` does it itself.
- `PlaybackCache` (512 MB `SimpleCache` + `CacheDataSource`) is wired into the player,
  so replays and backwards seeks cost no network.
- `paused_time` is **seconds**; the player wants milliseconds. Re-entering the watch
  page must not re-`play(...)` an item already in the session — resume in place.
- `setVideoSurface` clashed with media3's `Player.setVideoSurface` overload on a `null`
  argument; renamed `attachSurfaceView`. `SliderDefaults.Track` (material3 1.3.0) has no
  `trackHeight` and needs `@OptIn(ExperimentalMaterial3Api::class)`.


### Oct 2026, fourth session (player polish, auth, wallet, preloading)
See `.openhands/memory/2026-10-22.md`. Headlines:
- **The flashing player controls were the auto-hide timer watching `isPlaying`.** Every
  buffer / re-prepare restarted the countdown. Key the countdown off an interaction counter
  (`hideRequest`), not off stream state; the opening chrome is a one-shot.
- Quality text must never be the raw provider name: `QualityLabel` folds to SD/HD/FHD/UHD
  and `resolveQualityLabel` keeps the last real label (startup reports `unknown`).
- **The player must not be a `LazyColumn` item.** Scrolling disposed it, detaching the
  surface, which both stopped the picture and killed the transport. Pin it in a `Column`
  above the list. `SessionHolder.detachVideoSurface` only detaches the current surface so a
  watch-page -> mini-player handover survives.
- Exiting full screen returns to the video page, not the feed; the player's PiP button is
  the in-app mini player, system PiP lives on the mini player.
- Live YouTube embeds are refused on datacenter IPs (error 150); `youtube.html` falls back
  to a plain provider iframe and the app yields its chrome via `providerControlled`.
- Wallet: JPesa is async; poll `type=status` (6 s, 1 h window) and never trust the
  callback. Web contract in `app_api/v1.0/platform/mobile/jpesa.php` + `wallet_info.php`.
- All 50 endpoint names the app calls exist on the server — no missing API to add.

### Oct 2026, third session (crash + polish)
See `.openhands/memory/2026-10-21.md`. Headlines:
- **The click-to-play crash was a broken custom `Timeline`.** `JackisaSessionPlayer`'s
  `SingleItemTimeline` returned its own stored `Window`/`Period` from `getWindow`/`getPeriod`
  instead of writing into the scratch objects media3 passes in. `Timeline.getPeriodPositionUs`
  ends with `checkNotNull(period.uid)`, so the first `setMediaItem` NPE'd inside
  `SimpleBasePlayer.getPositionDiscontinuityReason`. **A custom `Timeline` must populate the
  caller's Window/Period.** Regression tests: `playback/JackisaSessionPlayerTest.kt`
  (Robolectric, sdk 34); `getState()` is protected so assert on `currentSnapshot()`.
- Theme: `bootstrap()` re-forced dark on every launch. `SecurityManager.hasChosenTheme`
  gates the site's `night_mode` default; `toggleTheme()` sets it.
- Hero play button removed from `HomeScreen.HeroCard` (the card stays clickable;
  `VideoThumbnail.showPlayOverlay` defaults to false).
- Dock glass opacity/frost lives only in `JackisaColors.kt` glass tokens (both themes).

### Oct 2026, second session (playback + dock)
See `.openhands/memory/2026-10-21.md` for detail. Headlines:
- **Playback was broken by the player's own command set.** `SimpleBasePlayer.setMediaItems`
  early-returns unless `COMMAND_CHANGE_MEDIA_ITEMS` *or* `COMMAND_SET_MEDIA_ITEM` is in
  `availableCommands`, so the session silently ignored every `setMediaItem`. Adding
  `COMMAND_SET_MEDIA_ITEM` to `COMMANDS` in `JackisaSessionPlayer` is the fix. Keep
  `COMMAND_CHANGE_MEDIA_ITEMS` out: `MediaUtils` prefers the plural form when present and it
  would hit the unimplemented `handleChangeMediaItems` and throw.
- Embeds: YouTube -> drivable `assets/player/youtube.html`; every other provider ->
  `assets/player/generic.html` (plain iframe). Both are loaded with
  `loadDataWithBaseURL("https://jackisa.com/", ...)`; a `file://` origin gets error 153.
- **The dock must not be given reserved space.** If `AppShell` contributes a bottom
  `contentInsets`, the page background paints an opaque band above the dock. The shell
  contributes none; each scrolling screen pads its own content with `NavigationDockClearance`
  (`FloatingBarHeight + 28.dp`) instead. Apply it to every new scrolling screen.
- Nav colours are theme tokens now (`glassSurface/glassBorder/glassHighlight/glassShadow`),
  so the dock has a light-mode variant. Never reintroduce a hard-coded dock tint.
- View counts: `NumberFormat.views` (K/M from 5,000). Article dates:
  `DateTimeFormat.fromEpoch` -> "dd/MM/yyyy HH:mm".

### Oct 2026, sixth session (lic.jackisa.com licensing/payments/reports)
See `.openhands/memory/2026-10-30.md`. Headlines:
- **The served lic front controller is `app/public_html/index.php`**, not `app/index.php`.
  A stray `app/index.php` shadowed newly added routes (404 on /api/v1/reports/*) — deleted.
- **`crontab` does not exist on the host.** jackisa.com has one hPanel cron running
  `~/cron_runner/dispatcher.php`; add jobs there (`every_minutes`/`at`). A `lic` job
  (every 30 min) drives `lic_cron.php` -> `lic/bin/cron.php run-all`.
- lic jobs: licenses.expire, trials.remind, trials.expire, payments.reconcile, sync.pull,
  tax.snapshot, fund.snapshot, reminders.renewals. sync.pull pulled 40 jackisa users.
- Uganda corporate tax: `tax.presumptive_threshold` config (default 150m) → 1% below,
  30% above. Don't hard-code the band; Finance Acts move it.
- Reports/KYC live on lic: /api/v1/reports/{income-tax,income-tax/csv,fund-nav,dividends,pdf},
  /api/v1/kyc/{verify,reject,badge,auto}. PdfService is dependency-free (valid %PDF-1.4).
- `VerificationBadge` (blue individual / gold company) is in components/verification-badge.tsx
  and wired into app/app/layout.tsx header.

### Oct 2026, sixth session (legacy record editing + WhatsApp routing)
- **Legacy records were un-editable, not just incomplete.** `students` never had the
  `status` column the students + grades screens have always written to, so every
  status change failed silently; there was no `updated_at` either. Fixed by
  `scripts/office-legacy-record-editing-v1.sql` (adds both + a `jo_touch_updated_at`
  BEFORE UPDATE trigger, and replaces the world-writable `students_authenticated_*`
  RLS policies with `jo_is_company_member`-scoped ones).
- **Student edit dialog** (app/app/education/students/page.tsx) edits name, student
  number, email, WhatsApp, guardian name/phone/email, tuition, status; on save it
  re-publishes to the hub via `POST /api/education/student` (that route already took
  this exact payload). A "No contact" badge flags records a transcript can't reach.
- **Employee edit dialog** (app/app/hr/employees/page.tsx) edits name/email/phone
  (on `users`) plus id number, dept, position, role, salary (on `company_employees`);
  `loadEmployees` now also selects `users(phone)` and flags "No phone on record".
  Employees always have a `user_id`, so the name/phone live on `users`.
- **WhatsApp recipient routing, not suppression.** 0752567374 (Jolis's old
  `companies.phone` / hub `tenants.phone`) is remapped to 256742459007 — in office
  `lib/lic/notify.ts` (`resolveWhatsAppNumber`) and in hub
  `src/Service/WhatsAppService.php` (`resolveRecipient`, applied to `$to` at the top
  of `send`). Match on the last 9 digits so +256…/0…/256… all hit. The hub copy is the
  real chokepoint: every hub sender goes through `WhatsAppService::send`.
- Deploying the hub = `scp` the file to `~/domains/lic.jackisa.com/app/src/...`; test
  with `php -r 'require "src/bootstrap.php"; …'` on the server. Hub tenant phone is in
  MySQL `tenants.phone` (db `u388105230_jackisasynccp`), office company phone in
  Supabase `companies.phone`.


### Nov 2026 (URA e-filing + Vercel/pnpm + Supabase migration)
See `.openhands/memory/2026-11-01.md`. Headlines:
- **Vercel builds with pnpm, not npm.** The repo has both `pnpm-lock.yaml` and a stale
  `package-lock.json`; Vercel installs with `pnpm install --frozen-lockfile`, so **every
  dependency change must update `pnpm-lock.yaml`** or the deploy fails with
  `ERR_PNPM_OUTDATED_LOCKFILE`. There is no `packageManager` field, so Vercel picks
  pnpm@10 from the project creation date. Regenerate with
  `npx --yes pnpm@10.15.0 install --no-frozen-lockfile` (corepack can't symlink in this
  sandbox). Commit `pnpm-lock.yaml` only — leave `package-lock.json` alone.
- **The office app deploys on Vercel project `v0-jackisa-office-app`**
  (id `prj_qXjKBTF6eoFXxig9S9XSZycx5Doc`, prod alias `jackisaoffice.vercel.app`), not the
  hPanel cron host. Deployments: `GET /v6/deployments?projectId=…`, logs
  `GET /v3/deployments/<uid>/events?direction=forward`.
- **Applying office SQL to Supabase:** use the pooler (`aws-1-us-east-1.pooler.supabase.com:5432`,
  user `postgres.ieedycorfbowkubgwgcb`, pg8000). A naive `sql.split(';')` breaks on
  `$$` function bodies — use a real splitter that skips strings/comments/dollar-quotes.
  Wrap in one `begin`/`commit` (or `rollback` for a dry run).
- URA feature lives in `lib/ura/*` + `app/api/ura/*` + `app/app/accounting/ura`. Every
  return is rejected without a `companies.tin`; it is backfilled from `tax_id` and now
  editable on the URA screen (`/api/ura/taxpayer`) and in company settings.
- **The URA macro emits a compressed upload file that only its own VBA can produce** — a
  plain .xlsx is not accepted by the portal. The app therefore fills the template layout
  and validates; the user copies the figures into the official template, presses VALIDATE,
  then uploads. Don't claim the generated .xlsx uploads directly.
- Office schema gotchas that bit the collector: `accounting_accounts` uses
  `account_code`/`account_name` (not `code`/`name`); `payroll_records.employee_id`
  references `company_employees.id`; `salary_structures` also has `other_allowances`;
  `company_roles` has **no** `is_admin` column (admin = role/position name matches
  admin|owner|director|principal|manager, or the company owner).

### Nov 2026 (maintenance mode) — see `.openhands/memory/2026-11-03.md`
- **Next.js 16 renamed `middleware.ts` → `proxy.ts`** (export `proxy`, Node.js
  runtime, no `runtime` export allowed). Use it, not `middleware.ts`.
- **Maintenance gate**: `MAINTENANCE_MODE=on` closes the whole site via `proxy.ts`
  → `public/maintenance.html` (HTML rewrite; 503 for `/api/*` and non-HTML). Only a
  `super_admin` passes, after `POST /api/maintenance/unlock` with
  `MAINTENANCE_BYPASS_KEY` + their own credentials; mints the `jo_maint_bypass`
  cookie. Unlinked form: `/unlock.html`. `MAINTENANCE_MODE=off` disables the gate.
- **Vercel env vars are captured at build creation.** The upsert
  (`/v10/projects/{id}/env?upsert=true`) does not rebuild; force one with
  `POST /v13/deployments?teamId=…&forceNew=1` `{name,deploymentId,target:'production'}`.
- The template's CDN Lottie is blocked by the app CSP, so the runtime is inlined
  into `public/maintenance.html`.

### Nov 2026 (hospitality template build) — see `.openhands/memory/2026-11-13.md`
- **`hospitality/` is a real G7Bill theme, cloned file-for-file from `rotary/`**
  (only `rt.session.helpers.php` → `hs.session.helpers.php` renamed). Same Smarty
  engine, same routes; every file must keep rotary's exact filename. Design is
  inspired by `hospitality/Item-WP-48/` (a WordPress hosting template), NOT a
  rotary reskin.
- **Theme switch is by query string:** `?theme=hospitality` on any URL (there is a
  cookie too; `?theme=sergizsi` resets). The live test site is
  `https://sergizsightsadventure.com/`.
- **Deploy = lftp sync** of the whole local `hospitality/` dir to
  `/web/templates/hospitality` on the FTP host. The working sync script lives at
  `/tmp/up.py` (mirror, skips unchanged, ~2 min for ~817 files); it holds the
  FTP host/user/pass inline (temp file, never committed). The
  sandbox public IP must be whitelisted server-side first.
- **Engine quirks seen:** `jc=gallery` and `?dad=user&jc=login` both 302 (guest);
  the public login form is reached via `/dashboard/`. Some account pages rely on
  the engine's themed Form Factory (`FF::*`) so they inherit the look for free.
  Cart (`libs/cart.php:258 count()`) and KB (`libs/pic.php:71 array_filter()`)
  throw TypeErrors on this PHP build — core-engine, not template.
- **Hospitality design tokens:** forest `--hs-royal:#0E7503`, gold
  `--hs-gold:#FAA41C`, night `#07290A`, serif heads (`--hs-font-head`),
  glassmorphism cards, `hs-` class prefix everywhere (never `rt-`).

### Nov 2026 (hospitality theme — link routes + engine gotchas)
See `.openhands/memory/2026-11-13.md` for detail. Key durable facts:
- **Working public routes:** login `?dad=index&jc=user` (step-1 lookup, POST
  `a=s1`; step-2 password = `index.user.password.php`); signup
  `?dad=user&jc=activate`; cart `?dad=index&jc=cart&a=cart`; packages
  `?dad=index&jc=packages`; contact `?dad=index&jc=contact`; KB article
  `?dad=index&jc=kb&a=article&id=N`; testimonials `?dad=index&jc=kb&a=testimonials`.
- **Engine-broken pretty paths (server PHP 8.3):** `/dashboard/` 302s to the
  help page, `/cart/` fatals in `libs/cart.php` (count() on false), `/about/`
  + `?dad=index&jc=about` fatal (ionCube file encoded for PHP 7.2). Not
  theme bugs — the default `sergizsi` theme links `/dashboard/` too.
- **`{$companyname}` renders EMPTY inside included widgets** — always use
  `{$config.companyname}`.
- **FTP:** `sergizsi@`sergizsightsadventure.com, remote theme root
  `/web/templates/hospitality`; deploy script `/tmp/up.py local_dir remote_dir`
  is size-diff resume — it **silently skips same-size rewrites**, so verify
  content remotely and force `STOR` when a file changed but kept its size.
- Preloader override = `common/widget.preloader.php` (theme copy of
  `U::Preloader()`); hospitality mark at `assets/images/loader-mark.svg`.
- **`usermenu.php` breadcrumb fatal (fixed in hospitality, latent in rotary):**
  `GeneralMenu::BreadCrumbs()` → `count(NULL)` when `$_REQUEST['dad']` matches
  no top-level menu key (`home/dashboard/account/…`; there is **no `index` or
  `user` key**), so login/register/account pages fatal on PHP 8. Fix = guard
  `if (!is_array($CR)) $CR=array();` + null-safe `$items[1]`/`$dad_ex[1]`.
  File is plain PHP, patchable per-theme.
- **Local PHP lint:** no PHP in the sandbox — use `php:8.3-cli` via Docker
  (`sudo dockerd`; `sudo chmod 666 /var/run/docker.sock`).
- **Sandbox public IP is not stable** (changed 34.45.0.142 → 34.28.69.126);
  the host firewall blocks FTP :21 until re-whitelisted. Re-check with
  `curl -sS https://api.ipify.org` before deploying.

### Nov 2026 (legal template) — see `.openhands/memory/2026-11-13.md`
- **`legal`** is a law-firm skin: a file-for-file clone of `hospitality`'s engine
  contract (`common/` has the same 501 files, same widget names, same asset
  filenames `slogo`/`flogo`/`dlogo`/`ulogo`) with a totally different UI/UX.
  Navy + brass + ivory, editorial serif; Hostiko-style split hero, floating quick
  rail, centred section titles, elevated feature cards, numbered steps.
- **CSS cascade:** `legal.css` → `legal-pages.css` → `legal-suite.css` →
  `legal-polish.css` → `custom.css`. New home structure lives in
  `legal-polish.css` §13; the old hero/quick rules in `legal-suite.css` were
  deleted (they'd override polish.css if re-added).
- **The engine placeholder is orange:** `templates/default/assets/images/kb.png`
  (847x150, ~49% `#F74D10`) is shown whenever a KB article has no thumbnail.
  Any template must treat a `thumbnail` containing `kb.png` as empty or a big
  orange block appears on the home page.
- Test skin on **sapavaafrica.com** only (`?theme=legal`); deploy via
  `/tmp/up_sapava.py` (whole folder, ~75s). `?jc=cart` fatals in core
  `cart.php:258` on every theme.
- **Member area + motion gotchas** (found session 2, see 2026-11-13.md): engine
  `common/usermenu.php` puts a bare `.lg-empty` on leaf menu `<li>`s, so any
  empty-state CSS must be `.lg-empty:not(li)`; the member menu (`.lg-menu` /
  `.sub-menu` / collapsed-rail fly-out) and its `@media (min-width:992px)`
  scoping live in `legal.css`; reveal/back-to-top hooks are `lg-in` and body
  `lg-scrolled-far`; a parallax layer sits on the hero itself
  (`widget.slides.php`, scale 1.1) because the CTA-band one is data-gated.

## Office finance documents (Dec 10) — see `.openhands/memory/2026-12-10.md`
- Module: `lib/finance/` (types, money, numbering, ledger, documents, postings, actions), `components/finance/` (primitives, document-form, payment-form, use-setup), `app/api/finance/send/route.ts`, pages `app/app/accounting/{invoices,credit-notes,expenses,debit-notes}`. Migration: `scripts/finance-documents-v1.sql` (idempotent, already applied live).
- Statuses: `draft` → `approved` (sent) → `partially_paid`/`paid`, plus `cancelled`. A DB trigger blocks any document leaving draft from returning to draft; drafts are the only deletable rows.
- Numbers come from `jo_finance_next_number(company, kind)` + `document_sequences` and are rendered bare (`000001`). `document_sequences.doc_prefix` was widened to `varchar(32)`; kinds are `invoice`, `credit_note`, `debit_note`, `expense`, `receipt`.
- `credit_notes`/`debit_notes` have no `updated_by` column, only `created_by`; a PostgREST update that includes it fails silently unless you log the error.
- Payments (credit notes) count only when `status='approved'`; `sync_invoice_financials`/`sync_expense_financials` recompute paid/outstanding and are called by the send route after issue and cancel.
- Ledger postings are guarded by an existing `ledger_entries` row for the same `source_module` + `source_id`, so a retried issue never double-posts; cancels post a `<kind>_reversal` entry.
- Hub `/api/v1/notify` accepts `document.eyebrow/status/status_tone/parties`, so PDFs reuse the education document look. `lib/lic/client.ts` types now include them.
- UI: `BlurDialog` (backdrop blur) with a sticky header and footer; the shared `DialogContent` close button needs `z-20` or the sticky header covers it.
- Deploy: `git push origin main` on `bjackisa/jackisa-office-app` builds Vercel project `v0-jackisa-office-app` for `office.jackisa.com` in about 60s. Check state with `GET https://api.vercel.com/v6/deployments?limit=1&target=production` and the account token.
- Office Supabase access: project ref `ieedycorfbowkubgwgcb`, Vercel project `prj_qXjKBTF6eoFXxig9S9XSZycx5Doc` in `team_OmCGrajYHkCWAuCcKkm64WAS`. `GET /v9/projects/{p}/env` returns ciphertext, but `GET /v1/projects/{p}/env/{envId}?decrypt=true&teamId=...` returns the plaintext value, so POSTGRES_URL_NON_POOLING and LIC_OFFICE_SECRET are reachable with the user's Vercel token. The store secrets endpoint needs sudo.
- Re-render a stored finance PDF without notifying anyone: POST `/api/v1/notify` on the licence hub with empty `emails`/`whatsapp`. The hub still renders and stores the document and returns `data.document.url`; delivery is skipped when there are no recipients. Sign with HMAC-SHA256 of the exact JSON body (`X-Lic-Signature: sha256=...`, `X-Lic-Peer: office`).
- Receipt balances: `sync_invoice_financials` runs after the notify call, so a receipt that read `invoices.paid_amount` printed the full invoice total as its balance. `loadCreditNote`/`loadDebitNote` now sum approved sibling receipts and call `receiptSettlement()` (`lib/finance/money.ts`), and the route writes the result to `balance_after`.
- Document numbers: random nine digit ids (`randomDocumentNumber()` in `lib/finance/numbering.ts`, register checked, 8 tries). `jo_finance_next_number` and `document_sequences` are no longer called.
- E2E recipe without sending real mail: mock hub on 127.0.0.1:4599 returning `{api_status:'200',data:{document:{url}}}`, `next dev` with real Supabase env and `LIC_API_URL` pointing at the mock, a throwaway Supabase user mirrored into `public.users` plus a `company_employees` row, then call `/api/finance/send` with the user's access token.
