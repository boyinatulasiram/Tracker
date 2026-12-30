# After Rain
The private hosted planner uses the Sites sign-in gateway and Cloudflare D1. Use the same account on each device. Wait for Synced before closing. Open each original browser to migrate its local entries. Use Settings to restore JSON from standalone copies, which replaces the active planner. A conflicting field or list requires an explicit choice. Export before resolving if both versions are needed.

The client polls every six seconds while visible. Unsent edits persist in browser storage where available. The last 30 saved revisions are retained per account. Exports and browser storage are plain text. Use a private browser profile on a trusted device. A standalone HTML copy has no cloud sync.

## Development
With Node 24 run node build.mjs, node test.cjs and node server-test.mjs. The build embeds web assets in a Worker module. The server test uses an isolated in-memory SQLite database and simulated gateway headers. Deploy only behind a trusted authenticated Sites gateway which strips untrusted identity headers and supplies oai-authenticated-user-id. Attach D1 as DB and apply the ordered drizzle migrations. Never trust caller-provided identity headers on a public server.
