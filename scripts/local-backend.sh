#!/bin/sh
# Starts ONLY the local Amplify backend (Postgres, Data API, auth) in Docker.
#
# `aws amplifygen3 local run` in the project root would also start `npm run dev` on the
# host, and this project runs Node only in containers. A folder with no web app gets the
# backend alone, so this script builds one in .local-backend/ (gitignored) with the
# backend config and a copy of migrations/, and runs the stack from there.
#
# The site keeps running in its own container (`docker compose up`), which points at
# http://localhost:3001 with the local publishable key.
#
#   sh scripts/local-backend.sh          start, applying any new migration
#   cd .local-backend && aws amplifygen3 local stop      stop, keeping the data
set -eu
cd "$(dirname "$0")/.."

dir=.local-backend
mkdir -p "$dir/migrations"
rm -f "$dir"/migrations/*.sql
cp migrations/*.sql "$dir/migrations/"

# Keep in step with the root "backend" block of amplify.jsonc.
cat > "$dir/amplify.jsonc" <<'EOF'
{
  "name": "tonight-sky-stories",
  "backend": {
    "auth": {
      "appName": "Tonight Sky Stories",
      "emailAndPassword": { "enabled": true, "disableSignUp": true },
      "trustedOrigins": ["http://localhost:4321"]
    }
  }
}
EOF

cd "$dir"
exec aws amplifygen3 local run --port 3001 "$@"
