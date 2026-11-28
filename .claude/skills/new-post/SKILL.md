---
name: new-post
description: Scaffold a new Jekyll blog post for seeknay.com with the correct filename and front matter. Use when the user wants to start, create, draft, or add a new blog post.
---

# New Post

Create a new post in `_posts/` that matches this site's conventions.

## Steps

1. **Gather inputs** (ask the user only for what's missing):
   - **Title** (required) — the headline.
   - **Categories** (1–2) — prefer existing taxonomy: `identity`, `career-development`, `security`, `digital-safety`, `powershell`, `scripting`, `automation`, `tech`, `cybersecurity`, `blog`, `podcasts`. Lowercase-hyphenated.
   - **Tags** (2–6) — lowercase-hyphenated.
   - **Excerpt** (one sentence) — used in listings and social previews. Offer to draft one from the title.
   - **Side** — `work` (Pat side), `personal` (seeknay side) or `both`.
   - **Topics** — one or more ids from `_data/topics.yml` (`careers`, `identity`, `ai`, `else`).

2. **Compute the filename**: `_posts/YYYY-MM-DD-<slug>.md`
   - Date = today (America/New_York). Get it with `date +%F` if unsure.
   - Slug = title lowercased, spaces → hyphens, strip punctuation/apostrophes.

3. **Write the file** with this front matter (`layout` comes from `_config.yml` defaults; the contents list is built automatically from `##` headings):

   ```yaml
   ---
   title: "<Title>"
   date: <YYYY-MM-DD>T09:00:00-04:00
   categories:
     - <category>
   tags:
     - <tag>
   excerpt: "<one-sentence summary>"
   last_modified_at: <YYYY-MM-DD>T09:00:00-04:00
   side: <work|personal|both>
   topics: [<topic-id>]
   ---

   <!-- Draft body here. Start sections at ## (the layout prints the title); the contents list is built from them. -->
   ```

4. **Make the link-preview card**: `ruby script/share-images.rb` (re-run with `--force` if the title changes later).

5. **Confirm** the file path back to the user and offer to open it for writing the body. `script/preview.sh` shows the site locally.

## Guardrails
- Never set a future date in production-facing posts unless the user explicitly wants a scheduled/unpublished draft.
- Keep `title` in quotes (colons/apostrophes break YAML otherwise).
- Don't invent categories/tags wildly — reuse existing taxonomy where it fits.
- This is a PUBLIC repo: no private PII or secrets in the post.
- After creating, suggest the **publish-post** skill when the draft is ready.
