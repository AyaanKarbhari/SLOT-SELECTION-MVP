/**
 * Subject filter rules. "all" means no filter.
 * - Ticking "All subjects" clears every other tick.
 * - Ticking a subject while "All subjects" is on keeps only that subject.
 * - Ticking every subject one by one, or unticking the last one, falls back to "All subjects".
 */
export type SubjectSelection = "all" | string[];

export function toggleSubject(
  current: SubjectSelection,
  key: "all" | string,
  checked: boolean,
  allIds: string[],
): SubjectSelection {
  if (key === "all") return "all";
  const set = new Set(current === "all" ? [] : current);
  if (checked) set.add(key);
  else set.delete(key);
  if (set.size === 0 || allIds.every((id) => set.has(id))) return "all";
  return allIds.filter((id) => set.has(id));
}

/** Reads ?subjects=a,b from the URL, ignoring ids that no longer exist. */
export function parseSubjects(param: string | undefined, allIds: string[]): SubjectSelection {
  if (!param) return "all";
  const picked = param.split(",").filter((id) => allIds.includes(id));
  if (picked.length === 0 || picked.length === allIds.length) return "all";
  return picked;
}

export function subjectLabel(selection: SubjectSelection, subjects: { id: string; name: string }[]) {
  if (selection === "all") return "All subjects";
  const names = subjects.filter((s) => selection.includes(s.id)).map((s) => s.name);
  if (names.length === 1) return names[0];
  const joined = names.join(", ");
  return names.length === 2 && joined.length <= 20 ? joined : `${names.length} subjects`;
}
