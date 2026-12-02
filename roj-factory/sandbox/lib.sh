# shellcheck shell=bash
# Zajedničke funkcije za izolovano izvršavanje (koriste ih roj-exec i isolation-test.sh).
#
# Model izolacije:
#   roj-int-<id>  : interna Docker mreža BEZ izlaza na internet (--internal)
#   roj-egr-<id>  : obična mreža samo za gateway (izlaz ka modelu)
#   gateway       : na obe mreže; jedini zna endpoint i API ključ (fajl, read-only mount)
#   agent         : samo na roj-int; read-only root FS, bez capabilities, bez novih privilegija,
#                   ne-root korisnik, limit procesa/memorije/CPU, vidi SAMO /work (kopija sajta)
#   check         : isti image, --network none (build/test bez ikakve mreže)
ROJ_AGENT_IMAGE="${ROJ_AGENT_IMAGE:-node:22-bookworm-slim}"
ROJ_GATEWAY_IMAGE="${ROJ_GATEWAY_IMAGE:-node:22-bookworm-slim}"
ROJ_SANDBOX_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# zajednički hardening flagovi za agent i check kontejnere
roj_hardening=(--read-only --tmpfs /tmp:rw,nosuid,nodev,size=512m --tmpfs /home/agent:rw,nosuid,nodev,size=256m
  --cap-drop ALL --security-opt no-new-privileges --pids-limit 128 --memory 4g --memory-swap 4g --cpus 2
  -e HOME=/home/agent -e npm_config_cache=/tmp/npm-cache -e NO_UPDATE_NOTIFIER=1 -e ASTRO_TELEMETRY_DISABLED=1)

# Opcioni CA sertifikat (npr. korporativni TLS proxy). Dobijaju ga SAMO deps i gateway kontejner, nikad agent.
roj_ca_args() { [[ -n "${ROJ_EXTRA_CA:-}" && -r "$ROJ_EXTRA_CA" ]] && printf '%s\n' -v "$ROJ_EXTRA_CA:/etc/roj-extra-ca.pem:ro" -e NODE_EXTRA_CA_CERTS=/etc/roj-extra-ca.pem; }

roj_uid() { if [[ "$(id -u)" == 0 ]]; then echo "1000:1000"; else echo "$(id -u):$(id -g)"; fi; }

roj_net_up() { # $1 = run id
  docker network create --internal "roj-int-$1" >/dev/null
  docker network create "roj-egr-$1" >/dev/null
}

roj_gateway_up() { # $1 run id, $2 key file (može biti prazan), $3 log dir; env: UPSTREAM_BASE_URL UPSTREAM_MODEL
  local id="$1" keyfile="$2" logdir="$3" keymount=()
  [[ -n "$keyfile" ]] && keymount=(-v "$keyfile:/run/secrets/upstream_key:ro")
  docker run -d --name "roj-gw-$id" --network "roj-egr-$id" --add-host host.docker.internal:host-gateway --read-only --cap-drop ALL \
    --security-opt no-new-privileges --pids-limit 64 --memory 256m --user "$(roj_uid)" \
    -e UPSTREAM_BASE_URL -e UPSTREAM_MODEL -e UPSTREAM_EXTRA_BODY -e MAX_TOKENS_PER_RUN -e NODE_USE_ENV_PROXY \
    -e HTTPS_PROXY="${ROJ_GATEWAY_HTTPS_PROXY:-}" $(roj_ca_args) \
    "${keymount[@]}" -v "$ROJ_SANDBOX_DIR/gateway/server.mjs:/app/server.mjs:ro" -v "$logdir:/logs" \
    "$ROJ_GATEWAY_IMAGE" node /app/server.mjs >/dev/null
  docker network connect --alias gateway "roj-int-$id" "roj-gw-$id"
  for _ in $(seq 1 30); do docker exec "roj-gw-$id" node -e 'fetch("http://127.0.0.1:8080/healthz").then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))' 2>/dev/null && return 0; sleep 0.5; done
  echo "gateway se nije podigao" >&2; docker logs "roj-gw-$id" >&2; return 1
}

roj_agent_run() { # $1 run id, $2 work dir, ostalo = komanda; ROJ_TIMEOUT_SEC (podrazumevano 1800)
  local id="$1" work="$2" cid rc; shift 2
  cid="$(docker run -d --name "roj-agent-$id" --network "roj-int-$id" --user "$(roj_uid)" "${roj_hardening[@]}" \
    -v "$work:/work:rw" -w /work "${ROJ_AGENT_EXTRA_ARGS[@]}" "$ROJ_AGENT_IMAGE" "$@")"
  rc="$(timeout "${ROJ_TIMEOUT_SEC:-1800}" docker wait "$cid")" || rc=124   # istek vremena -> kontejner se ubija
  docker logs "$cid" 2>&1; docker rm -f "$cid" >/dev/null 2>&1
  return "$rc"
}

roj_check_run() { # $1 work dir, $2 komanda (bash -c) – bez ikakve mreže
  docker run --rm --network none --user "$(roj_uid)" "${roj_hardening[@]}" -v "$1:/work:rw" -w /work \
    "$ROJ_AGENT_IMAGE" bash -c "$2"
}

roj_deps_run() { # $1 work dir – npm ci iz zaključanog package-lock (agent ga ne sme menjati); samo npm registry
  docker run --rm --user "$(roj_uid)" "${roj_hardening[@]}" --pids-limit 512 $(roj_ca_args) -v "$1:/work:rw" -w /work \
    "$ROJ_AGENT_IMAGE" npm ci --no-audit --no-fund --loglevel=error
}

roj_cleanup() { # $1 run id
  docker rm -f "roj-agent-$1" "roj-gw-$1" >/dev/null 2>&1 || true
  docker network rm "roj-int-$1" "roj-egr-$1" >/dev/null 2>&1 || true
}
ROJ_AGENT_EXTRA_ARGS=()
