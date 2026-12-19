# FeeFlow backend

This Next.js application hosts the shared backend and will host the student portal. The project requirements are in [PRD.md](../PRD.md), [architecture.md](../architecture.md), and [plan.md](../plan.md).

## Local development

Use Node.js 24, npm, and a MongoDB replica set. For a disposable local replica set, run MongoDB bound to loopback with an empty data directory and initialize it from a second terminal.

```sh
mkdir -p /tmp/feeflow-dev-mongo
mongod --dbpath /tmp/feeflow-dev-mongo --bind_ip 127.0.0.1 --port 27018 --replSet feeflow
```

```sh
mongosh 'mongodb://127.0.0.1:27018/?directConnection=true' --eval 'rs.initiate({_id:"feeflow",members:[{_id:0,host:"127.0.0.1:27018"}]})'
```

From `server/`, run `npm ci`. Copy `.env.example` to `.env.local` if it does not already exist, or add the missing settings to the existing file. Set `MONGODB_URI` to the replica-set URI with an explicit database name. Set `FEEFLOW_DEPLOYMENT_ID` and `FEEFLOW_INSTITUTION_ID` to stable identifiers before the first migration.

```sh
npm run db:migrate
npm run dev
curl -i http://localhost:3000/api/deployment/info
```

The migration creates the validated settings collection and its unique key, then records the deployment identity with a majority-committed write. Repeating the migration preserves the identity. Run migrations with an operator credential that has schema and index privileges. Keep the runtime credential and MongoDB URI on the backend.

`GET /api/deployment/info` returns `apiVersion`, `deploymentId`, and `institutionId` after a successful database read and identity match. An unprovisioned, unavailable, or mismatched database returns a generic 503. Both responses use `Cache-Control: no-store`. Staff authentication and device enrollment are separate gates for future Android setup.

## Checks

```sh
npm test
npm run lint
npm run typecheck
npm run build
MONGODB_TEST_URI='mongodb://127.0.0.1:27018/?replicaSet=feeflow' npm run test:integration
```

Use a disposable test replica set. The integration suite creates and drops randomly named fixture databases and verifies transaction commit and rollback, settings validation, uniqueness, and identity matching. The unit suite covers Karachi business dates, monthly billing anchors, and exact paisa proration.
