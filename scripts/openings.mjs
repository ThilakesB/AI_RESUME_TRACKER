import { writeFile } from "node:fs/promises";

const feed =
  "https://raw.githubusercontent.com/SimplifyJobs/New-Grad-Positions/dev/.github/scripts/listings.json";
const response = await fetch(feed, { signal: AbortSignal.timeout(45000) });
if (!response.ok) throw new Error("Job feed returned " + response.status);
const rows = await response.json();
const listings = rows
  .filter((j) => j.active === true && j.is_visible === true)
  .map(
    ({
      title,
      company_name,
      category,
      degrees,
      locations,
      date_posted,
      url,
    }) => ({
      title,
      company_name,
      category,
      degrees,
      locations,
      date_posted,
      url,
    }),
  );
await writeFile(
  "public/openings.json",
  JSON.stringify({ updated: new Date().toISOString(), listings }),
);
console.log("Loaded", listings.length, "active openings");
