import { createHmac, timingSafeEqual } from "node:crypto";
import { HTTPException } from "hono/http-exception";
import { z } from "zod";
import { inTransaction, insertCompletionReward, insertMission, insertTaskEvent, pool, type MissionInput } from "./db.js";

export const academySource = "koala_academy";
const integrationSource = "koala_habit";

export const academySettingsSchema = z.object({
  subject: z.enum(["math", "reading", "chinese", "science"]),
  grade: z.number().int().min(3).max(6).optional(),
  topicIds: z.array(z.string().trim().min(1).max(120)).max(30).default([]),
  difficulty: z.enum(["foundation", "advanced", "challenge", "adaptive"]).default("adaptive"),
  questionCount: z.number().int().min(1).max(50).default(10),
  mode: z.enum(["practice", "diagnostic", "review", "mistake_variant"]).default("practice")
});

type AcademySettings = z.infer<typeof academySettingsSchema>;
type Assignment = {
  occurrence_id: string;
  external_student_id: string;
  settings: AcademySettings;
  assignment_id: string | null;
  session_id: string | null;
  status: string;
};

function hmac(secret: string, value: string | Buffer) {
  return createHmac("sha256", secret).update(value).digest("hex");
}

function matches(expected: string, actual: string) {
  const left = Buffer.from(expected);
  const right = Buffer.from(actual);
  return left.length === right.length && timingSafeEqual(left, right);
}

export function academyFamilySession(familyId: string) {
  const secret = process.env.HABIT_ACADEMY_SESSION_SECRET;
  if (!secret || Buffer.byteLength(secret) < 32) return undefined;
  const payload = Buffer.from(JSON.stringify({ familyId, exp: Date.now() + 30 * 24 * 60 * 60 * 1000 })).toString("base64url");
  return `${payload}.${hmac(secret, payload)}`;
}

export function requireAcademyFamily(authorization?: string) {
  const secret = process.env.HABIT_ACADEMY_SESSION_SECRET;
  if (!pool || !secret || Buffer.byteLength(secret) < 32 || !process.env.KOALA_ACADEMY_API_KEY) {
    throw new HTTPException(503, { message: "Koala Academy integration is unavailable." });
  }
  const [payload, signature, extra] = authorization?.match(/^Bearer (\S+)$/i)?.[1].split(".") ?? [];
  if (payload && signature && !extra && matches(hmac(secret, payload), signature)) {
    const session = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { familyId: string; exp: number };
    if (session.exp > Date.now()) return session.familyId;
  }
  throw new HTTPException(401, { message: "Sign in with your Habit parent email and password to use Koala Academy." });
}

function academyOrigin() {
  return new URL(process.env.KOALA_ACADEMY_ORIGIN ?? "https://koala-academy-five.vercel.app").origin;
}

async function academyPost(path: string, body: object) {
  try {
    const response = await fetch(`${academyOrigin()}/api/v1${path}`, {
      method: "POST",
      body: JSON.stringify(body),
      headers: { "content-type": "application/json", "x-api-key": process.env.KOALA_ACADEMY_API_KEY! },
      redirect: "error",
      signal: AbortSignal.timeout(8000)
    });
    if (!response.ok) {
      const error = z.object({ error: z.object({ message: z.string() }) }).safeParse(await response.json());
      if (error.success && [400, 404, 422].includes(response.status)) {
        throw new HTTPException(422, { message: error.data.error.message });
      }
      throw new Error(`Academy returned HTTP ${response.status}`);
    }
    return await response.json() as unknown;
  } catch (error) {
    if (error instanceof HTTPException) throw error;
    throw new HTTPException(502, { message: "Koala Academy could not be reached. Please try again." });
  }
}

async function getAssignment(familyId: string, id: string) {
  const { rows } = await pool!.query<Assignment>(
    `select linked.*, occurrence.status
      from academy_assignments linked
      join task_occurrences occurrence on occurrence.id = linked.occurrence_id
      join children child on child.id = occurrence.child_id
      where linked.occurrence_id = $1 and child.family_id = $2`,
    [id, familyId]
  );
  if (!rows[0]) throw new HTTPException(404, { message: "Academy task not found." });
  return rows[0];
}

