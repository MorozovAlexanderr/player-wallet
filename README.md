# Player wallet

NestJS, PostgreSQL, Drizzle ORM, Next.js (App Router).

## Running

```bash
docker compose up --build
```

- Web UI: http://localhost:8080
- API: http://localhost:4000

Migrations are applied when the API starts. Use `WEB_PORT` and `API_PORT` to change the ports.

Integration tests against a separate Postgres:

```bash
docker compose run --build --rm test
```

Load test against a separate API and Postgres, takes about a minute:

```bash
docker compose run --build --rm load
docker compose --profile load rm -sfv load-api load-db
```

## API

| Request | Purpose |
| --- | --- |
| `POST /players` | Create a player with the first balance: `{ "currency": "EUR" }` |
| `POST /players/:id/transactions` | Execute an operation, requires the `Idempotency-Key` header |
| `GET /players/:id/balance` | Balances by currency: `[{ "currency": "EUR", "balance": 1050 }]` |
| `GET /players/:id/transactions?type=&currency=&cursor=&limit=` | History, newest first |
| `GET /reconciliation` | Compare balances with the ledger |
| `WS /balance-updates?playerId=` | New balance after every operation: `{ "currency", "balance", "transactionId" }` |

Operation bodies (amounts are integer cents):

```json
{ "type": "deposit", "currency": "EUR", "amount": 1050 }
{ "type": "withdraw", "currency": "EUR", "amount": 1050 }
{ "type": "bet", "currency": "EUR", "amount": 1050 }
{ "type": "win", "amount": 2000, "betId": 3 }
{ "type": "rollback", "betId": 3 }
```

`betId` is the `id` returned for the bet. A win and a rollback use the currency of the bet. Errors have the shape `{ "code", "message" }`:

| Code | HTTP | When |
| --- | --- | --- |
| `VALIDATION_FAILED`, `INVALID_IDEMPOTENCY_KEY` | 400 | Malformed request or missing key |
| `PLAYER_NOT_FOUND`, `BET_NOT_FOUND` | 404 | No such player or bet |
| `IDEMPOTENCY_CONFLICT` | 409 | The key was already used with a different body |
| `BET_ALREADY_SETTLED` | 409 | The bet has already been won or rolled back |
| `INSUFFICIENT_FUNDS` | 422 | Not enough money |

Other client errors use the HTTP status name as the code, for example `BAD_REQUEST` for malformed JSON.

## Design decisions

**One operation is one database transaction.** `TransactionsService.execute` locks the player row (`SELECT … FOR UPDATE`), checks the idempotency key, calculates the new balance, updates it and appends a ledger entry. Operations of one player run one after another, operations of different players run in parallel. Bets of one player often arrive at the same time. Optimistic locking or `SERIALIZABLE` would require retrying such transactions, while a row lock simply queues them.

**Idempotency.** A key is unique per player. The ledger entry stores the original request body. A repeat with the same body returns the same entry with the same 201 status, a different body returns 409. There is no separate table for keys: the key and the money movement are saved by a single insert and cannot diverge.

**Rejected operations do not consume the key.** No money moved, so there is nothing to duplicate. A repeat with the same key is evaluated again and may succeed if the balance has been topped up in the meantime.

**Money.** Integer minor units: `bigint` in the database, an integer `number` in code and JSON. An operation is limited to 1,000,000.00 and a balance to `Number.MAX_SAFE_INTEGER` (enforced by a `CHECK`), so precision is never lost.

**Ledger.** Amounts are signed, so a balance equals `SUM(amount)` of the player's entries in that currency. A database trigger forbids `UPDATE`, `DELETE` and `TRUNCATE`. The balance is also stored separately to avoid summing the ledger on every read. `GET /reconciliation` returns the balances for which these two numbers differ.

**Currencies.** A player has one balance per currency, and money is never converted between them. A balance in a new currency is opened by the first deposit. A deposit, withdrawal or bet must name its currency: a default could move the wrong money unnoticed. The lock stays on the player rather than on a balance, because an idempotency key is unique per player, not per currency.

