---
name: publish-post
description: Validate, build, and open a pull request for a finished seeknay.com blog post or site change. Use when the user wants to publish, ship, release, or PR a post/change. Never pushes directly to master.
---

# Publish Post

Take a finished change from the working tree to a merged, verified page. `master` is the
live site, so **always go through a PR, never push to `master` directly.** The tiers and
steps are defined in `AGENTS.md` ("Shipping recipe"); this skill walks them.

## Steps

1. **Decide the tier** from `git status`: Content (only posts, images and the listed data
   files) or Site (anything else).

2. **Make the link-preview card** for a new post:
   ```bash
   ruby script/share-images.rb
   ```
   Look at the new file in `assets/images/share/`. Add `--force` after changing a title.

3. **Branch and commit**:
   ```bash
   git checkout -b post/<slug-or-topic>
   git add -A && git commit -m "feat(blog): <post title>"
   ```
   (Use `chore:`/`fix:`/`docs:` for non-post changes.) Read the diff for secrets and
   personal details first: this repository is public.

4. **Push and open the PR**:
   ```bash
   git push -u origin HEAD
   gh pr create --base master --fill
   ```

5. **Wait for the checks** (front matter, privacy, production build, links and images):
   ```bash
   gh pr checks --watch
   ```
   If they fail, read the log (`gh run view --log-failed`), fix, push again. To catch
   problems before pushing, `script/check-local.sh docker` runs the same gate locally.

6. **Site tier only:** obtain independent Codex code and security review of the exact head
   commit and add the dispositions to the PR. The implementing agent does not approve its
   own work.

7. **After the owner merges, verify it is live**:
   ```bash
   gh api repos/pbuffolino/seeknay747.github.io/pages/builds/latest --jq .status   # built
   ```
   Then load the post on https://seeknay.com. A failed Pages build is silent. Check the
   link preview with LinkedIn's Post Inspector if the post will be shared there.

8. **Report** the PR and live URL, then suggest the **share-post** skill.

## Guardrails
- Never `git push` to `master`; never use `--no-verify` or bypass branch protection.
- Confirm the working tree contains only intended changes (`git status`) before committing.
- If the checks fail, stop and surface the error. A check that did not run is not a pass.
