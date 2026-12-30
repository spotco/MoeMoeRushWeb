#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
echo "Serving Moe Moe Rush HTML5 on http://127.0.0.1:8106"
exec python3 -m http.server 8106 --bind 127.0.0.1