async function provisionAssignment(assignment: Assignment) {
  if (assignment.assignment_id && assignment.session_id) {
    return { assignmentId: assignment.assignment_id, sessionId: assignment.session_id };
  }
  const id = assignment.occurrence_id;
  const response = z.object({ assignmentId: z.string().min(1), sessionId: z.string().min(1) }).safeParse(
    await academyPost("/assignments", {
      ...assignment.settings,
      source: integrationSource,
      externalTaskId: id,
      externalStudentId: assignment.external_student_id,
      idempotencyKey: id
    })
  );
  if (!response.success) throw new HTTPException(502, { message: "Academy did not return an assignment and session." });

  const { assignmentId, sessionId } = response.data;
  const result = await pool!.query(
    `update academy_assignments set assignment_id = $2, session_id = $3
      where occurrence_id = $1 and (assignment_id is null or (assignment_id = $2 and session_id = $3))`,
    [id, assignmentId, sessionId]
  );
  if (!result.rowCount) throw new HTTPException(502, { message: "Could not link the Academy assignment." });
  return { assignmentId, sessionId };
}

export async function createAcademyMission(familyId: string, requestId: string, input: MissionInput, settings: AcademySettings) {
  const id = `academy-${requestId}`;
  await inTransaction(async (client) => {
    await client.query("select pg_advisory_xact_lock(hashtext($1))", [id]);
    const { rows: [child] } = await client.query(
      "select id from children where id = $1 and family_id = $2",
      [input.childId, familyId]
    );
    if (!child) throw new HTTPException(404, { message: "Child not found." });
    const { rows: [existing] } = await client.query<Assignment>(
      "select external_student_id from academy_assignments where occurrence_id = $1", [id]
    );
    if (existing) {
      if (existing.external_student_id !== input.childId) {
        throw new HTTPException(409, { message: "This task request already belongs to another child." });
      }
      return;
    }

    await insertMission({
      ...input,
      category: settings.subject,
      source: academySource,
      repeatRule: "FREQ=NONE",
      status: "todo",
      progress: 0,
      total: settings.questionCount,
      timeLimitMinutes: undefined,
      targetApp: undefined
    }, `template-${id}`, id, client);
    await client.query(
      "insert into academy_assignments (occurrence_id, external_student_id, settings) values ($1, $2, $3)",
      [id, child.id, JSON.stringify(settings)]
    );
  });

  const assignment = await getAssignment(familyId, id);
  try {
    return { id, ...await provisionAssignment(assignment) };
  } catch (error) {
    if (!(error instanceof HTTPException)) throw error;
    return { id, setupError: error.message };
  }
}

export async function launchAcademyMission(familyId: string, id: string) {
  const assignment = await getAssignment(familyId, id);
  if (assignment.status !== "pending") throw new HTTPException(409, { message: "This Academy task is no longer open." });
  const { assignmentId, sessionId } = await provisionAssignment(assignment);
  const response = z.object({
    code: z.string().min(1).max(512),
    assignmentId: z.literal(assignmentId),
    sessionId: z.literal(sessionId)
  }).safeParse(await academyPost(`/assignments/${encodeURIComponent(assignmentId)}/launch-codes`, {
    externalStudentId: assignment.external_student_id,
    expiresInSeconds: 600
  }));
  if (!response.success) throw new HTTPException(502, { message: "Academy did not return a valid launch code." });
  const launchUrl = new URL("/launch", academyOrigin());
  launchUrl.searchParams.set("code", response.data.code);
  return { launchUrl: launchUrl.href };
}

export async function cancelAcademyMission(familyId: string, id: string) {
  await getAssignment(familyId, id);
  await inTransaction(async (client) => {
    const { rows: [task] } = await client.query(
      `update task_occurrences set status = 'skipped', actual_end_at = now(), updated_at = now()
       where id = $1 and status = 'pending' returning child_id`,
      [id]
    );
    if (!task) throw new HTTPException(409, { message: "This Academy task is no longer open." });
    await insertTaskEvent({
      childId: task.child_id,
      occurrenceId: id,
      eventType: "cancelled",
      title: "Academy task cancelled",
      content: "The parent cancelled this task in Koala Habit."
    }, client);
  });
}

