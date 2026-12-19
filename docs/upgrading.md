# Upgrading and migrations

Each breaking release ships a migration beside it. From a consumer project:

```bash
npx @orc-tools/orc-design-system@latest upgrade --dry-run   # show what would change
npx @orc-tools/orc-design-system@latest upgrade             # bump, install, migrate
```

`upgrade` moves the dependency to the version of the CLI you ran, installs with
whichever package manager the lockfile names, then applies the migrations. Use
`migrate` instead when the dependency is already at the target version and you
only want the codemods.

Pin the CLI with `@latest` (or `@5.0.0`): a bare `npx` resolves the copy already
in `node_modules`, which neither knows about the new version nor ships its
migration.

Mechanical changes are applied; anything that is a design decision is reported
for you to settle. A new breaking release needs a matching
`migrations/<version>-<slug>.mjs`.

## Multi-project rollout

To move multiple local consumers at once, create a local gitignored
`consumers.json` (an array of relative paths, e.g. `["../my-app"]`) and run
from this repo:

```bash
bun run rollout --dry-run     # per-project report, no writes
bun run rollout               # branch, bump, migrate, build, test, commit
bun run rollout --pr          # ...and push + open PRs
```

Projects with uncommitted changes are skipped, a failed build stops that project
only, and nothing is pushed without `--pr`.
