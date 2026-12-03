## Scaffolding work

- [x] The docker compose setup is messy. Running make infra-up starts up services sometimes, other times an error is shown. Needs to be investigated.
- [x] The conferencing system depends on some services running in docker, a server running (in development mode locally, and as a docker container in prod), and the client (needs to be run in development mode locally, and as a build served from the server's public folder in production). The startup/shutdown of the system should be easy in both prod and dev.

## Codebase imporovements

- [x] Create a shared package for rest API and websocket payload schemas. Consume them in the server and client

## Development work

- [x] The client needs to be redesigned to match google meet like UI/UX standards (landing + pre-join lobby, two-row call UI, expandable streams, icon control bar with tooltips, chat drawer)
- [ ] New features to add and bug fixes -
  - [x] Breakdown the "feed moderation" feature into two distinct features - (a) Moderate video feed, and (b) Moderate audio
  - [x] Add a "Kick user" moderation option for hosts
  - [x] Allow users to screenshot individual user feeds. Sceenshotting will be a inplemented on the client side
  - [!] Allow calls to be recorded. The setting can be enabled only by the host, and recording will be handled on the backend side
  - [x] Improve the UI of users "raising hand" and creating "reactions"
  - [!] Don't play message notification sounds when user is not in the call.
  - [x] Add UI indicication for when users talk, similar to Gmeet.
- [x] When NAT traversal is blocked, TURN routing should be done automatically
- [ ] At the end of the call, metrics should be shown of how the call went. This feature can be ignored until the webrtc test suite has been completed.

## Deployment

- [ ] Test application deployment in prod