**Invariants are duplicated in the database.** Constraints protect the non-negative balance, the unique key and the single settlement of a bet in case of a bug in the code.

**Pagination.** The cursor is the `id` of the last entry on the page. New operations do not shift pages that are already loaded.

**Client.** A key is generated on submit and lives until the server gives a definite answer. A double click and a retry after a network error are sent with the same key. After a success, a rejection by the server or a change in the form, a new key is used.

**Balance updates.** A new balance is sent over WebSocket after the database transaction commits, so clients never see a balance that was rolled back. Repeated and rejected operations send nothing. Messages can arrive out of order, so the client ignores a `transactionId` older than the last one in the same currency. After a reconnect the client reloads the balance and history, which covers the messages it missed.

### Rollback behaviour

A bet can be settled once: by a win or by a rollback.

| Situation | Result |
| --- | --- |
| Open bet | 201, the bet amount is refunded |
| Repeat with the same key | 201, the original result |
| Already rolled back, new key | 409 `BET_ALREADY_SETTLED` |
| Already won | 409 `BET_ALREADY_SETTLED` |
| Unknown bet, another player's bet, or not a bet | 404 `BET_NOT_FOUND` |

A win for a rolled back bet is also rejected with 409.

### Why Drizzle

Locks, constraints and precise SQL matter most here. Drizzle has `FOR UPDATE` and `CHECK` in its regular API, stays close to SQL and infers types from the schema, including how `bigint` is converted. TypeORM and Prisma 8 support locks and checks as well and would also work: this is a preference, not a requirement.

## Load test

k6 keeps 50 virtual users busy for 20 seconds per scenario. Each user places a bet and then wins the same amount, without pauses. Results on an Apple M1 Pro with Docker Desktop, where k6, one API process and Postgres share the machine:

| Scenario | Operations/s | Median | p95 | p99 | Max |
| --- | --- | --- | --- | --- | --- |
| 200 players | 1398 | 35 ms | 45 ms | 54 ms | 90 ms |
| One player | 780 | 63 ms | 77 ms | 89 ms | 110 ms |

Throughput of another run differed by about 5%. Every operation was accepted, all balances returned to the initial amount and the reconciliation found no discrepancies.

- With many players the limit is the API: its single Node.js process uses a full CPU core.
- With one player the limit is the row lock: operations run strictly one after another.
- A very active player slows down the others. Operations waiting for the lock occupy all 10 connections of the pool, so with 50 parallel requests for one player the median for other players grew from 3 to 54 ms. With a pool of 70 connections it stayed at 4 ms. In production I would limit the number of parallel operations per player before they take a connection: a larger pool only moves the threshold.

## Trade-offs

- A bet can have only one win. Free spins and bonus rounds would need a separate round entity.
- Locking the player limits the throughput of a single player (see the load test), but keeps the logic simple and free of transaction retries.
- The migration to several currencies fills the new `currency` column of existing ledger entries, so it disables the append-only trigger for that one update.
- API types are described in both the backend and the frontend: a shared package would be excessive for this scope.
- Balance updates are kept in the memory of one API process. Several instances would need a shared channel such as Postgres `LISTEN/NOTIFY` or Redis.
- Every balance update reloads the loaded pages of the history, because filters and pagination are applied on the server.
- The home page remembers the last five opened players in `localStorage`. The API has no endpoint that lists players, so the list differs between browsers.

## What I would do differently in production

- Signed provider requests and player authentication, with a separate API for each.
- Referencing bets by the provider's external id. A rollback of an unknown bet would be remembered so that a late bet is not accepted.
- Double-entry bookkeeping with player, provider and payment system accounts.
- Withdrawals with statuses, confirmed by the payment system.
- Scheduled reconciliation with alerts instead of a full scan on request.
- Migrations as a separate deployment step, structured logs, metrics and rate limits.

## What is not done

- There is no authentication: `GET /reconciliation`, balance updates and all operations are open.
- An unconfirmed key is lost when the page is reloaded, so the history has to be checked before retrying.
- The WebSocket has no heartbeat: if a connection is lost silently, the balance is refreshed only when the tab is refocused.
- The frontend has no automated tests.