const metric = z.number().int().min(0).max(2147483647);
const eventSchema = z.object({
  event: z.literal("session.completed"),
  status: z.literal("completed"),
  externalTaskId: z.string().min(1).max(120),
  assignmentId: z.string().min(1).max(120),
  sessionId: z.string().min(1).max(120),
  reportId: z.string().min(1).max(120),
  firstTryCorrect: metric,
  hintCount: metric,
  durationSeconds: metric
});

export async function processAcademyWebhook(request: Request) {
  const secret = process.env.HABIT_WEBHOOK_SECRET;
  if (!pool || !secret || Buffer.byteLength(secret) < 32) {
    throw new HTTPException(503, { message: "Academy webhook is unavailable." });
  }
  const timestamp = request.headers.get("x-koala-timestamp") ?? "";
  const signature = request.headers.get("x-koala-signature") ?? "";
  if (!/^\d{1,12}$/.test(timestamp) || Math.abs(Date.now() / 1000 - Number(timestamp)) > 300) {
    throw new HTTPException(401, { message: "Invalid webhook timestamp." });
  }
  const rawBody = Buffer.from(await request.arrayBuffer());
  const expected = createHmac("sha256", secret).update(`${timestamp}.`).update(rawBody).digest("hex");
  if (!matches(`sha256=${expected}`, signature)) throw new HTTPException(401, { message: "Invalid webhook signature." });

  const eventId = z.string().min(1).max(128).parse(request.headers.get("x-koala-event-id"));
  let body: unknown;
  try {
    body = JSON.parse(rawBody.toString("utf8"));
  } catch {
    throw new HTTPException(400, { message: "Invalid webhook JSON." });
  }
  const event = eventSchema.parse(body);
  const outcome = await inTransaction(async (client) => {
    await client.query("set local statement_timeout = '3s'");
    const receipt = await client.query(
      `insert into academy_webhook_events
        (event_id, external_task_id, assignment_id, session_id, report_id, first_try_correct, hint_count, duration_seconds)
       values ($1, $2, $3, $4, $5, $6, $7, $8) on conflict (event_id) do nothing`,
      [eventId, event.externalTaskId, event.assignmentId, event.sessionId, event.reportId,
        event.firstTryCorrect, event.hintCount, event.durationSeconds]
    );
    if (!receipt.rowCount) return "duplicate";

    const { rows: [task] } = await client.query(
      `select occurrence.id, occurrence.child_id, occurrence.status, occurrence.total
       from task_occurrences occurrence
       join academy_assignments linked on linked.occurrence_id = occurrence.id
       where occurrence.id = $1 and linked.assignment_id = $2 and linked.session_id = $3
       for update of occurrence`, [event.externalTaskId, event.assignmentId, event.sessionId]
    );
    if (!task) throw new HTTPException(503, { message: "Academy assignment and session are not linked to this task." });
    if (task.status !== "pending") return "already_closed";

    const minutes = Math.ceil(event.durationSeconds / 60);
    await client.query(
      "update task_occurrences set status = 'done', progress = total, actual_end_at = now(), updated_at = now() where id = $1",
      [task.id]
    );
    await client.query(
      `insert into completion_records (id, occurrence_id, child_id, actual_minutes, completed_quantity, parent_confirmed)
       values ($1, $2, $3, $4, $5, false)`,
      [`academy-completion-${task.id}`, task.id, task.child_id, minutes, task.total]
    );
    await client.query(
      `insert into task_execution_records (id, occurrence_id, child_id, occurrence_date, status)
       select $2, id, child_id, occurrence_date, 'done' from task_occurrences where id = $1
       on conflict (occurrence_id, status) do nothing`, [task.id, `execution-${task.id}-done`]
    );
    await insertCompletionReward(task.id, { rewardId: `academy-reward-${task.id}` }, client);
    await insertTaskEvent({
      childId: task.child_id,
      occurrenceId: task.id,
      eventType: "completion",
      title: "Koala Academy practice completed",
      content: "Koala Academy reported a completed practice session.",
      metadata: { ...event, eventId }
    }, client);
    return "completed";
  });
  return { eventId, externalTaskId: event.externalTaskId, outcome };
}
