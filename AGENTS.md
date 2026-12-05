<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Deploying: Vercel blocks commits it cannot attribute

Vercel hosts this project on a Hobby team. Hobby will not build a commit from
a **private** repository unless the commit's author resolves to the GitHub
login connected to the Vercel account that owns the project. A commit it
cannot attribute is refused:

> The deployment was blocked because the commit author did not have
> contributing access to the project on Vercel.

The failure is quiet in the worst way: GitHub shows the pull request merged,
`main` holds the change, and production carries on serving the previous
build. Nothing on GitHub says the site did not move. Check the site, not the
merge.

So author commits as the account owner, never as the container's default
`noreply@anthropic.com`:

    git config user.name  "Claude"
    git config user.email "$(git log -1 --format=%ae origin/main)"

That is necessary but is not on its own sufficient. In December 2026 a
correctly authored commit was still refused, with "Git author Afrinicky must
have access to the project on Vercel to create deployments" — which points at
the Vercel account's GitHub login connection, not at the commit. So if a
deployment is blocked despite correct authorship, it is a dashboard problem
and no further commit will clear it.

Worth knowing while reading that error: this repository belongs to a personal
GitHub account, not an organization, and Vercel's own documentation scopes
both restrictions to organizations — "You cannot deploy to a Hobby team from a
private repository in a GitHub organization" and "It does not apply to
collaborators on personal Git accounts".

Leave the `Co-Authored-By: Claude …` trailer alone. Vercel reads the author
field, not the trailers.
