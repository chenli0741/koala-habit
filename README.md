# Koala Habit

Koala Habit is a family habit-building app for elementary school children. Kids complete learning, movement, and life tasks to unlock entertainment time and grow animal companions. Parents set goals, confirm outcomes, and help children build self-discipline.

## Workspace

- `web/` - Web app for child tasks and parent/admin workflows
- `server/` - API and domain logic
- `ios/` - Native iOS WebView shell that loads the web app

## First Milestone

1. Child sees today's missions.
2. Child completes learning, movement, and life tasks.
3. Parent confirms outcomes.
4. Child earns reward time and companion growth.

## Preview Deploy

The preview API is declared in `render.yaml` as a Render web service plus a preview Postgres database. Create the Render blueprint from this repository, then the API will be available at:

```text
https://koala-habit-api-preview.onrender.com
```

## Koala Academy integration

On the Habit API server, configure `DATABASE_URL`, the Academy-issued `KOALA_ACADEMY_API_KEY`, and two independently generated random secrets of at least 32 bytes. Keep `HABIT_ACADEMY_SESSION_SECRET` on Habit and share `HABIT_WEBHOOK_SECRET` securely with Academy. `KOALA_ACADEMY_ORIGIN` defaults to the Academy production origin. Use the matching Academy origin, API key, and shared secret in each environment.

Configure Academy's `HABIT_WEBHOOK_URL` as `https://<habit-api-host>/webhooks/koala-academy` and set the shared `HABIT_WEBHOOK_SECRET` there. Bind each Habit child ID to the intended Academy student under provider `koala_habit` in Academy's `ExternalIdentity` table. Use the exact Habit child ID as `externalStudentId`.

Sign into Habit with the parent's email and password, then choose **Koala Academy practice** when creating a child task. Existing browser sessions need a fresh sign-in after enabling the integration, and Academy access expires after 12 hours. The seeded demo password cannot grant Academy access. Use a password account with a private credential for real students.

The completed Academy session earns the task's configured Habit reward. The webhook response includes the event ID, task ID, and handling outcome. Habit keeps webhook receipts without automatic expiry. If Academy setup is temporarily unavailable, Habit keeps the task and retries assignment creation at launch. A parent can cancel an open task and create a new one if its practice settings need correction.

Run the integration test against a dedicated disposable PostgreSQL database. The test starts a local Academy stub and verifies signed completion, replay protection, and a failed delivery followed by a successful retry.

```bash
HABIT_ACADEMY_TEST_DATABASE_URL='postgresql://localhost/<test-db>?sslmode=disable' \
  node --import tsx --test server/test/academy.integration.ts
```

## Local Development

```bash
npm run restart
```

Or run each service separately:

```bash
npm run server
npm run web
```

Open the iOS shell in Xcode:

```bash
npm run ios:open
```

Build the iOS shell for the simulator:

```bash
npm run ios:build
```
