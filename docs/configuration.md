# Configuring a collection

A starter contract for a reading list follows. Store it as `democapsule.json` next to index.html. Use synthetic values only. Changes to the contract select a fresh database.

```json
{
  "seed": 77,
  "resources": {
    "/api/books": {
      "count": 6,
      "fields": {
        "id": { "type": "integer" },
        "title": { "type": "string" },
        "status": { "type": "string", "choices": ["new", "read"] },
        "pages": { "type": "integer", "optional": true }
      }
    }
  },
  "scenarios": {
    "Shelf": { "/api/books": [{"id": 1, "title": "North", "status": "new"}] },
    "Generated": {},
    "Empty": {}
  },
  "responses": {
    "POST /api/recommend": { "status": 202, "body": {"queued": true} }
  }
}
```

The first state loads initially. Missing collections use seeded generation, except under the reserved name Empty. Scenario changes and Reset replace local tables and reload. Role, delay and forced error controls reset on navigation. Viewer rejects writes with 403. The forced outage returns 503. Latency options are 0, 400 and 1500 ms.

| Request | Behavior |
| --- | --- |
| GET /api/books | JSON array, X-Total-Count header before pagination |
| GET /api/books?status=new&q=north&sort=title&order=desc&page=1&limit=5 | Exact field match, case-insensitive substring search, numeric-aware string sorting and one-based page |
| POST /api/books | JSON object in, record with generated id out, status 201 |
| GET /api/books/1 | Single record or 404 |
| PATCH /api/books/1 | Merge fields and validate |
| PUT /api/books/1 | Replace fields and preserve id |
| DELETE /api/books/1 | Remove and return 204 |

Fields support string, integer, number and boolean. Use URL-safe string ids or positive safe integers. String choices are exact. Generated ids follow the largest numeric id and may be reused after deletion. Use `allow` on a resource to restrict operations to any subset of `list, read, create, update, replace, delete`. Validation rejects unknown fields. Explicit responses take precedence over CRUD and match an exact method and pathname. They have no side effects. Add a dedicated handler in core and a test for complex state changes.

## Import

```sh
npx democapsule init --openapi openapi.yaml
npx democapsule init --openapi openapi.yaml --write
```

OpenAPI 3 JSON or YAML must declare the full same-origin path, such as /api/books. Collection discovery reads application/json array responses at GET 200, item GET 200 or the collection POST body. Item routes must use /{id}. The importer follows direct local components/schemas, responses and requestBodies references. It imports scalar types, required names and string enums into one shared schema. Review the diff for skipped paths and manually reconcile request and response differences. It ignores servers, examples, formats, min/max, security rules and unsupported verbs. Remote refs, nested models, composite schemas, parameterized parent paths and envelopes are outside v0.1.

## Verification

A temporary server serves the exact files to a fresh Chromium profile. The verifier checks a blocked unknown request and the configured states. For each enabled list without a custom override it compares data after reload. Where create is enabled too, it inserts a generated row, reloads and resets before repeating the comparison. It reports page errors, CSP violations, blocked external API attempts, network destinations and unexpected server requests. Add Playwright tests for interactions specific to your app. See [the examples](../tests/e2e.mjs).
