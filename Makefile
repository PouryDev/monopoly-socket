.PHONY: build run clean

# Build the Docker image
build:
	docker-compose build

# Run the application locally
run:
	docker-compose up

# Run in detached mode
run-detached:
	docker-compose up -d

# Stop the application
stop:
	docker-compose down

# Clean up containers and volumes
clean:
	docker-compose down -v --remove-orphans
	docker system prune -f

# Show logs
logs:
	docker-compose logs -f

# Restart services
restart:
	docker-compose restart 