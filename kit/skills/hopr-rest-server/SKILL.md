---
name: hopr-rest-server
description: "Define, serve, or consume the project's own rest@1 routes. Use when changing a route contract, including health, file transfer, or session routes, or checking that the server and callers agree. Outbound calls to external services follow the REST client convention."
---

# REST server

## Define the HTTP contract

Document the method, path, request fields and media type, caller permissions, and response statuses and bodies at `.hora/contracts/<version>/<server>.md`. Name the file after the server in the spec. A caller reads the contract for that server before constructing requests or parsing responses.

Let HTTP status distinguish success from failure. Use the JSON shape the server contract specifies. One contract may declare a `{content, error}` envelope with `content` for success and `error` for failure, for example `error: {message}`. When REST routes sit beside `action-call@1`, return the contract's success value as plain JSON and route errors as `{"detail": "<sentence>"}` with optional `fields` and `code`. `fields` maps a field name or dotted path to an array of messages. `code` is a stable machine-readable string. No REST route uses the action response envelope. Document any file body or no-body response so the caller knows when to skip JSON parsing.

Use `400` for invalid input, `401` for no valid session, `403` for insufficient permission, `404` for an absent resource, `405` for an unsupported method, `413` for an oversized upload, and `429` for a request a rate limit refuses. Send `Retry-After` with `429`, giving the seconds to wait. Scope lookups to the authorized account so another account's resource looks absent. Give missing or malformed account headers `400`, and give an inaccessible or nonexistent account the same `403`. Keep secrets, traces, and other accounts' data out of response bodies.

Start versioned routes under `/v1/` within the API base path, for example `/api/v1/`. Move breaking changes to a new path such as `/api/v2/`. Serve the previous version until its callers have migrated. When an action endpoint is present, use actions for ordinary screen reads and writes and keep REST routes for cases such as session bootstrap, file transfer, health checks, and contracted callbacks.

## Authorize before work

Keep the public routes in an explicit list. On other routes, authenticate the caller before doing work, resolve account scope from the contract's account header when needed, and check permission before validating input and running the operation. For same-origin session routes, use the same session and CSRF rules as the action endpoint. The caller sends `X-CSRFToken` from the `csrftoken` cookie on every method except `GET`, `HEAD`, and `OPTIONS`. This applies to multipart uploads too. Use `Secure` cookies in production and keep the CSRF cookie readable by the caller. A machine callback authenticates independently of browser cookies, for example with a verified request signature. Do not allow state changes on `GET`.

## Transfer files

Use `multipart/form-data` for uploads. Declare the part names, allowed types, file count, size limits, and response in the route contract. Let the caller's multipart encoder set `Content-Type` with its boundary. Enforce bounds while receiving the request, and reject disallowed types before processing or storing the file. Use a file response for downloads and declare its media type and disposition in the contract.

## Expose health and session routes

- Serve a public `GET` health check without an account header. Document its path and response in the contract. In an API beside `action-call@1`, use `GET /api/healthz` and return `200` with `{"ok": true}` when healthy. If the check can detect that the API is unavailable, return `503`. Expose no version, dependency details, or account data.
- In a same-origin session API beside `action-call@1`, `GET /api/v1/me` needs no account header. With a valid session, return `200` with the shape below. Return only accounts the caller may use, ordered by name. Without a valid session, return `401` with `{"detail": "Sign in to continue."}`. Set the `csrftoken` cookie on both responses so a signed-out caller can obtain the token before its first `POST`.

```json
{
  "user": { "id": 1, "username": "reader", "email": "reader@example.com" },
  "customers": [{ "id": 7, "name": "Example", "can_write": false }]
}
```

In the same session API, expose these routes beside `me`.

- `POST /api/v1/login` is public and still requires a valid CSRF token. The caller can obtain the token from `GET /api/v1/me` before signing in. On success, start the session, rotate the CSRF token, and return `200` with the same body as `me`. The caller reads the new cookie value before sending its next request that needs CSRF protection. Where the server limits failed sign-ins, it refuses an attempt over the limit with `429` and `Retry-After` before checking the password, starts no session, and answers alike whether the username exists.
- `POST /api/v1/logout` requires a valid session and CSRF token. End the session and return the response declared in the server contract.

## Verify the route

- The server check reads the contract file and checks success and refusal bodies, statuses, and field errors. Check that a missing session, insufficient permission, missing CSRF token, or invalid upload is refused without doing the work or changing state. Verify that the health check needs no credentials and that both `me` responses set the CSRF cookie. Check that login without a valid CSRF token establishes no session, the pre-login token fails after sign-in, an attempt over a sign-in limit answers `429` with `Retry-After` and starts no session, and logout ends the session. With the limit already reached, send a valid CSRF token and the right password, and check that the password check runs zero times. Repeat with an unknown username at the same limit state and time, and check that the status, body and `Retry-After` match. When changing a version, test the previous route against its unchanged contract.
- The caller check reads the same contract file and compares the response types and test mocks for the routes it calls with the documented responses. Fail if a field is renamed in the contract but the caller's type or mock still uses the old name. A missing contract or mock fails the check.
