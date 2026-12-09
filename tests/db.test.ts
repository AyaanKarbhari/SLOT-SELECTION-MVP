import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { beforeEach, describe, expect, it } from "vitest";

const root = join(__dirname, "..");
const stub = readFileSync(join(root, "tests/auth-stub.sql"), "utf8");
const migration = readFileSync(join(root, "supabase/migrations/20261206000000_init.sql"), "utf8");
const seed = readFileSync(join(root, "supabase/seed.sql"), "utf8");

const ids = {
  shah: "00000000-0000-4000-c000-000000000101",
  patel: "00000000-0000-4000-c000-000000000102",
  rotational: "00000000-0000-4000-e000-000000000102",
  ionic: "00000000-0000-4000-e000-000000000201",
  alkapuri: "00000000-0000-4000-b000-000000000001",
  institute: "00000000-0000-4000-a000-000000000001",
  owner: "00000000-0000-4000-c000-000000000000",
};
const student = (n: number) => `00000000-0000-4000-c000-00000000000${n}`;

let db: PGlite;

// Each member gets an auth user whose id mirrors the member number.
const userIdFor = (memberId: string) => memberId.replace("-c000-", "-f000-");

async function as(memberId: string) {
  await db.query(`reset role`);
  await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [userIdFor(memberId)]);
  await db.query(`set role authenticated`);
}

async function rows<T>(sql: string, params: unknown[] = []) {
  return (await db.query<T>(sql, params)).rows;
}

// Next week's Monday in the institute's time zone, at a given local time.
async function nextMondayAt(time: string, plusDays = 0) {
  await db.query(`reset role`);
  const [r] = await rows<{ t: string }>(
    `select ((date_trunc('week', now() at time zone 'Asia/Kolkata')::date + 7 + $2::int) + $1::time)
       at time zone 'Asia/Kolkata' as t`,
    [time, plusDays],
  );
  return r.t;
}

async function setSettings(settings: Record<string, unknown>) {
  await db.query(`reset role`);
  await db.query(`update institutes set settings = settings || $1::jsonb where id = $2`, [
    JSON.stringify(settings),
    ids.institute,
  ]);
}

async function expectError(promise: Promise<unknown>, message: RegExp) {
  await expect(promise).rejects.toThrow(message);
}

beforeEach(async () => {
  db = new PGlite();
  await db.exec(stub);
  await db.exec(migration);
  await db.exec(seed);
  // Sign everyone up: the trigger links each login to its member by phone.
  await db.exec(`
    insert into auth.users (id, phone)
    select replace(id::text, '-c000-', '-f000-')::uuid, phone from public.members;
  `);
  // Tests book next week, so widen the booking window to always reach it.
  await setSettings({ booking_window_days: 14 });
});

describe("signup linking", () => {
  it("links every seeded member to their login by phone", async () => {
    const [r] = await rows<{ n: number }>(`select count(*)::int as n from members where user_id is null`);
    expect(r.n).toBe(0);
  });
});

describe("faculty_slots", () => {
  it("builds 30-minute slots from doubt hours, minus lectures and the travel buffer", async () => {
    await as(student(1));
    // Next Wednesday: Rohan Shah is at Alkapuri 14:00-18:00 but lectures at
    // Manjalpur 15:00-16:00, so 14:30-16:30 is blocked by the 30-minute buffer.
    const wed = await nextMondayAt("00:00", 2);
    const slots = await rows<{ local: string }>(
      `select to_char(starts_at at time zone 'Asia/Kolkata', 'HH24:MI') as local
       from faculty_slots($1, ($2::timestamptz at time zone 'Asia/Kolkata')::date, ($2::timestamptz at time zone 'Asia/Kolkata')::date)`,
      [ids.shah, wed],
    );
    expect(slots.map((s) => s.local)).toEqual(["14:00", "16:30", "17:00", "17:30"]);
  });

  it("gives no slots for a week without a published timetable", async () => {
    await db.query(`update timetable_weeks set status = 'draft'`);
    await as(student(1));
    const mon = await nextMondayAt("00:00");
    await as(student(1));
    const slots = await rows(
      `select * from faculty_slots($1, ($2::timestamptz at time zone 'Asia/Kolkata')::date, ($2::timestamptz at time zone 'Asia/Kolkata')::date)`,
      [ids.patel, mon],
    );
    expect(slots).toHaveLength(0);
  });
});

