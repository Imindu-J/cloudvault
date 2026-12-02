# CloudVault

CloudVault is a browser-based personal file drive. Users can register, sign in, upload and download files, and organize them in nested folders. The drive also supports searching the current folder, pinning folders to Quick access, and viewing total storage usage.

The frontend uses React, TypeScript, and Vite. The backend uses Java 21, Spring Boot, Spring Security, and Flyway. PostgreSQL stores accounts and file metadata, while the backend stores uploaded bytes on its local filesystem.

## Run locally

### Prerequisites

- JDK 21 available on `PATH` or through `JAVA_HOME`. The repository includes Maven wrappers for Windows and Unix.
- Node.js with npm. The locked Vite and ESLint dependencies support Node.js 20.19 or later within the 20.x line, 22.13 or later within the 22.x line, and 24 or later.
- A reachable PostgreSQL server and an application login that can create tables in an empty database for Flyway.

For a fresh PostgreSQL instance, an administrator can run the following in `psql`. The password command prompts for the application password.

```sql
CREATE ROLE cloudvault_app LOGIN;
\password cloudvault_app
CREATE DATABASE cloudvault OWNER cloudvault_app;
```

### Start the backend

Run these commands from the repository root in PowerShell.

```powershell
Set-Location backend
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
```

Set these values in `backend/.env` using your database host, login, and password. The example below assumes PostgreSQL is running on the same machine.

```properties
DB_URL=jdbc:postgresql://127.0.0.1:5432/cloudvault
DB_USERNAME=cloudvault_app
DB_PASSWORD=replace_with_your_password
```

From `backend/`, start Spring Boot. Flyway creates the schema on first startup.

```powershell
.\mvnw.cmd spring-boot:run
```

On macOS or Linux, use `cp -n .env.example .env` and `./mvnw spring-boot:run` from the same directory.

The backend listens on `http://127.0.0.1:8080`. Its default upload directory is `${user.home}/projects/cloudvault/cloudvault-storage`. To choose another directory, set `cloudvault.storage.location` in the same `.env` file. Use forward slashes in Windows paths.

### Start the frontend

Open a second terminal at the repository root and start Vite.

```sh
cd frontend
npm ci
npm run dev
```

Open `http://localhost:5137`, or use the local URL printed by Vite if the port is occupied. Vite proxies `/api` requests to the backend. Create an account with a password of 12–72 characters, then sign in. Create a folder, upload a small nonempty file, and download it to check the full path through the app.

## Build and test

| Directory | Command | Result |
| --- | --- | --- |
| `frontend/` | `npm run lint` | Runs ESLint. |
| `frontend/` | `npm run build` | Type-checks and builds static assets into `frontend/dist/`. |
| `backend/` | `.\mvnw.cmd test` | Loads the Spring application context using the configured PostgreSQL database and storage path. Use a disposable database and storage directory. |
| `backend/` | `.\mvnw.cmd package` | Runs the tests and builds an executable JAR under `backend/target/`. |

Use `./mvnw` for the corresponding Maven commands on macOS or Linux.

## Project documentation

- [Architecture](architecture.md) covers components, data ownership, storage behavior, and API routes.
- [Runbook](runbook.md) covers health checks, troubleshooting, backup, and restore.
