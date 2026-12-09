export type Role = "owner" | "branch_admin" | "faculty" | "student" | "super_admin";

export type SessionStatus = "pending" | "open" | "full" | "completed" | "cancelled" | "rejected" | "expired";

export type Member = {
  id: string;
  institute_id: string;
  full_name: string;
  role: Role;
  home_branch_id: string | null;
};

export type SessionCard = {
  id: string;
  branch_id: string;
  branch_name: string;
  faculty_id: string;
  faculty_name: string;
  topic_id: string;
  topic_name: string;
  chapter_name: string | null;
  subject_id: string | null;
  subject_name: string | null;
  course_name: string | null;
  starts_at: string;
  ends_at: string;
  room: string | null;
  cap: number;
  status: SessionStatus;
  owner_id: string;
  reject_reason: string | null;
  participant_count: number;
  i_joined: boolean;
};

export type ParticipantCard = {
  session_id: string;
  student_id: string;
  first_name: string;
  question: string;
  joined_at: string;
  attendance: "present" | "absent" | null;
};

export type FacultyTopic = {
  faculty_id: string;
  topic_id: string;
  topic_name: string;
  chapter_name: string | null;
  subject_name: string | null;
  course_name: string | null;
};

export type Slot = {
  branch_id: string;
  starts_at: string;
  ends_at: string;
  session_id: string | null;
};

export type ActionResult = { error?: string; ok?: boolean } | undefined;
