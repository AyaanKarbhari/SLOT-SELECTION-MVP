// The demo institute is in India. When institutes in other time zones join,
// read institutes.timezone instead of this constant.
export const TIME_ZONE = "Asia/Kolkata";

const day = new Intl.DateTimeFormat("en-IN", { timeZone: TIME_ZONE, weekday: "short", day: "numeric", month: "short" });
const time = new Intl.DateTimeFormat("en-IN", { timeZone: TIME_ZONE, hour: "numeric", minute: "2-digit" });
const dayKey = new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" });

export const formatDay = (iso: string) => day.format(new Date(iso));
export const formatTime = (iso: string) => time.format(new Date(iso));
export const formatSlot = (start: string, end: string) => `${formatDay(start)}, ${formatTime(start)}–${formatTime(end)}`;
/** YYYY-MM-DD in the institute's time zone. */
export const localDate = (d: Date | string) => dayKey.format(new Date(d));

export function topicPath(s: { subject_name: string | null; chapter_name: string | null; topic_name: string }) {
  return [s.subject_name, s.chapter_name].filter(Boolean).join(" · ");
}
