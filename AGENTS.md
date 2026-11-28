# Agent instructions

Read and follow [CLAUDE.md](CLAUDE.md) before working in this repository. It is the
canonical guide for all agents. This file is the shipping recipe.

## Shipping recipe

`master` is the live site: merging publishes within minutes. Everything goes through a
pull request. The `checks / site` job (`.github/workflows/checks.yml`) runs the gate on
every pull request and must pass. The same gate runs locally with
`script/check-local.sh docker`.

| Tier | What changed | Required before merge |
|---|---|---|
| **Content** | only `_posts/`, `assets/images/`, `_data/now.yml`, `_data/profile.yml`, `_data/links.yml` | preview images, passing checks, owner reads the diff |
| **Site** | anything else: layouts, includes, CSS, JS, `_config.yml`, `script/`, `Gemfile`, `.github/`, agent guides | the Content steps, plus independent Codex code and security review of the exact head commit |

Steps:

1. `ruby script/share-images.rb` makes the link-preview card for any new post.
2. `script/preview.sh` to look at it locally (optional).
3. Commit on a branch, push it and open the PR. The checks run there: front matter,
   privacy, production build, links and images. To find problems before pushing, run
   `script/check-local.sh docker` (needs a clean committed tree). A failed or incomplete
   run blocks the merge.
4. For the Site tier, add the review dispositions to the PR.
5. The owner merges. Never push to `master` directly.
6. Verify: `gh api repos/pbuffolino/seeknay747.github.io/pages/builds/latest --jq .status`
   reports `built`, and the changed page loads on https://seeknay.com. A failed Pages
   build is silent, so this step is not optional.

Public repository: read the diff for secrets and personal details before every push.

## GitHub Actions budget

Actions are used here on purpose, and kept small. Before adding or changing a workflow:
no schedules, no matrices, no artifacts or caches beyond the gem cache, no larger
runners (those are billed even on public repositories), a `timeout-minutes` on every
job, `permissions: contents: read` unless a step needs more, and third-party actions
pinned to a commit SHA. Never use `pull_request_target`.
