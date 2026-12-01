## Scaffolding work

- [ ] The docker compose setup is messy. Running make infra-up starts up services sometimes, other times an error is shown. Needs to be investigated.
- [ ] The conferencing system depends on some services running in docker, a server running (in development mode locally, and as a docker container in prod), and the client (needs to be run in development mode locally, and as a build served from the server's public folder in production). The startup/shutdown of the system should be easy in both prod and dev.

## Codebase imporovements

- [ ] Create a shared package for rest API and websocket payload schemas. Consume them in the server and client
- [ ] Improve docker services setup codebase. Currently we have a docker compose, but environment variables laoding for dev, staging and production is messy. Fix the makefile in the processs
- [ ] ...

## Development work

- [ ] The client needs to be redesigned to match google meet like UI/UX standards
- [ ] Some call features such as screensots, talking ui indicators, etc need to be made fucntional. They are non-functioning now
- [ ] When NAT traversal is blocked, TURN routing should be done automatically
- [ ] At the end of the call, metrics should be shown of how the call went. This feature can be ignored until the webrtc test suite has been completed.
