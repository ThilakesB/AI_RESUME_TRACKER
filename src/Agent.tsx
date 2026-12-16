import { useEffect, useState } from "react";
import { Bookmark, ExternalLink, Search, X } from "lucide-react";
import type { Listing } from "./Openings";
import type { Job, Resume, Watch } from "./data";
import type { Hit } from "./rank";

export type AgentProps = {
  jobs: Job[];
  resumes: Resume[];
  watch?: Watch;
  onUpload: () => void;
  onWatch: (watch?: Watch) => void;
  onSave: (job: Listing, selected?: string) => void;
};

export function Agent({
  rows,
  jobs,
  resumes,
  watch,
  onWatch,
  onUpload,
  onSave,
}: AgentProps & { rows: Listing[] }) {
  const [hits, setHits] = useState<Hit[] | null>(),
    [attempt, retry] = useState(0);
  const resume = resumes.find((r) => r.id === watch?.resume);
  const [selected, select] = useState(resume?.id || resumes[0]?.id || "");
  const [degree, setDegree] = useState(watch?.degree || "");
  const [goal, setGoal] = useState(watch?.goal || ""),
    [location, setLocation] = useState(watch?.location || "");
  const id = selected || resumes[0]?.id;
  const changed =
    watch &&
    (watch.degree !== degree ||
      watch.resume !== id ||
      goal !== watch.goal ||
      location !== watch.location);
  useEffect(() => {
    setHits(undefined);
    if (!watch || !resume) return;
    const worker = new Worker(new URL("./agent.worker.ts", import.meta.url), {
      type: "module",
    });
    worker.onmessage = ({ data }) => {
      setHits(data);
      worker.terminate();
    };
    worker.onerror = () => {
      setHits(null);
      worker.terminate();
    };
    worker.postMessage({
      text: resume.text,
      watch,
      rows: rows.filter((row) => !jobs.some((j) => j.url === row.url)),
    });
    return () => worker.terminate();
  }, [watch, resume, rows, jobs, attempt]);
  if (!resumes.length)
    return (
      <section className="agentBox">
        <h2>Find roles that fit your experience</h2>
        <p>
          Add a resume to search {rows.length.toLocaleString()} openings. The
          model runs in this browser, so your resume stays here.
        </p>
        <button className="primary" onClick={onUpload}>
          Add resume
        </button>
      </section>
    );
  return (
    <>
      <section className="agentBox">
        <h2>Job search agent</h2>
        <p>
          Ranks new-grad titles and categories against your resume on this
          device. Open the posting to check the full requirements.
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onWatch({
              resume: id,
              goal,
              degree,
              location,
              similar: "",
              hidden: changed ? [] : watch?.hidden || [],
            });
          }}
        >
          <label>
            Resume
            <select value={id} onChange={(e) => select(e.target.value)}>
              {resumes.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Target role
            <input
              value={goal}
              placeholder="Infer from resume"
              onChange={(e) => setGoal(e.target.value)}
            />
          </label>
          <label>
            Location
            <input
              value={location}
              placeholder="Anywhere"
              onChange={(e) => setLocation(e.target.value)}
            />
          </label>
          <label>
            Listed degree
            <select value={degree} onChange={(e) => setDegree(e.target.value)}>
              <option value="">Any degree</option>
              {[...new Set(rows.flatMap((row) => row.degrees))]
                .sort()
                .map((d) => (
                  <option key={d}>{d}</option>
                ))}
            </select>
          </label>
          <button className="primary">
            <Search />
            {watch ? "Update search" : "Find matches"}
          </button>
        </form>
        {watch && (
          <div className="feedback">
            <span>Checks on open and hourly while this tab stays active.</span>
            {watch.similar && (
              <button onClick={() => onWatch({ ...watch, similar: "" })}>
                Similar to {watch.similar} <X />
              </button>
            )}
            {!!watch.hidden.length && (
              <button onClick={() => onWatch({ ...watch, hidden: [] })}>
                Restore hidden ({watch.hidden.length})
              </button>
            )}
            <button onClick={() => onWatch(undefined)}>Stop search</button>
          </div>
        )}
      </section>
      {watch &&
        resume &&
        !changed &&
        (hits === null ? (
          <div role="alert">
            Couldn’t load the matching model.{" "}
            <button onClick={() => retry(attempt + 1)}>Retry</button>
          </div>
        ) : !hits ? (
          <p role="status">
            Comparing your resume with {rows.length.toLocaleString()} listings…
          </p>
        ) : !hits.length ? (
          <p>
            No new matches. Try another location or leave the target role blank.
          </p>
        ) : (
          <>
            <p role="status">
              Top {hits.length} matches for {resume.name} · Already tracked jobs
              excluded
            </p>
            <div className="results">
              {hits.map(({ item, excerpt, common }) => (
                <article key={item.url}>
                  <div className="company">
                    {item.company}
                    <button
                      className="plain end"
                      aria-label={"Hide " + item.title}
                      onClick={() =>
                        onWatch({
                          ...watch,
                          hidden: [...watch.hidden, item.url],
                        })
                      }
                    >
                      <X />
                    </button>
                  </div>
                  <h2>{item.title}</h2>
                  <p>{item.location || "See posting for location"}</p>
                  {item.degrees.length > 0 && (
                    <p>Listed degrees · {item.degrees.join(", ")}</p>
                  )}
                  <div className="evidence">
                    <b>Related resume text</b>
                    <p>“{excerpt}”</p>
                    {!!common.length && (
                      <span>Shared terms · {common.join(", ")}</span>
                    )}
                  </div>
                  <button
                    className="plain similar"
                    onClick={() => onWatch({ ...watch, similar: item.title })}
                  >
                    More like this
                  </button>
                  <div className="foot">
                    <a href={item.url} target="_blank" rel="noreferrer">
                      View posting <ExternalLink />
                    </a>
                    <button onClick={() => onSave(item, resume.id)}>
                      <Bookmark /> Save job
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </>
        ))}
    </>
  );
}
