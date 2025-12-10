#!/bin/sh
# wait-for.sh - Wait for a service to be ready
# Usage: wait-for.sh host:port [timeout] [command]
# Example: wait-for.sh postgres:5432 30

set -e

host=$(printf "%s\n" "$1"|cut -d : -f 1)
port=$(printf "%s\n" "$1"|cut -d : -f 2)
timeout="${2:-30}"
command="${@:3}"

echo "Waiting for $host:$port to be ready..."

for i in $(seq 1 $timeout); do
  if nc -z "$host" "$port" >/dev/null 2>&1; then
    echo "$host:$port is ready!"
    if [ -n "$command" ]; then
      exec $command
    fi
    exit 0
  fi
  echo "Waiting for $host:$port... ($i/$timeout)"
  sleep 1
done

echo "Timeout waiting for $host:$port"
exit 1