describe("sessions", () => {
  it("opens a session, blocks the slot, and lets others join up to the cap", async () => {
    await setSettings({ default_cap: 3, max_cap: 3, faculty_can_set_cap: false });
    const t = await nextMondayAt("14:00");

    await as(student(1));
    const [{ create_session: id }] = await rows<{ create_session: string }>(
      `select create_session($1, $2, $3, 'Torque on a rolling disc')`,
      [ids.shah, ids.rotational, t],
    );
    const [card] = await rows<{ status: string; participant_count: number; room: string }>(
      `select status, participant_count, room from session_cards where id = $1`,
      [id],
    );
    expect(card).toMatchObject({ status: "open", participant_count: 1, room: "Cabin 2" });

    // The slot is now held, so another student can't open a second session in it.
    await as(student(2));
    await expectError(
      db.query(`select create_session($1, $2, $3, 'Friction')`, [ids.shah, ids.rotational, t]),
      /just taken/,
    );

    await db.query(`select join_session($1, 'Moment of inertia of a ring')`, [id]);
    await as(student(3));
    await db.query(`select join_session($1, 'Rolling without slipping')`, [id]);

    const [full] = await rows<{ status: string }>(`select status from session_cards where id = $1`, [id]);
    expect(full.status).toBe("full");

    await as(student(4));
    await expectError(db.query(`select join_session($1, 'Me too')`, [id]), /full/);
  });

  it("only allows topics the faculty member has ticked", async () => {
    const t = await nextMondayAt("14:00");
    await as(student(1));
    await expectError(
      db.query(`select create_session($1, $2, $3, 'pH question')`, [ids.shah, ids.ionic, t]),
      /does not take doubts/,
    );
  });

  it("hands the session to the next student when the owner leaves, and cancels when empty", async () => {
    const t = await nextMondayAt("15:00");
    await as(student(1));
    const [{ create_session: id }] = await rows<{ create_session: string }>(
      `select create_session($1, $2, $3, 'Buffer solutions')`,
      [ids.patel, ids.ionic, t],
    );
    await as(student(2));
    await db.query(`select join_session($1, 'Common ion effect')`, [id]);

    await as(student(1));
    await db.query(`select leave_session($1)`, [id]);
    const [after] = await rows<{ owner_id: string; status: string }>(
      `select owner_id, status from session_cards where id = $1`,
      [id],
    );
    expect(after).toEqual({ owner_id: student(2), status: "open" });

    await as(student(2));
    await db.query(`select leave_session($1)`, [id]);
    const [gone] = await rows<{ status: string }>(`select status from sessions where id = $1`, [id]);
    expect(gone.status).toBe("cancelled");
  });

  it("waits for faculty approval when the institute turns it on", async () => {
    await setSettings({ approval_required: true });
    const t = await nextMondayAt("16:00");

    await as(student(1));
    const [{ create_session: id }] = await rows<{ create_session: string }>(
      `select create_session($1, $2, $3, 'Entropy sign convention')`,
      [ids.patel, "00000000-0000-4000-e000-000000000202", t],
    );
    let [card] = await rows<{ status: string }>(`select status from session_cards where id = $1`, [id]);
    expect(card.status).toBe("pending");

    // Others can join while it's pending.
    await as(student(2));
    await db.query(`select join_session($1, 'Isothermal vs adiabatic')`, [id]);

    // A student can't approve; the faculty member can.
    await expectError(db.query(`select decide_session($1, true)`, [id]), /Only faculty/);
    await as(ids.patel);
    await db.query(`select decide_session($1, true)`, [id]);
    [card] = await rows<{ status: string }>(`select status from session_cards where id = $1`, [id]);
    expect(card.status).toBe("open");

    // Each student sees only their own notifications.
    await as(student(2));
    const notes = await rows<{ type: string }>(`select type from notifications where session_id = $1`, [id]);
    expect(notes.map((n) => n.type)).toEqual(["session_approved"]);
  });

  it("requires a reason to reject, and frees the slot afterwards", async () => {
    await setSettings({ approval_required: true });
    const t = await nextMondayAt("16:30");
    await as(student(1));
    const [{ create_session: id }] = await rows<{ create_session: string }>(
      `select create_session($1, $2, $3, 'Ka vs Kb')`,
      [ids.patel, ids.ionic, t],
    );
    await as(ids.patel);
    await expectError(db.query(`select decide_session($1, false, '')`, [id]), /reason/);
    await db.query(`select decide_session($1, false, 'Covered in Thursday class')`, [id]);

    await as(student(2));
    const [{ create_session: again }] = await rows<{ create_session: string }>(
      `select create_session($1, $2, $3, 'Salt hydrolysis')`,
      [ids.patel, ids.ionic, t],
    );
    expect(again).toBeTruthy();
  });

  it("limits how many upcoming sessions a student can open", async () => {
    await as(student(1));
    for (const time of ["14:00", "14:30"]) {
      const t = await nextMondayAt(time);
      await as(student(1));
      await db.query(`select create_session($1, $2, $3, 'q')`, [ids.patel, ids.ionic, t]);
    }
    const t = await nextMondayAt("15:00");
    await as(student(1));
    await expectError(
      db.query(`select create_session($1, $2, $3, 'q')`, [ids.patel, ids.ionic, t]),
      /already have 2 upcoming/,
    );
  });

  it("stops a student from being in two sessions at the same time", async () => {
    const t = await nextMondayAt("14:00");
    await as(student(1));
    await db.query(`select create_session($1, $2, $3, 'Torque')`, [ids.shah, ids.rotational, t]);
    await as(student(1));
    await expectError(
      db.query(`select create_session($1, $2, $3, 'pH')`, [ids.patel, ids.ionic, t]),
      /already in a session/,
    );
  });
});

describe("row-level security", () => {
  it("hides other people's phone numbers from students but shows names", async () => {
    await as(student(1));
    const members = await rows(`select * from members`);
    expect(members).toHaveLength(1);
    const directory = await rows(`select * from directory`);
    expect(directory.length).toBeGreaterThan(5);
  });

  it("keeps a second institute's data invisible", async () => {
    await db.query(`reset role`);
    await db.exec(`
      insert into institutes (id, name) values ('00000000-0000-4000-a000-000000000002', 'Other Institute');
      insert into branches (id, institute_id, name) values ('00000000-0000-4000-b000-000000000099', '00000000-0000-4000-a000-000000000002', 'Main');
    `);
    await as(student(1));
    const branches = await rows<{ name: string }>(`select name from branches order by name`);
    expect(branches.map((b) => b.name)).toEqual(["Alkapuri", "Manjalpur"]);
  });

  it("does not let students write sessions directly", async () => {
    await as(student(1));
    await expectError(db.query(`update sessions set cap = 99`).then(async () => {
      await db.query(`reset role`);
      const [r] = await rows<{ n: number }>(`select count(*)::int as n from sessions where cap = 99`);
      if (r.n > 0) throw new Error("wrote");
      throw new Error("no rows changed");
    }), /no rows changed/);
  });
});
