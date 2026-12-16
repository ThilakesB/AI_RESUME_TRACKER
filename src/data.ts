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
export type Data = { jobs: Job[]; resumes: Resume[]; demo: boolean };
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
    mode: "Remote",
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
const skills =
  "Figma, Prototyping, Design systems, User research, Wireframing, Accessibility, Usability testing, Interaction design, Typography, UI design, UX design, Mobile design, Product strategy".split(
    ", ",
  );
const gaps = [
  "Framer",
  "SQL",
  "Analytics",
  "HTML",
  "CSS",
  "Motion design",
  "Illustration",
  "Branding",
];
export function example(): Data {
  const rows: [
    string,
    string,
    string,
    string,
    string,
    number,
    number,
    number,
    number,
  ][] = [
    [
      "Figma",
      "Senior Product Designer",
      "San Francisco, CA",
      "Hybrid",
      "$165k – $210k",
      0,
      0,
      11,
      1,
    ],
    [
      "Linear",
      "Product Designer",
      "United States",
      "Remote",
      "$150k – $190k",
      0,
      1,
      6,
      1,
    ],
    [
      "Airbnb",
      "Experience Designer",
      "New York, NY",
      "On-site",
      "$145k – $185k",
      0,
      2,
      7,
      3,
    ],
    ["Framer", "Visual Designer", "Amsterdam, NL", "Hybrid", "", 0, 5, 5, 2],
    [
      "Stripe",
      "Product Designer, Growth",
      "Seattle, WA",
      "Hybrid",
      "$160k – $205k",
      1,
      1,
      9,
      2,
    ],
    [
      "Notion",
      "Senior UX Designer",
      "San Francisco, CA",
      "On-site",
      "$170k – $220k",
      1,
      3,
      7,
      1,
    ],
    [
      "Dropbox",
      "Product Designer",
      "United States",
      "Remote",
      "$142k – $183k",
      1,
      4,
      7,
      2,
    ],
    ["Vercel", "Design Engineer", "United States", "Remote", "", 1, 6, 5, 3],
    [
      "Spotify",
      "Product Designer II",
      "New York, NY",
      "Hybrid",
      "$155k – $195k",
      2,
      2,
      10,
      1,
    ],
    [
      "Loom",
      "Senior Product Designer",
      "United States",
      "Remote",
      "$165k – $200k",
      2,
      5,
      5,
      1,
    ],
    [
      "Pinterest",
      "UX Designer",
      "San Francisco, CA",
      "Hybrid",
      "$135k – $175k",
      2,
      7,
      8,
      3,
    ],
    [
      "Shopify",
      "Staff Product Designer",
      "United States",
      "Remote",
      "$180k – $230k",
      3,
      1,
      13,
      1,
    ],
  ];
  return {
    demo: true,
    resumes: [
      {
        id: "sample",
        name: "Product Design · Sample",
        text: "Product designer\nSkills: " + skills.join(", "),
      },
    ],
    jobs: rows.map(
      ([company, title, location, mode, salary, stage, days, m, n], i) => {
        const date = new Date();
        date.setDate(date.getDate() - days);
        const terms = [
          ...skills.slice(0, m),
          ...gaps.slice(i % 5, (i % 5) + n),
        ].join(", ");
        return {
          ...blank(),
          id: "sample-" + i,
          company,
          title,
          location,
          mode,
          salary,
          stage,
          date: date.toLocaleDateString("sv-SE"),
          terms,
          description: "Skills: " + terms,
          resume: "sample",
        };
      },
    ),
  };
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
