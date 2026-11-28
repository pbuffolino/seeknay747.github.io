# CLAUDE.md — seeknay.com

Guidance for Claude Code when working in this repository. This file is the canonical
AI guide; the `README.md` is for humans and links here.

## What this is

- **Live site:** https://seeknay.com
- **Repo:** `pbuffolino/seeknay747.github.io` — **PUBLIC**
- **Stack:** Jekyll 3.10.0 (via the pinned `github-pages` 232 gem) with the site's **own layouts** in `_layouts/` (no remote theme).
- **Hosting/deploy:** GitHub Pages builds automatically from the **`master`** branch. There is no separate deploy step — merging to `master` publishes the site.

## Public repo — security & privacy first

This repo is public; everything committed is world-readable forever (git history included).

- **Never commit secrets, API keys, tokens, or private credentials.**
- **Never commit private PII** (personal email, home address, phone, employer-confidential info). The `email:` field in `_config.yml` is intentionally blank — keep it that way.
- The Google Analytics ID (`G-C9JSC7H6WW`) is public by design — that's expected for client-side GA.
- Google Analytics loads only after a visitor accepts the cookie choice (`_includes/consent.html`, `site.js`); never load it unconditionally.
- See `ANTIPATTERNS.md` for the full "don't do this" list. See `.github/SECURITY.md` for vuln reporting.

## Local development

```bash
script/preview.sh            # http://127.0.0.1:4000, Docker, no Ruby needed on the host
script/preview.sh --refresh  # first run or after a Gemfile change (downloads gems)
```

With Ruby 3.3 on the host, `bundle install && bundle exec jekyll serve` also works.

`_config.yml` is **not** auto-reloaded — restart the server after editing it.

## Repository layout

- `_config.yml`: site config and defaults. Restart the server after changes.
- `_posts/`: blog posts, filename `YYYY-MM-DD-title.md`.
- `_pages/`: static pages (`about.md`, `404.md`, the posts list).
- `_layouts/`: `default` (shell), `home`, `posts`, `post`, `about`, `page`.
- `_includes/`: `head`, `top`, `foot`, `who` (two-sided name and picture), `block` (one home-page list), `lead`, `icon`, `sprite` (all icons), `for` (side attribute), `nav-links`, `reach` (home-page follower counts), `consent` (cookie choice), `video` and `youtube` (media in posts), topic helpers.
- `_data/profile.yml`: name, role lines per side, pictures, the "Updated" date. `metrics_url` is the file the home page fetches follower counts from; changing it is a Site change, not Content. The last-known counts live in `_data/links.yml` (`count`), dated by `metrics_counted`; refresh them now and then.
- `_data/now.yml`: the Working on and Enjoying lists (home and About pages).
- `_data/topics.yml`: topic lanes. `_data/links.yml`: footer links. `_data/navigation.yml`: main nav.
- `assets/css/site.css`: the one stylesheet (tokens first, sides in section 13). `assets/js/site.js`: side switch, search, follower counts, cookie choice, contents list.
- `assets/fonts/`, `assets/icons/` (licences), `assets/images/`.
- `search.json`: the search index for the posts page.
- `robots.txt`, `llms.txt` (a plain-text guide to the site for AI tools), `CNAME`.
- `script/check-local.sh`: the local gate (front matter, privacy, production build, HTML-Proofer).
- `script/share-images.rb` + `script/share-card.html`: make the link-preview cards in `assets/images/share/`.
- `script/preview.sh`: build and serve locally at http://127.0.0.1:4000 with the gate's Ruby image.

## Two sides: Pat / seeknay

The site has three views chosen by `<html data-side>`: `both` (combined, the default),
`pat` (work, light) and `seeknay` (after hours, dark). Clicking a name on the home page
switches; `?side=pat` or `?side=seeknay` links straight to one.

Content is placed with one tag, `side`. `work` is the Pat side and `personal` is the seeknay side:

| value | shows in |
|---|---|
| `both` (default) | everywhere |
| `work`, `personal` | that side and the combined view |
| `work-only`, `personal-only`, `combined-only` | that one view (data items only) |

- **Posts:** `side: work | personal | both` in front matter, plus `topics: [careers, identity]` using ids from `_data/topics.yml`. `script/check_front_matter.rb` rejects unknown values.
- **Lists and links:** add `side:` to any item in `_data/now.yml` or `_data/links.yml`.
- **Templates:** `{% include for.html side=item.side %}` prints the `data-for` attribute; three CSS rules in section 13 of `site.css` do the hiding. A new topic or list item needs no CSS or template change.
- **Icons:** `{% include icon.html name="github" %}`; names are the symbols in `_includes/sprite.html` (Font Awesome Free, CC BY 4.0). Always pair an icon with a text label.

