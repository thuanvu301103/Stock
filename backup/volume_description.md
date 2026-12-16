# Docker Compose Volumes

The following volumes are mounted by services in `docker-compose.yml`:

| Volume / host source | Container destination | Purpose | Container | Type |
|---|---|---|---|---|
| `postgres_data` | `/var/lib/postgresql/data` | Persist PostgreSQL database files | `postgres` | Named volume |
| `redis_data` | `/data` | Persist Redis data | `redis` | Named volume |
| `clickhouse_data` | `/var/lib/clickhouse` | Persist ClickHouse data | `clickhouse` | Named volume |
| `clickhouse_logs` | `/var/log/clickhouse-server` | Persist ClickHouse server logs | `clickhouse` | Named volume |
| `./n8n_data` | `/home/node/.n8n` | Persist n8n configuration and data | `n8n` | Bind mount |
| `./local_files` | `/data/files` | Share local files with n8n workflows | `n8n` | Bind mount |
| `./python_scripts` | `/data/py_scripts` | Make Python scripts available to n8n | `n8n` | Bind mount |
| `./requirements.txt` | `/data/requirements.txt` | Provide the Python dependency list; mounted read-only (`:ro`) | `n8n` | Read-only bind mount |

Relative host paths are resolved from the directory containing the Compose file. Named volumes are managed by Docker.

## Declared but not mounted

`n8n_data`, `local_files`, and `python_scripts` are also declared under the top-level `volumes:` section, but no service references them as named volumes. The n8n service instead mounts the corresponding host paths (`./n8n_data`, `./local_files`, and `./python_scripts`) as bind mounts.