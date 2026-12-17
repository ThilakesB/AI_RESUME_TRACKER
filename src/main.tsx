import { useState } from "react";
import { createRoot } from "react-dom/client";
import * as Dialog from "@radix-ui/react-dialog";
import {
  BriefcaseBusiness,
  Files,
  Search,
  Plus,
  SlidersHorizontal,
  ArrowUpDown,
  Columns3,
  List,
  MapPin,
  Ellipsis,
  ChevronDown,
  CircleHelp,
  X,
  Trash2,
  Upload,
  Bookmark,
  Send,
  MessagesSquare,
  PartyPopper,
  Check,
  FileSearch,
  ChevronRight,
  ExternalLink,
} from "lucide-react";
import {
  type Data,
  type Job,
  type Resume,
  loadData,
  blank,
  newId,
  match,
  stages,
  today,
} from "./data";
import { read } from "./files";
import "@fontsource-variable/inter";
import "./style.css";
import { Openings } from "./Openings";
const key = "folio.v2";
const icons = [Bookmark, Send, MessagesSquare, PartyPopper];
const modes = ["Remote", "Hybrid", "On-site", "Unspecified"];
const logos = import.meta.glob<string>("./logos/*.svg", {
  eager: true,
  import: "default",
});
function age(date: string) {
  const d = (Date.parse(today()) - Date.parse(date)) / 86400000;
  return d === 0 ? "Today" : d === 1 ? "Yesterday" : d + " days ago";
}
function Logo({ company }: { company: string }) {
  const name = Object.keys(logos).find(
    (p) => p.toLowerCase() === "./logos/" + company.toLowerCase() + ".svg",
  );
  return name ? (
    <img alt="" className="logo" src={logos[name]} />
  ) : (
    <b aria-hidden="true" className="initial">
      {company[0]?.toUpperCase()}
    </b>
  );
}
function Review({ terms, text }: { terms: string; text: string }) {
  const { found, missing, score } = match(terms, text);
  return (
    <div className="review">
      <strong>{score === null ? "Resume match" : score + "% match"}</strong>
      <p>
        {!text
          ? "Select a resume to compare."
          : !terms.trim()
            ? "Add terms or extract them from the job description."
            : "Your resume mentions " +
              found.length +
              " of " +
              (found.length + missing.length) +
              " terms. Each counts equally. This measures wording, not hiring odds."}
      </p>
      {score !== null &&
        [found, missing].map(
          (group, i) =>
            group.length > 0 && (
              <div key={i}>
                <b>{i ? "Missing" : "Found"}</b>
                <p>{group.join(" · ")}</p>
              </div>
            ),
        )}
    </div>
  );
}
function App() {
  const [data, setData] = useState<Data>(() => loadData(key));
  const [view, browse] = useState(
    data.watch ? "agent" : data.jobs.length ? "board" : "find",
  );
  const [page, setPage] = useState(0),
    [modal, show] = useState(""),
    [list, setList] = useState(false),
    [query, search] = useState(""),
    [mode, filter] = useState(""),
    [sort, order] = useState("Newest"),
    [menu, toggle] = useState("");
  const [job, J] = useState<Job>(blank),
    [resume, R] = useState<Resume>({ id: "", name: "", text: "" }),
    [busy, wait] = useState(false),
    [error, fail] = useState("");
  const { jobs, resumes } = data;
  const text = (j: Job) => resumes.find((r) => r.id === j.resume)?.text || "";
  const score = (j: Job) => match(j.terms, text(j)).score;
  const visible = jobs
    .filter(
      (j) =>
        (!mode || mode === j.mode) &&
        [j.company, j.title, j.location]
          .join(" ")
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
    )
    .sort((a, b) =>
      sort === "Best match"
        ? (score(b) ?? -1) - (score(a) ?? -1)
        : sort === "Company"
          ? a.company.localeCompare(b.company)
          : b.date.localeCompare(a.date) * (sort === "Oldest" ? -1 : 1),
    );
  function save(change: Partial<Data>) {
    const next = { ...data, ...change };
    try {
      localStorage.setItem(key, JSON.stringify(next));
      setData(next);
      show("");
      fail("");
    } catch {
      fail("Storage is full. Shorten the resume or remove unused records.");
    }
  }
  function open(title: string) {
    fail("");
    show(title);
  }
  function edit(j?: Job, stage = 0) {
    J(j || { ...blank(), stage, resume: resumes[0]?.id || "" });
    open(j ? "Job details" : "Add job");
  }
  function upload(r?: Resume) {
    R(r || { id: newId(), name: "", text: "" });
    open(r ? "Edit resume" : "Add resume");
  }
  const patch = (p: Partial<Job>) => J((v) => ({ ...v, ...p }));
  const field = (name: keyof Job, label: string, required = false) => (
    <label>
      {label}
      <input
        required={required}
        pattern={required ? ".*\\S.*" : undefined}
        type={name === "date" ? "date" : name === "url" ? "url" : "text"}
        max={name === "date" ? today() : undefined}
        value={job[name]}
        onChange={(e) => patch({ [name]: e.target.value })}
      />
    </label>
  );
  function stageSelect(j: Job, live = false) {
    return (
      <select
        aria-label={"Stage for " + j.company}
        value={j.stage}
        onChange={(e) => {
          const stage = +e.target.value;
          live ? move(j.id, stage) : patch({ stage, date: today() });
        }}
      >
        {stages.map((s, i) => (
          <option key={s} value={i}>
            {s}
          </option>
        ))}
      </select>
    );
  }
  function move(id: string, stage: number) {
    save({
      jobs: jobs.map((j) =>
        j.id === id && j.stage !== stage ? { ...j, stage, date: today() } : j,
      ),
    });
  }
  function card(j: Job) {
    const value = score(j);
    return (
      <article
        key={j.id}
        draggable
        onDragStart={(e) => e.dataTransfer.setData("text/plain", j.id)}
      >
        <button className="card" onClick={() => edit(j)}>
          <span className="company">
            <Logo company={j.company} />
            {j.company}
            <Ellipsis className="end" />
          </span>
          <strong>{j.title}</strong>
          <span className="place">
            <MapPin />
            {j.location || "Location open"}
          </span>
          <span className="tags">
            {j.mode !== "Unspecified" && <span>{j.mode}</span>}
            {j.salary && <span>{j.salary}</span>}
          </span>
          <span className="foot">
            <span
              className={
                "match " + (value === null ? "none" : value < 80 ? "amber" : "")
              }
            >
              <i
                style={{
                  background:
                    "conic-gradient(currentColor " +
                    (value || 0) +
                    "%, #e6e9ee 0)",
                }}
              />
              {value === null ? "Match resume" : value + "% match"}
            </span>
            <small>{age(j.date)}</small>
          </span>
        </button>
        {list && stageSelect(j, true)}
      </article>
    );
  }
  const matching = (
    <>
      <label>
        Resume
        <select
          value={job.resume}
          onChange={(e) => patch({ resume: e.target.value })}
        >
          <option value="">No resume</option>
          {resumes.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        Job description
        <textarea
          value={job.description}
          placeholder="Paste the job description here"
          onChange={(e) => patch({ description: e.target.value, terms: "" })}
        />
      </label>
      <button
        type="button"
        disabled={busy || !job.description.trim()}
        onClick={async () => {
          wait(true);
          try {
            const { extract } = await import("./analyze");
            patch({ terms: extract(job.description) });
          } catch {
            fail("Could not extract terms. Enter them manually.");
          } finally {
            wait(false);
          }
        }}
      >
        <FileSearch />
        {busy ? "Analyzing…" : "Extract keywords"}
      </button>
      <label>
        Keywords to match (comma separated)
        <textarea
          value={job.terms}
          onChange={(e) => patch({ terms: e.target.value })}
          placeholder="Review the suggestions or enter your own terms"
        />
      </label>
      <Review terms={job.terms} text={text(job)} />
    </>
  );
  return (
    <div
      onClick={() => toggle("")}
      onKeyDown={(e) => e.key === "Escape" && toggle("")}
    >
      <header>
        <div className="bar">
          <div className="brand">
            <img src="./folio.svg" />
            Folio
          </div>
          <nav>
            {["Job tracker", "Resumes", "Match report"].map((name, i) => {
              const Icon = [BriefcaseBusiness, Files, FileSearch][i];
              return (
                <button
                  className={page === i ? "active" : ""}
                  key={i}
                  onClick={() => {
                    setPage(i);
                    if (i === 2)
                      J(
                        jobs[0] || { ...blank(), resume: resumes[0]?.id || "" },
                      );
                  }}
                >
                  <Icon />
                  {name}
                </button>
              );
            })}
          </nav>
          <button
            aria-label="Help"
            className="plain end"
            onClick={() => open("How Folio works")}
          >
            <CircleHelp />
          </button>
          <button
            className="profile plain"
            aria-label="Workspace"
            onClick={() => open("Workspace")}
          >
            <span>
              <BriefcaseBusiness />
            </span>
            <ChevronDown />
          </button>
        </div>
      </header>
      <main>
        <div className="heading">
          <h1>{["Job tracker", "Resumes", "Match report"][page]}</h1>
          {page !== 2 && (
            <button
              className="primary end"
              onClick={() => (page ? upload() : edit())}
            >
              <Plus />
              {page ? "Add resume" : "Add job"}
            </button>
          )}
        </div>
        {page === 0 ? (
          <>
            <div className="switch views">
              <button
                className={view === "board" ? "chosen" : ""}
                onClick={() => browse("board")}
              >
                My jobs ({jobs.length})
              </button>
              <button
                className={view === "find" ? "chosen" : ""}
                onClick={() => browse("find")}
              >
                Find jobs
              </button>
              <button
                className={view === "agent" ? "chosen" : ""}
                onClick={() => browse("agent")}
              >
                AI agent
              </button>
            </div>
            {view !== "board" ? (
              <Openings
                jobs={jobs}
                agent={view === "agent"}
                resumes={resumes}
                watch={data.watch}
                onWatch={(watch) => save({ watch })}
                onUpload={() => upload()}
                onSave={({ company, title, location, url }, selected) => {
                  if (jobs.some((j) => j.url === url)) return;
                  save({
                    jobs: [
                      {
                        ...blank(),
                        company,
                        title,
                        location,
                        url,
                        resume: selected ?? resumes[0]?.id ?? "",
                      },
                      ...jobs,
                    ],
                  });
                  search("");
                  filter("");
                }}
              />
            ) : (
              <>
                <div className="tools">
                  <label className="search">
                    <Search />
                    <input
                      aria-label="Search jobs"
                      placeholder="Search jobs..."
                      value={query}
                      onChange={(e) => search(e.target.value)}
                    />
                  </label>
                  {["Filter", "Sort"].map((s, i) => (
                    <div className="drop" key={s}>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          toggle(menu === s ? "" : s);
                        }}
                      >
                        {i ? <ArrowUpDown /> : <SlidersHorizontal />}
                        {i ? (sort === "Newest" ? s : sort) : mode || s}
                        <ChevronDown />
                      </button>
                      {menu === s && (
                        <div className="menu">
                          {(i
                            ? ["Newest", "Oldest", "Best match", "Company"]
                            : ["All arrangements", ...modes]
                          ).map((v, k) => (
                            <button
                              key={v}
                              onClick={() =>
                                i ? order(v) : filter(k ? v : "")
                              }
                            >
                              {v}
                              {(i ? sort === v : mode === (k ? v : "")) && (
                                <Check />
                              )}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                  <div className="switch end">
                    <button
                      className={!list ? "chosen" : ""}
                      onClick={() => setList(false)}
                    >
                      <Columns3 />
                      Board
                    </button>
                    <button
                      className={list ? "chosen" : ""}
                      onClick={() => setList(true)}
                    >
                      <List />
                      List
                    </button>
                  </div>
                </div>
                {!visible.length && jobs.length > 0 ? (
                  <p>
                    No jobs match your search.{" "}
                    <button
                      onClick={() => {
                        filter("");
                        search("");
                      }}
                    >
                      Clear filters
                    </button>
                  </p>
                ) : list ? (
                  <section className="list">
                    {visible.length
                      ? visible.map(card)
                      : "Add a job to get started."}
                  </section>
                ) : (
                  <section className="board">
                    {stages.map((s, i) => {
                      const items = visible.filter((j) => j.stage === i),
                        Icon = icons[i];
                      return (
                        <section
                          key={s}
                          className={"lane lane" + i}
                          onDragOver={(e) => e.preventDefault()}
                          onDrop={(e) => {
                            e.preventDefault();
                            move(e.dataTransfer.getData("text/plain"), i);
                          }}
                        >
                          <h2>
                            <Icon />
                            {s}
                            <small>{items.length}</small>
                            <button
                              className="plain end"
                              aria-label={"Add to " + s}
                              onClick={() => edit(undefined, i)}
                            >
                              <Plus />
                            </button>
                          </h2>
                          {items.map(card)}
                          <button
                            className="add"
                            onClick={() => edit(undefined, i)}
                          >
                            <Plus /> Add job
                          </button>
                        </section>
                      );
                    })}
                  </section>
                )}
              </>
            )}
          </>
        ) : page === 1 ? (
          <section className="panel">
            <p>
              Resume text stays in this browser. Upload a PDF, DOCX or TXT file,
              or paste your text.
            </p>
            {resumes.map((r) => (
              <button className="row" key={r.id} onClick={() => upload(r)}>
                <Files />
                {r.name}
                <ChevronRight className="end" />
              </button>
            ))}
          </section>
        ) : (
          <section className="panel">
            <label>
              Job
              <select
                value={job.id}
                onChange={(e) =>
                  J(
                    jobs.find((j) => j.id === e.target.value) || {
                      ...blank(),
                      resume: resumes[0]?.id || "",
                    },
                  )
                }
              >
                <option value="">New comparison</option>
                {jobs.map((j) => (
                  <option value={j.id} key={j.id}>
                    {j.company} · {j.title}
                  </option>
                ))}
              </select>
            </label>
            {matching}
            <button
              className="primary"
              onClick={() =>
                jobs.some((j) => j.id === job.id)
                  ? (save({
                      jobs: jobs.map((j) => (j.id === job.id ? job : j)),
                    }),
                    setPage(0))
                  : open("Add job")
              }
            >
              {jobs.some((j) => j.id === job.id)
                ? "Save changes"
                : "Save as job"}
            </button>
          </section>
        )}
        {error && !modal && <p role="alert">{error}</p>}
      </main>
      <Dialog.Root open={!!modal} onOpenChange={() => !busy && show("")}>
        <Dialog.Portal>
          <Dialog.Overlay className="overlay" />
          <Dialog.Content aria-describedby={undefined} className="dialog">
            <div className="heading">
              <Dialog.Title>{modal}</Dialog.Title>
              <Dialog.Close className="plain end" aria-label="Close">
                <X />
              </Dialog.Close>
            </div>
            {modal === "Workspace" ? (
              <>
                <p>
                  Jobs and resumes are stored only in this browser. Clearing
                  site data removes them.
                </p>
              </>
            ) : modal === "How Folio works" ? (
              <p>
                Add a resume, then add a job and paste the posting. Extract
                keywords and review the terms before saving. Folio uses an
                English language model to identify nouns alongside a skill list.
                Match percentages count distinct terms present in your resume.
                Check the wording and context yourself. Drag cards or open a job
                to change stages. Dates show time in the current stage.
              </p>
            ) : modal.includes("resume") ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!resume.text.trim() || !resume.name.trim())
                    return fail("Enter a name and resume text.");
                  save({
                    resumes: [
                      resume,
                      ...resumes.filter((r) => r.id !== resume.id),
                    ],
                  });
                }}
              >
                <label className="upload">
                  <Upload />
                  {busy ? "Reading…" : "Upload PDF, DOCX or TXT"}
                  <input
                    type="file"
                    disabled={busy}
                    accept=".pdf,.docx,.txt"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      wait(true);
                      fail("");
                      try {
                        const text = await read(file);
                        if (!text.trim())
                          throw Error(
                            "No readable text. Paste the resume below.",
                          );
                        R({ ...resume, text, name: file.name });
                      } catch (err) {
                        fail(
                          err instanceof Error
                            ? err.message
                            : "Unable to read file.",
                        );
                      } finally {
                        wait(false);
                      }
                    }}
                  />
                </label>
                <label>
                  Resume name
                  <input
                    required
                    value={resume.name}
                    onChange={(e) => R({ ...resume, name: e.target.value })}
                  />
                </label>
                <label>
                  Review or paste resume text
                  <textarea
                    required
                    style={{ minHeight: 230 }}
                    value={resume.text}
                    onChange={(e) => R({ ...resume, text: e.target.value })}
                  />
                </label>
                <footer>
                  {modal === "Edit resume" && (
                    <button
                      type="button"
                      onClick={() =>
                        confirm(
                          "Delete this resume and unlink it from jobs?",
                        ) &&
                        save({
                          watch:
                            data.watch?.resume === resume.id
                              ? undefined
                              : data.watch,
                          resumes: resumes.filter((r) => r.id !== resume.id),
                          jobs: jobs.map((j) =>
                            j.resume === resume.id ? { ...j, resume: "" } : j,
                          ),
                        })
                      }
                    >
                      <Trash2 />
                      Delete
                    </button>
                  )}
                  <button disabled={busy} className="primary end">
                    Save resume
                  </button>
                </footer>
              </form>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  save({ jobs: [job, ...jobs.filter((j) => j.id !== job.id)] });
                  setPage(0);
                  browse("board");
                  search("");
                  filter("");
                }}
              >
                <div className="pair">
                  {field("company", "Company", true)}
                  {field("title", "Job title", true)}
                  <label>Stage{stageSelect(job)}</label>
                  {field("date", "Stage date", true)}
                  {field("location", "Location")}
                  <label>
                    Work arrangement
                    <select
                      value={job.mode}
                      onChange={(e) => patch({ mode: e.target.value })}
                    >
                      {modes.map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                  </label>
                  {field("salary", "Salary range")}
                  {field("url", "Job URL")}
                </div>
                {job.url.match(/^https?:\/\//i) && (
                  <a href={job.url} target="_blank" rel="noreferrer">
                    Open posting <ExternalLink size={14} />
                  </a>
                )}
                <label>
                  Notes
                  <textarea
                    placeholder="Next steps, contacts, interview details…"
                    value={job.notes}
                    onChange={(e) => patch({ notes: e.target.value })}
                  />
                </label>
                {matching}
                <footer>
                  {modal === "Job details" && (
                    <button
                      type="button"
                      onClick={() =>
                        confirm("Delete this application?") &&
                        save({ jobs: jobs.filter((j) => j.id !== job.id) })
                      }
                    >
                      <Trash2 />
                      Delete
                    </button>
                  )}
                  <button className="primary end" disabled={busy}>
                    {modal === "Add job" ? "Add job" : "Save changes"}
                  </button>
                </footer>
              </form>
            )}
            {error && <p role="alert">{error}</p>}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
