import { useEffect, useState } from "react";
import { Bookmark, Check, ExternalLink, Search } from "lucide-react";
import { Agent, type AgentProps } from "./Agent";
import type { Job } from "./data";

const source = "https://github.com/SimplifyJobs/New-Grad-Positions";
const feed =
  "https://raw.githubusercontent.com/SimplifyJobs/New-Grad-Positions/dev/.github/scripts/listings.json";
export type Listing = Pick<Job, "company" | "title" | "url" | "location"> & {
  posted: number;
  category: string;
  degrees: string[];
};
async function load(signal: AbortSignal) {
  const snapshot = await fetch("./openings.json", {
    signal,
    cache: "no-cache",
  });
  const isSnapshot =
    snapshot.ok &&
    snapshot.headers.get("content-type")?.includes("application/json");
  const response = isSnapshot
    ? snapshot
    : await fetch(feed, { signal, referrerPolicy: "no-referrer" });
  if (!response.ok) throw Error("Feed unavailable");
  const data = await response.json();
  const rows: unknown[] = isSnapshot ? data.listings : data;
  const unique = new Map<string, Listing>();
  for (const item of rows) {
    if (!item || typeof item !== "object") continue;
    const row = item as Record<string, unknown>;
    const {
      company_name: company,
      title,
      url,
      date_posted: posted,
      locations,
    } = row;
    if (
      (!isSnapshot && (row.active !== true || row.is_visible !== true)) ||
      typeof company !== "string" ||
      !company.trim() ||
      typeof title !== "string" ||
      !title.trim() ||
      typeof url !== "string" ||
      !URL.canParse(url) ||
      new URL(url).protocol !== "https:" ||
      typeof posted !== "number" ||
      posted <= 0 ||
      posted > Date.now() / 1000
    )
      continue;
    const location = Array.isArray(locations)
      ? locations.filter((x) => typeof x === "string").join(" · ")
      : "";
    const previous = unique.get(url);
    if (!previous || previous.posted < posted)
      unique.set(url, {
        company,
        title,
        url,
        posted,
        location,
        degrees: Array.isArray(row.degrees)
          ? row.degrees.filter((d) => typeof d === "string")
          : [],
        category: typeof row.category === "string" ? row.category : "",
      });
  }
  return {
    rows: [...unique.values()].sort((a, b) => b.posted - a.posted),
    updated: isSnapshot ? data.updated : new Date().toISOString(),
  };
}

export function Openings({ agent, ...props }: AgentProps & { agent: boolean }) {
  const [result, setRows] = useState<{ rows: Listing[]; updated: string }>(),
    [failed, setFailed] = useState(false),
    [attempt, retry] = useState(0);
  const [query, search] = useState(""),
    [count, limit] = useState(12);
  useEffect(() => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 25000);
    let active = true;
    setFailed(false);
    load(controller.signal)
      .then((data) => {
        if (active) setRows(data);
      })
      .catch(() => {
        if (active) setFailed(true);
      })
      .finally(() => clearTimeout(timeout));
    return () => {
      active = false;
      clearTimeout(timeout);
      controller.abort();
    };
  }, [attempt]);
  useEffect(() => {
    if (!agent || !props.watch) return;
    const timer = setInterval(() => retry((n) => n + 1), 60 * 60 * 1000);
    return () => clearInterval(timer);
  }, [agent, props.watch]);
  const { jobs, onSave } = props;
  const saved = new Set(jobs.map((j) => j.url));
  const terms = query.toLowerCase().trim().split(/\s+/);
  const filtered = result?.rows.filter((j) => {
    const haystack = [j.title, j.company, j.location].join(" ").toLowerCase();
    return terms.every((term) => haystack.includes(term));
  });
  return (
    <section className="openings">
      <div className="tools">
        {!agent && (
          <label className="search">
            <Search />
            <input
              aria-label="Search openings"
              value={query}
              placeholder="Search title, company or location"
              onChange={(e) => {
                search(e.target.value);
                limit(12);
              }}
            />
          </label>
        )}
        <p>
          New-grad roles from{" "}
          <a href={source} target="_blank" rel="noreferrer">
            Simplify
          </a>
          {result &&
            " · Updated " + new Date(result.updated).toLocaleDateString()}{" "}
          · Check availability on the employer’s site.
        </p>
      </div>
      {failed ? (
        <div role="alert">
          Couldn’t load openings.{" "}
          <button onClick={() => retry(attempt + 1)}>Retry</button>
        </div>
      ) : !filtered ? (
        <p role="status">Loading openings…</p>
      ) : agent && result ? (
        <Agent {...props} rows={result.rows} />
      ) : !filtered.length ? (
        <p>No openings found.</p>
      ) : (
        <>
          <div className="results">
            {filtered.slice(0, count).map((j) => {
              const tracked = saved.has(j.url);
              return (
                <article key={j.url}>
                  <div className="company">
                    {j.company}
                    <small className="end">
                      {new Date(j.posted * 1000).toLocaleDateString(undefined, {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </small>
                  </div>
                  <h2>{j.title}</h2>
                  <p>{j.location || "See posting for location"}</p>
                  <div className="foot">
                    <a href={j.url} target="_blank" rel="noreferrer">
                      View posting <ExternalLink />
                    </a>
                    <button disabled={tracked} onClick={() => onSave(j)}>
                      {tracked ? (
                        <>
                          <Check />
                          Tracked
                        </>
                      ) : (
                        <>
                          <Bookmark />
                          Save job
                        </>
                      )}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
          {count < filtered.length && (
            <button onClick={() => limit(count + 12)}>Show more jobs</button>
          )}
        </>
      )}
    </section>
  );
}
