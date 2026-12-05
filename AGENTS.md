<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Commit authorship

Vercel hosts this project on the Hobby plan, which allows no collaborators,
and it checks the author of every commit before it will build it. A commit
authored by anyone other than the project owner is refused —

> The deployment was blocked because the commit author doesn't have
> permission to create deployments for this project.

— and the failure is quiet in the worst way: GitHub shows the pull request
merged, `main` holds the change, and production carries on serving the
previous build. Nothing on GitHub says the site did not move.

So set the author before the first commit of a session. A fresh container
defaults to `noreply@anthropic.com`, which is what blocked PR #156 and left
an iPhone checkout bug unshipped for a day:

    git config user.name  "Claude"
    git config user.email "afrinic99@gmail.com"

The address is the one that authors the existing history — check it with
`git log -1 --format=%ae origin/main` rather than trusting this line, which
is only as current as the day it was written.

Leave the `Co-Authored-By: Claude …` trailer alone. Vercel reads the author
field, not the trailers, and the commit it refused carried the same trailer
as the one before it that built fine.
