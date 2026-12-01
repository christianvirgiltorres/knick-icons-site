const dateFmt = new Intl.DateTimeFormat("en-US", { year: "numeric", month: "short", day: "numeric", timeZone: "Asia/Manila" });

/** Dates are shown in the library author's zone (Asia/Manila), labelled in the UI. */
export const formatDate = (iso: string) => dateFmt.format(new Date(iso));

export const formatKB = (bytes: number) => `${(bytes / 1024).toFixed(bytes < 10240 ? 1 : 0)} KB`;

/** "^18.0.0 || ^19.0.0" -> "18 and 19". Falls back to the raw range. */
export function formatPeerRange(range: string | null): string {
  if (!range) return "any";
  const majors = range.split("||").map((r) => r.trim().match(/^\^?(\d+)(?:\.0)*(?:\.0)?$/)?.[1]);
  if (majors.some((m) => !m)) return range;
  return majors.length > 1 ? `${majors.slice(0, -1).join(", ")} and ${majors[majors.length - 1]}` : majors[0]!;
}
