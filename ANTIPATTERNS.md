# Antipatterns — seeknay.com

Things **not** to do in this repo, with the reasoning. Grounded in how this specific
Jekyll (own layouts) + GitHub Pages site is built.

## Security & privacy (PUBLIC repo)

- ❌ **Don't commit secrets** — API keys, tokens, passwords, `.env` files. Git history is public and permanent; rotating a leaked key is the only fix.
- ❌ **Don't commit private PII** — keep `email:` blank in `_config.yml`; don't paste personal email/phone/address into posts or config. Use the contact options already on the site.
- ❌ **Don't paste employer-confidential or client material** into posts. Generalize examples.
- ✅ The GA4 ID and public social handles are fine to commit — they're meant to be public.

## Build

- ❌ **Don't edit `_site/`** — it's generated output (gitignored). Edit sources, then rebuild.
- ❌ **Don't add a plugin and expect it to run on GitHub Pages** unless it's on the [Pages whitelist](https://pages.github.com/versions/). Non-whitelisted gems are silently ignored on the live build.
- ❌ **Don't add a remote theme, a CSS framework or a script from a CDN.** The site is one stylesheet and one script, both local; every outside request is a privacy and reliability cost. The one exception is the home page reading follower counts from `links.seeknay.com` (the owner's own site), without cookies. The page already carries last-known counts, so it works when that request fails.
- ❌ **Don't hard-code a colour for one side of the site.** Each side sets its surface tokens once in section 13 of `assets/css/site.css`; use or add a token.
- ⚠️ **Restart the preview after editing `_config.yml`** — it is not hot-reloaded.

## Content / front matter

- ❌ **Don't omit required front matter** — every post needs `title`, `date`, `categories`, `tags`. A missing field breaks listings/SEO and fails the local front-matter gate.
- ❌ **Don't add old-theme keys or a hand-made contents list** — the layout builds the contents list from `##` headings, and prints the title itself (start sections at `##`).
- ❌ **Don't skip the link-preview card** — most readers arrive from a shared link. `ruby script/share-images.rb` makes it and the gate fails without it.
- ❌ **Don't use future or mismatched dates** in the filename vs. front matter — Jekyll won't publish future-dated posts in production until that date.
- ✅ Keep categories/tags lowercase-hyphenated and consistent with existing taxonomy.

## Workflow & repo hygiene

- ❌ **Don't push directly to `master`** for content changes — `master` is the deploy branch and is protected. Open a PR after the local gate; site changes also need independent Codex review (tiers in `AGENTS.md`). Use the `publish-post` skill.
- ❌ **Don't bypass the local gate** to "just ship it" — it is the safety net for a site with no staging environment.
- ❌ **Don't hand-edit `assets/images/share/*.png`** — they are generated; change the title and re-run the script with `--force`.
- ✅ Let Dependabot PRs update gems and the pinned Actions; the checks run on them. `github-pages` is pinned by hand to the version GitHub Pages runs.
