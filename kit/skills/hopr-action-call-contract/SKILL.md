---
name: hopr-action-call-contract
description: "Define, serve, or consume the shared action-call@1 contract. Use when adding or changing an action, building a caller for the action endpoint, or checking that both sides agree with the contract. Read the REST server convention for file transfer and session bootstrap routes."
---

# Action call contract

## Request and scope

Send a same-origin `POST /api/v1/call` with the session cookie and an `application/json` body. The body is an object with an `action` string and an optional `arguments` object. Omit `arguments` to send no arguments. Use the exact contract name at the call site, such as `list_items`, in `snake_case`.

Set `X-Customer-Id` to the selected account ID as a decimal string. A project may name this header differently. Record its name in the server contract and set it in one shared transport. The server derives the user from the session and checks membership in the account selected by the header. Reject `customer_id`, `owner`, `role`, `roles`, and `user` in `arguments`. No handler takes identity or permission from those keys.

Read `csrftoken` at send time and send its value in `X-CSRFToken` on every method except `GET`, `HEAD`, and `OPTIONS`. Even query actions use `POST` and need the header. Bootstrap the cookie with `GET /api/v1/me`, as specified in the REST server convention.

## Dispatch and responses

Check the method and enforce CSRF before dispatch. Authenticate the session, check account scope, check the body and action name, and then check the account's permission. Validate the action's arguments only after those checks pass. Reject unknown keys and enforce the types and bounds in the contract before running the handler.

Explicitly list read-only actions as `query`, requiring read permission. Treat an action outside that list as a `mutation`, requiring write permission for the selected account. Do not infer permission from the name.

| Outcome | Response |
| :-- | :-- |
| Success | HTTP `200`, `{ "ok": true, "action": "<name>", "isError": false, "result": <value> }` |
| Expected action failure | HTTP `200`, `{ "ok": false, "action": "<name>", "isError": true, "result": { "error": "<code>" } }`. `result` may also contain `message` and `fields`. |
| Endpoint refusal | HTTP `4xx`, `{ "detail": "<sentence>" }` with optional `fields` or `code`, without the action envelope. |

The endpoint refuses a missing session with `401`, a missing or malformed account header with `400`, and an ungranted or nonexistent account with the same `403`. A malformed body or unknown action gives `400`. A failed CSRF check or insufficient write permission gives `403`. An unexpected server failure remains a server error instead of an expected action failure.

Use stable `snake_case` codes in `result.error`, such as `invalid_arguments` for field validation, `not_found` for a resource absent from the selected account, and action-specific codes recorded in the contract. Optional `message` is a human-readable sentence. Optional `fields` maps each field name or dotted path to an array of sentences, for example `{"item.name": ["Enter a name."]}`. Keep secrets, rejected values, stack traces, and other accounts' identifiers out of error text.

Use one caller transport for the route. On HTTP `200`, check the envelope and return only `result` for success. Surface a failure with its `result.error`, optional `message` and `fields`, and HTTP status. For an endpoint refusal, retain the HTTP status, `detail`, and any `code` and `fields`. If an intermediary supplies no usable JSON error body, fall back to a status-based error. An invalid success envelope is a response failure. Never cache or return a failure as data.

## Pagination, repeat submissions, and long work

- Paginate lists with an integer `limit` from 1 to 100 (default 20) and a nonnegative integer `offset` (default 0). A project may set an upper bound for `offset` and record it in the action's contract row. Return the page with its `limit`, `offset`, and `total` for the filtered collection before paging.
- For writes that need deduplication, declare a `request_id` UUID in the action's arguments. Generate it once per intent and reuse it when retrying that intent. The server deduplicates within the selected account even when calls overlap, and returns the original result for a repeat.
- For long work, return an operation ID promptly, then let the caller query its status using that ID. Canceling a client wait does not cancel the server's work.
- Send files through a REST route. Keep file bytes out of action JSON.

## Record and verify the contract

Put the contract at `.hora/contracts/<version>/<server>.md`. Use the server name from the spec, not the protocol ID. Document the shared header, request, response envelope, and refusals once, then add one row per action.

| action | kind | permission | arguments | result | errors |
| :-- | :-- | :-- | :-- | :-- | :-- |
| `list_items` | `query` | `read` | `limit` integer 1 to 100, default 20; `offset` integer 0 to 1000000, default 0 | `items` array of item summaries; `limit`, `offset`, `total` integers | `invalid_arguments`: a paging argument failed validation |

For each argument, record its name, type, whether it is required, and any default or bound. Describe the value inside `result`, including the fields of any named shape. List each action error code and its meaning, including `invalid_arguments` for validation. Leave endpoint refusals out of the action rows.

- The server check reads the contract file and compares the action registry, permissions, input and output shapes, and error codes with the rows. Derive permission cases from the registry. Check each action against all five forbidden keys. Verify that a reader cannot run a write, a refusal reaches no handler or state change, and another account's resource stays inaccessible.
- The caller check reads the same contract file and compares its literal action names, shapes, and mocks with the rows. Check a successful response, an action error with fields, and an HTTP refusal. An unknown action or missing mock must fail the check.

Each side checks its own implementation against the contract. Report a missing contract as a failure instead of skipping the check because the other repository is absent.
