import { notFound } from "next/navigation";
import { BranchFilter, SubjectFilter } from "@/components/filters";
import { PageHeader } from "@/components/page-header";
import { SessionCardView } from "@/components/session-card";
import { StatusLine } from "@/components/session-status";
import { Shell } from "@/components/shell/shell";
import { buttonClass, fieldClass } from "@/components/styles";
import { parseSubjects } from "@/lib/subject-filter";
import type { Member, Role, SessionCard } from "@/lib/types";

// Sample-data page for checking the design at phone and laptop sizes without a
// database. Only exists when DESIGN_PREVIEW=1 is set; on the live site it 404s.

const subjects = [
  { id: "phy", name: "Physics" },
  { id: "chem", name: "Chemistry" },
  { id: "math", name: "Mathematics" },
  { id: "bio", name: "Biology" },
];
const branches = [
  { id: "alk", name: "Alkapuri" },
  { id: "man", name: "Manjalpur" },
];

function at(days: number, hour: number, minute = 0) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + days);
  d.setUTCHours(hour - 5, minute - 30, 0, 0); // IST to UTC
  return d.toISOString();
}

function card(p: Partial<SessionCard> & Pick<SessionCard, "id" | "status">): SessionCard {
  return {
    branch_id: "alk",
    branch_name: "Alkapuri",
    faculty_id: "f1",
    faculty_name: "Rohan Shah",
    topic_id: "t1",
    topic_name: "Rotational Motion",
    chapter_name: "Mechanics",
    subject_id: "phy",
    subject_name: "Physics",
    course_name: "JEE",
    starts_at: at(1, 16),
    ends_at: at(1, 16, 30),
    room: "Cabin 2",
    cap: 8,
    owner_id: "s1",
    reject_reason: null,
    participant_count: 5,
    i_joined: false,
    ...p,
  };
}

const sample: SessionCard[] = [
  card({ id: "a", status: "open", i_joined: true }),
  card({
    id: "b",
    status: "pending",
    faculty_name: "Neha Patel",
    topic_name: "Thermodynamics",
    chapter_name: "Physical Chemistry",
    subject_id: "chem",
    subject_name: "Chemistry",
    starts_at: at(2, 16),
    ends_at: at(2, 16, 30),
    room: "Cabin 1",
    cap: 10,
    participant_count: 2,
  }),
  card({
    id: "c",
    status: "full",
    faculty_name: "Arjun Mehta",
    topic_name: "Definite Integration",
    chapter_name: "Calculus",
    subject_id: "math",
    subject_name: "Mathematics",
    branch_id: "man",
    branch_name: "Manjalpur",
    room: "Room 4",
    cap: 6,
    participant_count: 6,
  }),
  card({
    id: "d",
    status: "open",
    faculty_name: "Kavya Rao",
    topic_name: "Mendelian Inheritance and Exceptions to Mendel's Laws",
    chapter_name: "Genetics",
    subject_id: "bio",
    subject_name: "Biology",
    cap: 20,
    participant_count: 7,
  }),
  card({
    id: "e",
    status: "cancelled",
    reject_reason: "Covering this in Friday's class",
    topic_name: "Coulomb's Law",
    chapter_name: "Electrostatics",
  }),
];

export default async function DesignPreview({ searchParams }: PageProps<"/design-preview">) {
  const params = await searchParams;
  if (process.env.DESIGN_PREVIEW !== "1") notFound();
  const role = (typeof params.role === "string" ? params.role : "student") as Role;
  const selected = parseSubjects(typeof params.subjects === "string" ? params.subjects : undefined, subjects.map((s) => s.id));
  const me: Member = { id: "m1", institute_id: "i1", full_name: "Aarav Joshi", role, home_branch_id: "alk" };
  const shown = sample.filter((s) => selected === "all" || selected.includes(s.subject_id ?? ""));

  return (
    <Shell me={me} instituteName="Demo Coaching Institute" collapsed={params.sidebar === "collapsed"}>
      <PageHeader
        title="Open sessions"
        subtitle="Join a session on your topic before starting a new one."
        action={<span className={buttonClass("primary", "max-md:!hidden")}>Start a session</span>}
      />
      <div className="mb-5 flex gap-2">
        <SubjectFilter subjects={subjects} selected={selected} />
        <BranchFilter branches={branches} selected="alk" />
      </div>
      <div className="grid gap-3 md:gap-4 xl:grid-cols-2">
        {shown.map((s) => (
          <SessionCardView key={s.id} s={s} />
        ))}
      </div>

      <h2 className="mt-10 mb-3 font-serif text-heading font-semibold md:text-heading-lg">Status lines</h2>
      <div className="sq space-y-4 bg-surface p-4 [--sq-r:16px]">
        {(["open", "full", "pending", "rejected", "expired", "completed"] as const).map((status) => (
          <StatusLine key={status} s={card({ id: status, status, reject_reason: status === "rejected" ? "Clash with a lecture" : null })} />
        ))}
      </div>

      <h2 className="mt-10 mb-3 font-serif text-heading font-semibold md:text-heading-lg">Controls</h2>
      <div className="sq space-y-3 bg-surface p-4 [--sq-r:16px]">
        <input className={fieldClass} placeholder="Which part are you stuck on?" />
        <div className="flex flex-wrap gap-2">
          <span className={buttonClass("primary")}>Join session</span>
          <span className={buttonClass("secondary")}>Copy</span>
          <span className={buttonClass("danger")}>Leave session</span>
          <span className={buttonClass("quiet")}>Back</span>
        </div>
      </div>
    </Shell>
  );
}
