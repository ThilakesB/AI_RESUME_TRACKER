# Folio

A browser-local job tracker built with React, TypeScript and Vite. Use Node 24 and run `npm ci`, then `npm run dev`. For a production check run `npm run check` and `npm run build`. GitHub Pages publishes only the resulting build directory.

Find jobs shows new-grad openings marked active in [Simplify’s feed](https://github.com/SimplifyJobs/New-Grad-Positions). GitHub Actions runs `npm run openings` before building and refreshes the site daily. For local use run that command with Node 24.5+ to prepare the same feed, or allow the browser to fetch it directly. Verify availability on the posting. Only jobs you save or enter go into My jobs. No demo data is generated.

Add your own resume under Resumes. Review the imported text, especially if your PDF uses columns. Scans without a text layer require manual transcription. Job and resume text stays in local storage on the current origin. Clearing browser data removes it.

Paste a job description and select Extract keywords. winkNLP uses an English part-of-speech model to suggest nouns alongside a curated skill list. Edit the suggestions to reflect real requirements. The score is the rounded percentage of distinct terms mentioned in your selected resume. Matching ignores case, normalizes whitespace and hyphens, and expands standalone JS and TS. It does not assess proficiency, negation or hiring likelihood.

Company icons include artwork from [Simple Icons](https://simpleicons.org/). Company names and marks belong to their respective owners.

Original [Resume Classification System design](https://www.figma.com/design/yYA8EF4A8JWqsPtQiBuGlc/Resume-Classification-System).

## Job search agent

Open Job tracker → AI agent, select a resume and optionally specify a target role, location and degree. Find matches saves the search locally. The agent scans when opened and checks for refreshed listings hourly while open. It skips tracked or hidden postings, ranks up to 30 roles and links to the employer. More like this uses a selected title as an additional search signal. Stop search clears the saved rules and feedback.

A browser worker compares excerpts from your resume with titles and categories using MinishLab’s MIT-licensed potion-base-8M Model2Vec model, packaged by mini-semantic-search at 2-bit precision. The model runs locally. Location and listed degree filters are strict. Ranking uses semantic similarity and shared title words. The feed does not contain full job descriptions. Check the employer's requirements and use Match report for a pasted posting. No applications are sent.

Run the model checks with `node --test tests/agent.test.mjs` on Node 24.
