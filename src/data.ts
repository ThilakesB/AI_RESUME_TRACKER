export const stages = ["Saved", "Applied", "Interview", "Offer"];
export type Job = {
  id: string;
  company: string;
  title: string;
  location: string;
  mode: string;
  salary: string;
  stage: number;
  date: string;
  description: string;
  terms: string;
  resume: string;
  notes: string;
  url: string;
};
export type Resume = { id: string; name: string; text: string };
export type Watch = {
  resume: string;
  goal: string;
  degree: string;
  location: string;
  similar: string;
  hidden: string[];
};
export type Data = { jobs: Job[]; resumes: Resume[]; watch?: Watch };
export const today = () => new Date().toLocaleDateString("sv-SE");
// getRandomValues also works on plain HTTP development hosts.
export function newId() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
}
export function blank(): Job {
  return {
    id: newId(),
    company: "",
    title: "",
    location: "",
    mode: "Unspecified",
    salary: "",
    stage: 0,
    date: today(),
    description: "",
    terms: "",
    resume: "",
    notes: "",
    url: "",
  };
}
export function loadData(key: string): Data {
  const saved = localStorage.getItem(key);
  if (saved) return JSON.parse(saved);
  // Keep the original workspace intact while migrating personal entries.
  const old: Data = JSON.parse(localStorage.getItem("folio.v1") || "null") ?? {
    jobs: [],
    resumes: [],
  };
  const resumes = old.resumes.filter(
    (r) =>
      r.id !== "sample" ||
      r.name !== "Product Design · Sample" ||
      !r.text.startsWith(
        "Product designer\nSkills: Figma, Prototyping, Design systems",
      ),
  );
  const jobs = old.jobs
    .filter(
      (j) =>
        !/^sample-\d+$/.test(j.id) ||
        j.notes ||
        j.url ||
        !j.description.startsWith("Skills: "),
    )
    .map((j) =>
      resumes.some((r) => r.id === j.resume) ? j : { ...j, resume: "" },
    );
  return { jobs, resumes };
}
const normalize = (s: string) =>
  s
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[‐‑–—-]/g, " ")
    .replace(/(?<!\.)\b(js|ts)\b/g, (x) =>
      x === "js" ? "javascript" : "typescript",
    )
    .replace(/\s+/g, " ")
    .trim();
export function match(terms: string, text: string) {
  const source = normalize(text);
  const found: string[] = [],
    missing: string[] = [];
  const seen = new Set<string>();
  for (const raw of terms.split(/[,;\n]/)) {
    const key = normalize(raw);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const yes = new RegExp(
      "(?<![\\p{L}\\p{N}_])" + escaped + "(?![\\p{L}\\p{N}_+#])",
      "u",
    ).test(source);
    (yes ? found : missing).push(raw.trim());
  }
  return {
    found,
    missing,
    score:
      seen.size && source ? Math.round((100 * found.length) / seen.size) : null,
  };
}
