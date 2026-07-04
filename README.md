# Reliability Playground

Interactive learning platform for backend reliability, distributed systems, and production architecture.

Break systems intentionally. Observe failures in real time. Enable reliability patterns. Compare before and after. See why they work.

Companion to the [Beyond CRUD series on billyokeyo.dev](https://billyokeyo.dev).

## Stack

| Layer | Technologies |
|---|---|
| **Frontend** | Next.js 16 (App Router), TypeScript, Tailwind CSS v4, React Flow, Zustand, Recharts, Framer Motion, next-themes |
| **Backend** | ASP.NET Core (.NET 10), Clean Architecture, CQRS (MediatR), EF Core, SQLite, SignalR |

## Getting started

### Prerequisites

- [.NET 10 SDK](https://dotnet.microsoft.com/download)
- [Node.js 20+](https://nodejs.org/)

### Backend

```bash
cd backend/src/ReliabilityPlayground.Api
dotnet run
```

API: `http://localhost:5288`

Endpoints include `/api/labs`, `/api/roadmap`, `/api/progress`, `/api/challenges`, `/api/simulations`, and SignalR at `/hubs/simulation`.

### Frontend

```bash
cd frontend
npm install
npm run dev
```

App: `http://localhost:3000`

### Production build

```bash
cd frontend && npm run build && npm start
cd backend/src/ReliabilityPlayground.Api && dotnet publish -c Release
```

## Project structure

```
ReliabilityPlayground/
├── backend/src/
│   ├── ReliabilityPlayground.Api/          # REST + SignalR host
│   ├── ReliabilityPlayground.Application/  # CQRS handlers, DTOs
│   ├── ReliabilityPlayground.Domain/       # Entities, enums
│   └── ReliabilityPlayground.Infrastructure/ # EF Core, lab catalog
└── frontend/src/
    ├── app/                    # Pages (dashboard, labs, explorer, challenges)
    ├── labs/                   # Lab plugins (one file per lab)
    ├── components/lab/         # Lab UI (canvas, guided flow, comparison, quiz)
    ├── components/explorer/    # Architecture Explorer
    ├── stores/                 # Zustand (simulation + explorer)
    └── lib/                    # Blog links, progress, explorer simulator
```

## Features

### Dashboard

Learning roadmap, lab catalog, completion progress (localStorage), and links to related articles on [billyokeyo.dev](https://billyokeyo.dev).

### Interactive labs (9)

Each lab is a self-contained plugin implementing `LabPlugin`:

| Lab | Topic |
|---|---|
| Idempotency | Duplicate request handling |
| Race Conditions | Concurrent inventory updates |
| Database Transactions | ACID and rollback |
| Isolation Levels | Dirty reads and anomalies |
| Distributed Locks | Multi-server job coordination |
| Outbox Pattern | Reliable event publishing |
| Saga Pattern | Distributed compensation |
| CQRS | Read/write model separation |
| Event-Driven Architecture | Decoupled services |

**Lab experience**

- Guided step wizard (read → run → quiz → enable pattern → compare)
- React Flow architecture canvas with animated packets
- Failure injection, pattern toggles, sandbox parameters
- Before/after comparison panel, quiz checkpoints
- Production scenario cards with blog links
- Optional backend sync via **Real Mode** toggle

**Adding a lab:** create `frontend/src/labs/my-lab.ts`, implement `LabPlugin`, register in `registry.ts`.

### Architecture Explorer

Build custom system topologies and simulate traffic:

- Drag-and-drop components (API, DB, Redis, Kafka, workers, etc.)
- Templates: Basic API+DB, Order+Outbox+Kafka, Saga, API+Redis+DB
- Guided challenges (Kafka outage, saga failure, cache stampede, …)
- Failure injection (click to select, double-click to kill nodes)
- Pattern toggles: Outbox, Circuit Breaker, Idempotency, Distributed Lock, Retry Policy
- Live traffic simulation with logs, insights, and links to related labs
- Save/load architectures (localStorage), export/import JSON
- Resizable simulation log panel

### Challenge Mode

Production incident scenarios — pick the right reliability pattern, then open the matching lab to simulate why.

## Architecture notes

### Plugin-based labs

Labs do not require changes to routing or layout. The simulation store delegates to the active plugin for nodes, edges, actions, guided steps, quizzes, and comparison metrics.

### Backend (Clean Architecture)

```
Domain → Application → Infrastructure → Api
```

Lab metadata lives in `LabCatalog.cs`. Progress and simulation sessions persist via EF Core (SQLite by default; PostgreSQL-ready via configuration).

### Progress

Lab completion and attempt counts are stored in `localStorage` by default. Enable **Backend Sync** in a lab to optionally sync sessions to the ASP.NET API when it is running.

## Roadmap (planned labs)

Topics listed on the dashboard but not yet implemented include Retry Policies, Circuit Breakers, Rate Limiting, Kafka, RabbitMQ, Dead Letter Queue, Load Balancing, Read Replicas, Sharding, and Caching.

## License

MIT
