all: up

# starts mongo, server and client in the background (installs node_modules first if needed)
up: server/.env
	docker compose up -d
	@echo "\n  Hypertube → http://localhost:5173   (logs: make logs)\n"

# stops the containers, keeps the volumes (database, movies, node_modules)
down:
	docker compose down

logs:
	docker compose logs -f server client

# stops everything and deletes the volumes: empty database, no movies, node_modules reinstalled next time
clean:
	docker compose down -v

re: clean up

# no server/.env yet: say what to do instead of letting the server crash on missing variables
server/.env:
	@echo "server/.env is missing: run  cp server/.env.example server/.env  and fill in the secrets" && exit 1

.PHONY: all up down logs clean re
