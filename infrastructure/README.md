# Infrastructure

`docker compose up --build` starts PostgreSQL, the API and the web app on http://localhost:3000.

**Tested on 2026-12-23:** both images were built and the three containers started healthy, with the web app serving pages from PostgreSQL 17. The build machine sits behind a proxy with its own certificate, so the test used copies of the two Dockerfiles with that certificate added, and other host ports. The files here are otherwise the same, but the exact command above was not run.

This is a local setup, not a production one. For production you also need:

- TLS and `ATLAS_COOKIE_SECURE=true`
- a strong `ATLAS_SESSION_SECRET` and database password
- managed PostgreSQL with backups
- a shared store for rate limits if you run more than one API process
- log collection
