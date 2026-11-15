# Architecture

Static Astro site. Content is edited in Sveltia CMS (git-based) today, and may come from a backend or a
database tomorrow. The architecture exists for one goal: **changing where content comes from touches
only `src/content/`**.

```
src/
  domain/              # entities, invariants, business rules; pure
  content/             # the only place that knows where content comes from
    collections.ts     # Astro collections; the loader picks the source
    sveltia/           # Sveltia file format → domain entities
    queries.ts         # the only content API pages and components use
  components/
  pages/
build/                 # build-time tooling (content directory, media, commit SHA)
```

## Single responsibility

Each layer has one reason to change:

| Layer                   | Changes when…                            |
| ----------------------- | ---------------------------------------- |
| `domain/`               | the business rules change                |
| `content/`              | the content source or its format changes |
| `pages/`, `components/` | the presentation changes                 |

If one change forces edits in two layers for the same reason, the boundary is in the wrong place: fix
the boundary, don't spread the change.

## Domain (`src/domain/`)

- Pure TypeScript and zod. Never imports Astro (`astro`, `astro:*`), Node APIs or any other layer.
- Models entities as the business understands them, not as a source stores them: `coordinates` is
  `{ lat, lng }`, not the `"lat, lng"` text the CMS saves.
- Holds the invariants (schemas) and the rules, as pure functions over plain data: sorting, filtering,
  grouping, referential integrity (a mural only references existing artists).
- Every rule is tested in `tests/domain/` with plain arrays; no mocks or fake repositories.

## Content (`src/content/`)

- The only layer that knows where content comes from.
- `collections.ts` defines the Astro collections. Swapping the source means swapping the loader
  (`glob` over the CMS files today; a custom or live loader for a backend or database tomorrow).
- `<source>/` (today `sveltia/`) describes that source's format and maps it into domain entities.
  Format schemas are strict: an unknown field means the source and the domain have drifted apart.
- `queries.ts` is thin: it reads collections and delegates every rule to the domain. No business logic
  lives here.
- Content that breaks a domain invariant fails the build.

## Pages and components

- Import content only from `content/queries.ts`, and rules or types from `domain/`. Never import
  `astro:content`, `content/collections.ts` or `content/<source>/`.
- Presentation only: sorting, filtering and grouping are domain functions, not inline code in a page.

## CMS contract

- `public/admin/config.yml` and the Sveltia format schemas in `content/sveltia/` must match field by
  field; `tests/cms-contract.test.ts` enforces it. Change both in the same commit.

## Adding an entity

1. `domain/<entity>.ts`: entity schema, rules, tests in `tests/domain/`.
2. `content/sveltia/<entity>.ts`: file format schema and mapping into the entity.
3. `content/collections.ts`: the collection, with its loader.
4. `content/queries.ts`: the queries pages need.
5. `public/admin/config.yml`: the CMS collection; `tests/cms-contract.test.ts` must pass.

## Enforcement

`tests/architecture.test.ts` checks the import directions above. Update it whenever a layer rule
changes, so it never drifts from this file.
