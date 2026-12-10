import { describe, expect, it } from "vitest";
import { parseSubjects, subjectLabel, toggleSubject } from "../src/lib/subject-filter";

const all = ["phy", "chem", "math"];
const subjects = [
  { id: "phy", name: "Physics" },
  { id: "chem", name: "Chemistry" },
  { id: "math", name: "Mathematics" },
];

describe("subject filter", () => {
  it("ticking a subject while All is on keeps only that subject", () => {
    expect(toggleSubject("all", "phy", true, all)).toEqual(["phy"]);
  });
  it("ticking every subject one by one switches back to All", () => {
    let s = toggleSubject("all", "phy", true, all);
    s = toggleSubject(s, "chem", true, all);
    expect(s).toEqual(["phy", "chem"]);
    expect(toggleSubject(s, "math", true, all)).toBe("all");
  });
  it("unticking the last subject falls back to All", () => {
    expect(toggleSubject(["chem"], "chem", false, all)).toBe("all");
  });
  it("ticking All clears the others", () => {
    expect(toggleSubject(["phy", "chem"], "all", true, all)).toBe("all");
  });
  it("keeps the syllabus order", () => {
    expect(toggleSubject(["math"], "phy", true, all)).toEqual(["phy", "math"]);
  });
  it("reads the URL safely", () => {
    expect(parseSubjects(undefined, all)).toBe("all");
    expect(parseSubjects("phy,gone", all)).toEqual(["phy"]);
    expect(parseSubjects("phy,chem,math", all)).toBe("all");
  });
  it("labels the button", () => {
    expect(subjectLabel("all", subjects)).toBe("All subjects");
    expect(subjectLabel(["phy"], subjects)).toBe("Physics");
    expect(subjectLabel(["phy", "chem"], subjects)).toBe("Physics, Chemistry");
    expect(subjectLabel(["chem", "math"], subjects)).toBe("2 subjects");
  });
});