## Post conventions (match existing posts)

Front matter most posts use (see `_posts/2025-02-12-defense-in-depth.md` as a template):

```yaml
---
title: "Descriptive Title"
date: 2026-06-27T09:00:00-04:00
categories:
  - identity
  - career-development
tags:
  - iam
  - career-paths
excerpt: "One-sentence summary used in listings and social previews."
last_modified_at: 2026-06-27T09:00:00-04:00
side: work             # work, personal or both (default)
topics: [careers, identity]   # ids from _data/topics.yml
---
```

- `layout: post` and `side: both` come from `defaults` in `_config.yml`. Add `side:` and `topics:` to place a post (see "Two sides").
- Newer posts favor `identity` / `career-development` categories. Keep categories/tags lowercase-hyphenated.
- The layout prints the title and builds the contents list from `##` headings. Do not add old-theme keys (`author_profile`, `toc`, `share`, `related`), inline styles or a hand-made contents list.

## Plugins / GitHub Pages constraint

GitHub Pages only runs plugins on its [whitelist](https://pages.github.com/versions/).
Adding a non-whitelisted gem (e.g. `jekyll-algolia`) does **nothing** on the live site.
Active plugins are listed in `_config.yml` under `plugins:`.

## Skills (in `.claude/skills/`)

- **`new-post`** — scaffold a new post with correct filename + front matter.
- **`share-post`** — draft per-platform social copy (Bluesky / X / LinkedIn / TikTok) for a post.
- **`publish-post`** — validate, build, branch, commit, and open a PR (never pushes to `master` directly).

Typical flow: `new-post` → write content → `publish-post` → after merge, `share-post`.

Media in posts: `{% include video.html %}` for short clips and loops (MP4, not GIF) and `{% include youtube.html %}` for embeds; files live in `assets/media/<post file name>/`.

## Checks and independent Codex review

This repository uses GitHub Actions for its checks.
`.github/workflows/checks.yml` runs `script/check-local.sh native` on every pull request
to `master`: front matter, privacy, production build, root-relative proofing build and
HTML/link/image checks. It never publishes the site; GitHub Pages still deploys from
`master`. The Actions budget rules are in `AGENTS.md`; follow them before touching a
workflow. A failed check, or one that did not run, blocks the merge.

The same gate runs locally (below) for finding problems before pushing.

Changes are tiered in `AGENTS.md`.
Content changes (posts, images, the listed data files) need passing checks only. For Site
changes, independent native Codex code and security reviewers review the exact candidate
SHA before merge, with their dispositions recorded in the PR. New source changes require
fresh evidence. Dependabot proposes gem and Action updates; they run the same checks.

### Explicit local Linux gate

`script/check-local.sh native` retains the host Ruby 3.3 gate. Host Ruby egress
can fail independently of source correctness; never treat missing gems as a pass.
`script/check-local.sh docker` selects an explicit Linux/amd64 gate with official
Ruby 3.3.13 Bookworm pinned to its platform manifest digest. It is local Linux
validation, not native Mac acceptance, hosted Actions or a silent fallback.

Docker mode needs Python 3.9+, a local Unix-socket Docker daemon and 5 GiB free.
It archives only a clean committed Git revision, excludes ignored toolchains and
private receipts, and mounts source read-only. A nonroot container uses separate
owned scratch for dependencies/builds, no ports, no host credentials/socket/HOME,
no added capabilities, a read-only root and no-new-privileges. It is capped at
2 CPU, 2 GiB memory, 128 processes, 2 GiB scratch and 20 minutes. Standard upper/lower proxy environment values are explicitly emptied so Docker
client proxy configuration cannot inject host credentials into the container. Public network
access is needed for gems; no host network/TLS
policy changes are made. Only this run's container and staging are cleaned up.

The container installs the unchanged Gemfile, then runs every native gate step:
front matter, production build, proofing build and the original HTML-Proofer
exclusions. No committed Gemfile.lock exists, so exact resolved versions, lock,
source SHA/archive hash, immutable image identity, full log and outcome are kept
under ignored `vendor/local-checks/gate-*/`. Record these with independent Codex
reviews in the PR. A failed, timed-out or incomplete phase blocks acceptance.

When changing the Docker runner, run its synthetic boundary tests locally:
`PYTHONDONTWRITEBYTECODE=1 python3 -m unittest discover -s script -p 'test_local_docker.py'`.
They require no Docker daemon, network or private inputs.
