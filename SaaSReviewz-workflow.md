# How the SaaSReviewz workflow works

Review date 16 December 2026. This map covers the active source tree in ~/saasreviewz, its export kits and representative completed content. I excluded credentials, private analytics data, repeated worktree copies and generated assets from content review.

## What runs when a keyword arrives

SaaSReviewz uses separate instructions and file handoffs. An operator or agent selects a workflow. Python scripts handle specific tasks and Hugo renders the finished copy. The repository does not show one always-running service managing every step.

| Stage | Where to look under ~/saasreviewz | What passes forward |
| --- | --- | --- |
| Editorial policy | CLAUDE.md, docs/PROJECT-MEMORY.md, docs/TESTING-PROTOCOL.md | Audience, disclosures, criteria for real testing and named expertise. Older project notes predate the published pages. |
| Discover the market | .claude/skills/saasreviewz-category-plan/SKILL.md, docs/keyword-research/*-brand-serp.md | Count independent mentions, record query and geography, distinguish paid placements and build a shortlist. |
| Select pages | scripts/category-plan.py, scripts/keyword-volumes.py, docs/categories, docs/keyword-research | Generate variants and brand pairs. Use Keyword Planner if connected. Group close queries, compare overlaps and assign one primary per page. A human reviews the proposed plan. |
| Investigate the keyword | docs/LISTICLE-WORKFLOW.md, .claude/skills/saasreviewz-vs-page/SKILL.md | Read ranking pages, recurring questions and gaps. Write search notes and selection criteria before product profiles. AI answers, when available, help identify demand. They cannot substantiate product facts. |
| Investigate products | .claude/agents/saasreviewz-listicle-writer.md, docs/VS-PAGE-TEMPLATE.md, docs/research-ledgers | Separate notes per tool. Collect primary plan facts, dated review evidence and access gaps. Apply comparable criteria across the shortlist. |
| Write and verify | .claude/agents, .claude/skills/saasreviewz-voice, docs/HUMAN-TAKE-PLAYBOOK.md | Draft from notes. Keep the evidence ledger, record disputed claims, re-open price and rating sources and update the draft if facts change. |
| Check the output | scripts/check-listicle.py, scripts/check-comparison.py, scripts/check-machine-readable.py | Check unsupported numbers, claims, page structure, headings, readability, link targets and whether a crawler can read the page. These checks expect the site's content fields and rendered HTML. |
| Render and release | archetypes, content/english, layouts, assets, static, hugo.toml, netlify.toml | Hugo templates use structured fields to render comparison tables, scores, disclosures, FAQs, evidence and Markdown views. Editorial release remains separate. |
| Measure and improve | scripts/weekly-performance.py, scripts/ga4-ai-traffic.py, netlify/functions and netlify/edge-functions | Reporting code covers Search Console and GA4. Site functions handle feedback, reviews, readiness and crawler counts. Presence of the code does not establish a running schedule or live data access. |

## How the three writers differ

**Listicle.** The hotel PMS ledger records the shortlist and shared criteria ahead of product pricing, support, features, limitations and annual costs. It also records blocked samples and the second read. A buying guide should show which reader fits each product and who should skip it.

**Versus.** The Asana versus Trello ledger records separate review sources, conflicts and corrected evidence. The template asks for nine comparisons covering features, team fit, opinions, pricing, integrations, compliance, setup, support and exit. A tie is valid. Each claimed advantage needs a specific reason.

**Alternatives.** The Asana alternatives ledger documents why buyers leave, the missing capabilities, migration and replacements. The incumbent stays outside the ranked list. The live repository has an alternatives archetype, layout, ledger and examples. The dedicated research and writing instructions are in exports/saas-seo-kit.zip under .claude/skills/seo-03-research-alternatives and seo-04-write-alternatives.

## Two design lessons for PipeRocket

1. Preserve decisions outside the chat. The exported kit separates intake, category, keywords, raw research, writing and QA. One saved research folder should support many draft revisions. If a source is blocked or inconclusive, keep the gap visible to the editor.
2. Check the category before expanding it. The tokenization plan documents a generator that carried over project-management terms. Review category-specific modifiers before relying on totals. A region and keyword match is necessary for imported volumes. Do not invent missing search volume.

## PipeRocket boundaries

The live app uses Codex web research and local Markdown files. It does not reproduce signed-in browser sampling, a guaranteed local Google ranking, automatic Keyword Planner access, Hugo publishing, the complete site-specific quality scripts, or analytics reporting. Product notes are collected in one structured research pass and split into files. Missing review access should be visible. The article remains a draft.

## AI project management comparison audit

I checked the rendered [AI project management tools list](https://saasreviewz.com/list/project-management/best-ai-project-management-tools/), its source at `content/english/list/project-management/best-ai-project-management-tools/index.md`, and the matching file in `docs/research-ledgers`. The eight profiles account for 32 of the 37 tables. The other five compare the shortlist, use cases, AI allowances, team costs and review scores. Their purpose matters more than the count. A product with a cheap entry tier can be expensive when the workflow requires a paid add-on. Keep the advertised price, minimum usable plan and worked cost separate.

### How the original works

1. The listicle writer in `.claude/agents` and `docs/LISTICLE-WORKFLOW.md` separate discovery from drafting. Search conditions, inaccessible sources, buyer problems and named exclusions precede fixed criteria.
2. The workflow distributes groups of two or three vendors across separate browser research passes. Tool notes cover terms, limits, support, setup, integrations, switching and trust. The exact article ledger separates observed prices, AI calculations, yearly costs and a dated second read. Its review sample is separate from rating totals. The ledger's draft marker differs from the published page.
3. The writer assembles the page using structured data and Markdown. The Hugo layout renders the comparison widgets. The project checker inspects both page and ledger, followed by build, responsive preview and editorial review.

### How PipeRocket applies it

For new listicles the connected model returns the decision question, shortlist and shared criteria. PipeRocket works sequentially in pairs to retain progress and avoid parallel account load. It saves each successful batch, synthesises a fresh outline, then writes comparison.md, product notes, ledger.md and research.md before drafting. The separate verification call receives the draft and ledgers. Missing vendor headings, links and evidence tables raise editorial flags. Check source relevance, individual numbers and review samples manually before publishing. A completed web request does not establish that every claim was checked.

An eight-vendor brief normally uses six model calls. Drafting and verification use two more. Existing briefs retain their original files. Open Compare and choose Research a new version to build a separate brief. Historical labels are extracted from saved notes only. The studio uses its connected web tools, without inheriting signed-in Chrome access or Hugo publishing. VS and Alternatives retain their previous workflows.
