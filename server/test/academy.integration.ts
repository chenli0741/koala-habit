import assert from "node:assert/strict";
import { createHmac, randomUUID } from "node:crypto";
import { createServer } from "node:http";
import { once } from "node:events";
import { test } from "node:test";

test("Academy setup, launch, signed completion, and reward deduplication", async () => {
  assert.ok(process.env.HABIT_ACADEMY_TEST_DATABASE_URL, "Use a dedicated disposable PostgreSQL database.");
  process.env.DATABASE_URL = process.env.HABIT_ACADEMY_TEST_DATABASE_URL;
  process.env.KOALA_ACADEMY_API_KEY = randomUUID();
  process.env.HABIT_ACADEMY_SESSION_SECRET = randomUUID();
  process.env.HABIT_WEBHOOK_SECRET = randomUUID();

  const childSuffix = randomUUID().slice(0, 8);
  const assignmentId = randomUUID();
  const sessionId = randomUUID();
  const requests: Array<{ url?: string; apiKey: unknown; body: Record<string, unknown> }> = [];
  const academy = createServer(async (req, res) => {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    requests.push({ url: req.url, apiKey: req.headers["x-api-key"], body: JSON.parse(Buffer.concat(chunks).toString()) });
    res.setHeader("Content-Type", "application/json");
    if (requests.length === 1) {
      res.writeHead(503).end("{}");
    } else {
      res.end(JSON.stringify({ assignmentId, sessionId, code: "single-use & test" }));
    }
  });
  academy.listen(0, "127.0.0.1");
  await once(academy, "listening");
  const address = academy.address();
  assert.ok(address && typeof address !== "string");
  process.env.KOALA_ACADEMY_ORIGIN = `http://127.0.0.1:${address.port}`;
  const { pool } = await import("../src/db.js");

  try {
    const { default: app } = await import("../src/app.js");
    const post = (path: string, body: unknown, token?: string) => app.request(path, {
      method: "POST",
      headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify(body)
    });
    const register = async (name: string) => {
      const res = await post("/auth/register/parent", { name, email: `${name}-${childSuffix}@example.com`, password: "local-testing-only" });
      assert.equal(res.status, 201);
      return res.json();
    };
    const { session, family } = await register("TestParent");
    const { session: otherSession } = await register("OtherParent");
    const duplicateRegistration = await post("/auth/register/parent", {
      name: "Duplicate", email: `TestParent-${childSuffix}@example.com`, password: "different-password"
    });
    assert.equal(duplicateRegistration.status, 409);
    assert.equal((await post("/auth/login/parent", {
      email: `TestParent-${childSuffix}@example.com`, password: "different-password"
    })).status, 401);
    const child = await post(`/families/${family.id}/children`, { name: "Test Child", pin: "4836", age: 9, grade: 4 });
    assert.equal(child.status, 201);
    const childId = (await child.json()).child.id;
    const input = {
      childId, title: "Fractions practice", target: "Complete the Academy questions", category: "Math",
      requestId: randomUUID(), academy: { subject: "math", grade: 4, questionCount: 10, topicIds: ["math.nf.add-subtract-fractions"] }
    };
    assert.equal((await post("/academy/missions", input)).status, 401);
    assert.equal((await post("/academy/missions", input, otherSession.academyToken)).status, 404);
    const created = await post("/academy/missions", input, session.academyToken);
    assert.equal(created.status, 201);
    const { id, setupError } = await created.json();
    assert.ok(setupError);
    assert.equal((await post(`/families/demo/missions/${id}/complete`, {})).status, 409);
    assert.equal((await post(`/academy/missions/${id}/launch`, {}, otherSession.academyToken)).status, 404);

    const event = {
      event: "session.completed", status: "completed", externalTaskId: id, assignmentId, sessionId,
      reportId: randomUUID(), firstTryCorrect: 8, hintCount: 2, durationSeconds: 420
    };
    const eventId = randomUUID();
    const raw = JSON.stringify(event, null, 2);
    const webhook = (options: { body?: string; eventId?: string; signature?: string; timestamp?: number } = {}) => {
      const timestamp = options.timestamp ?? Math.floor(Date.now() / 1000);
      const expected = createHmac("sha256", process.env.HABIT_WEBHOOK_SECRET!).update(`${timestamp}.${raw}`).digest("hex");
      return app.request("/webhooks/koala-academy", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-koala-event-id": options.eventId ?? eventId,
          "x-koala-timestamp": String(timestamp),
          "x-koala-signature": options.signature ?? `sha256=${expected}`
        },
        body: options.body ?? raw
      });
    };
    assert.equal((await webhook({ body: JSON.stringify(event) })).status, 401);
    assert.equal((await webhook({ signature: `sha256=${"0".repeat(64)}` })).status, 401);
    assert.equal((await webhook({ timestamp: Math.floor(Date.now() / 1000) - 301 })).status, 401);
    assert.equal((await webhook()).status, 503);
    assert.equal((await pool!.query("select * from academy_webhook_events where event_id = $1", [eventId])).rowCount, 0);

    const retry = await post("/academy/missions", input, session.academyToken);
    assert.deepEqual(await retry.json(), { id, assignmentId, sessionId });
    const launch = await post(`/academy/missions/${id}/launch`, {}, session.academyToken);
    assert.equal(launch.status, 200);
    assert.equal(launch.headers.get("cache-control"), "no-store");
    const launchUrl = new URL((await launch.json()).launchUrl);
    assert.equal(launchUrl.pathname, "/launch");
    assert.equal(launchUrl.searchParams.get("code"), "single-use & test");
    assert.deepEqual(requests.map((req) => req.url), [
      "/api/v1/assignments", "/api/v1/assignments", `/api/v1/assignments/${assignmentId}/launch-codes`
    ]);
    assert.ok(requests.every((req) => req.apiKey === process.env.KOALA_ACADEMY_API_KEY));
    assert.deepEqual(requests[0].body, requests[1].body);
    assert.equal(requests[1].body.externalStudentId, childId);
    assert.equal(requests[1].body.externalTaskId, id);
    assert.equal(requests[1].body.source, "koala_habit");
    assert.equal(requests[1].body.idempotencyKey, id);
    assert.deepEqual(requests[2].body, { externalStudentId: childId, expiresInSeconds: 600 });

    const responses = await Promise.all([webhook(), webhook()]);
    assert.ok(responses.every((response) => response.status === 200));
    const receipts = await Promise.all(responses.map((response) => response.json()));
    assert.ok(receipts.every((receipt) => receipt.eventId === eventId && receipt.externalTaskId === id));
    assert.deepEqual(receipts.map((receipt) => receipt.outcome).sort(), ["completed", "duplicate"]);
    const separateDelivery = await webhook({ eventId: randomUUID() });
    assert.equal((await separateDelivery.json()).outcome, "already_closed");
    assert.equal((await post(`/academy/missions/${id}/launch`, {}, session.academyToken)).status, 409);

    const { rows: [result] } = await pool!.query(
      `select occurrence.status, occurrence.progress, actual_minutes, points, minutes
       from task_occurrences occurrence
       join completion_records completion on completion.occurrence_id = occurrence.id
       join reward_records reward on reward.occurrence_id = occurrence.id
       where occurrence.id = $1`, [id]
    );
    assert.deepEqual(result, { status: "done", progress: 10, actual_minutes: 7, points: 10, minutes: 10 });
    assert.equal((await pool!.query("select id from reward_records where occurrence_id = $1", [id])).rowCount, 1);
    const { rows: [receipt] } = await pool!.query(
      "select report_id, first_try_correct, hint_count, duration_seconds from academy_webhook_events where event_id = $1", [eventId]
    );
    assert.deepEqual(receipt, { report_id: event.reportId, first_try_correct: 8, hint_count: 2, duration_seconds: 420 });
  } finally {
    academy.close();
    await pool?.end();
  }
});
