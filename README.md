# seeknay.com

Source for [**seeknay.com**](https://seeknay.com) — a personal tech blog on Identity & Access
Management, security, PowerShell, and career topics. Built with [Jekyll](https://jekyllrb.com/)
and its own layouts (no theme), hosted on GitHub Pages.

> **Working with Claude Code in this repo?** Start with [`CLAUDE.md`](./CLAUDE.md) and
> [`ANTIPATTERNS.md`](./ANTIPATTERNS.md).

## Tech stack

- **Jekyll 3.10.0** via the pinned `github-pages` 232 gem (pins versions to match GitHub Pages).
- **Own layouts** in `_layouts/` and one stylesheet, `assets/css/site.css`. No remote theme.
- **Markdown (Kramdown)** for content, **Liquid** for templating, data files in `_data/`.
- Plugins: `jekyll-sitemap`, `jekyll-feed`, `jemoji`.
- **Two sides:** posts and list items carry a `side` tag (`work`, `personal` or `both`) that
  decides which view of the site shows them. See "Two sides" in [`CLAUDE.md`](./CLAUDE.md).

## Local development

```bash
bundle install
bundle exec jekyll serve   # http://localhost:4000
```

`_config.yml` is **not** hot-reloaded — restart the server after editing it.

## Repository layout

See "Repository layout" in [`CLAUDE.md`](./CLAUDE.md).

## Publishing a post

1. **Draft** — use the `new-post` skill (scaffolds the filename + front matter), then write the body.
   `script/preview.sh` serves the site at http://127.0.0.1:4000.
2. **Publish** — use the `publish-post` skill: it makes the link-preview card and opens a PR
   (never pushes to `master` directly). The `checks` workflow runs the gate on the PR.
3. **Merge** — GitHub Pages publishes from `master` automatically; the skill then checks the build went live.
4. **Promote** — use the `share-post` skill to draft per-platform social copy.

A post is a Content change and needs only passing checks. Changes to the site itself also need
independent Codex review. The tiers are in [`AGENTS.md`](./AGENTS.md).

## Deployment

GitHub Pages builds and deploys automatically from the **`master`** branch. There is no
separate deploy step. Only plugins on the
[GitHub Pages whitelist](https://pages.github.com/versions/) run on the live build.

## Security & privacy

This is a **public** repository. Never commit secrets, credentials, or private PII; the
`email:` field in `_config.yml` is intentionally blank. Dependencies are monitored by
Dependabot. A small GitHub Actions workflow checks every pull request; site changes are also reviewed before merge. To report a vulnerability, see
[`.github/SECURITY.md`](./.github/SECURITY.md).

## Local validation environments

Run `script/check-local.sh native` with host Ruby 3.3 and installed gems, or
explicitly select `script/check-local.sh docker` for bounded local Linux/amd64
validation using an immutable official Ruby 3.3.13 image. Both run front matter,
production/proofing builds and HTML-Proofer. Docker mode installs gems only in
its isolated scratch, never mounts host credentials or the Docker socket, and
retains exact-source/runtime/dependency receipts under ignored
`vendor/local-checks/`. It requires a clean committed checkout, local Docker,
Python 3.9+ and 5 GiB free. Neither mode publishes the site or proves native Mac
acceptance. See [the canonical guide](CLAUDE.md) for limits and review requirements.
