# CloudVault runbook

Use this runbook to operate a local CloudVault instance with a Vite frontend, a Spring Boot backend, PostgreSQL, and a local upload directory. See the [README](README.md#run-locally) for first-time setup.

## Start and stop

1. Start PostgreSQL and confirm that the database configured in `backend/.env` is reachable.
2. From `backend/`, run `.\mvnw.cmd spring-boot:run` in PowerShell or `./mvnw spring-boot:run` on macOS or Linux. Keep the terminal open for startup, migration, and request errors.
3. From `frontend/`, run `npm run dev` in a second terminal. Use the URL printed by Vite.
4. To stop the instance, press **Ctrl+C** in the frontend and backend terminals. Leave PostgreSQL running if other applications use it.

Start the backend from `backend/` so Spring loads the expected `.env`. Record the active database host, database name, and absolute upload directory before changing configuration or restoring data. The upload directory comes from `cloudvault.storage.location` and defaults to `${user.home}/projects/cloudvault/cloudvault-storage`.

## Verify service health

Run these checks from PowerShell while both processes are up. Substitute the actual Vite port if it picked a different one.

```powershell
curl.exe -fsS http://127.0.0.1:8080/api/health
curl.exe -fsS http://localhost:5137/api/health
```

Both requests should return `CloudVault backend is running.` The first checks the backend HTTP listener and the second checks the Vite proxy. Use the browser smoke test to check database and filesystem access.

1. Register a disposable account or sign in to a test account. Use a password of 12–72 characters for registration.
2. Create a test folder, open it, and upload a small, nonempty text file. Refresh the listing and confirm it persists.
3. Download the file and compare its contents with the original. Move the file to **My Drive**, then delete the empty test folder. Use a disposable database and upload directory for repeatable smoke tests, since test files accumulate in **My Drive**.
4. Sign out. Request `/api/users/me` through the same browser origin and confirm an HTTP 401 in the browser's Network tab.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| Backend fails to start with a missing datasource password or tries an unexpected host | Start from `backend/` and check `DB_URL`, `DB_USERNAME`, and `DB_PASSWORD` in the effective environment and `.env`. Set the JDBC URL explicitly for your database. |
| Database connection refused, times out, or rejects authentication | Confirm PostgreSQL is running, test the configured host and port, and try the same database and login with `psql`. If PostgreSQL runs in a VM, verify its address and the network path from the backend host. |
| Flyway migration or Hibernate validation fails | Read the first migration or validation error in the backend terminal. Confirm the target database, the application's schema privileges, and the migration history in `flyway_schema_history`. Preserve a backup before changing the schema or attempting a repair. |
| Browser loads, but `/api` fails | Compare the direct and proxied health requests. If the backend is healthy, compare the browser's URL with Vite's URL and check that Vite still proxies to the actual backend address and port. |
| Port 8080 is already in use | Run `Get-NetTCPConnection -LocalPort 8080 -State Listen` in PowerShell and inspect the owning process. If you choose a different backend port, update the Vite proxy target and restart Vite. |
| API returns 401 | Sign in again and use one browser hostname and port consistently. Inspect the sign-in response and the session cookie on the next `/api/users/me` request. |
| A state-changing request returns 403 | Fetch a fresh token from `/api/auth/csrf`. Check that the request includes the returned token header and uses the same session, especially after sign-in or sign-out. |
| Upload fails | Check the request status and backend log. Use a nonempty file within the 20 MB file limit and 21 MB multipart limit. Verify that the destination folder is available and that the backend can write to the upload directory with enough free space. |
| File is listed but download returns 404 | Confirm the active account and inspect the file metadata for its `storageKey`. If metadata is available, check for the corresponding UUID-named blob under the active upload directory. If it is missing, consult the paired backup. |
| Folder deletion returns 409 | Move all files and subfolders out of the folder, reload its contents, and retry. |
| Older files or folders disappear after the ownership migration | Check whether migration `V3` assigned them to `legacy-import@cloudvault.invalid`. Preserve the current data while investigating which account should own the records. |
| Quick access cards are missing on another browser or after a hostname change | Cards are stored in local storage for the original user ID, browser profile, and site origin. Open the original profile and URL to see those cards. |

For a database check with the example local configuration, run the following. Adjust the host, port, user, and database to match `backend/.env`. Enter the password when prompted.

```powershell
Test-NetConnection -ComputerName 127.0.0.1 -Port 5432
psql -h 127.0.0.1 -p 5432 -U cloudvault_app -d cloudvault -W -c "SELECT 1;"
```

## Back up data

A recoverable backup pairs a PostgreSQL dump with a copy of the upload directory from the same maintenance window. Keep the two together in a dated directory and record the application revision and storage path. Use PostgreSQL client tools compatible with the server.

Stop the backend and pause any other processes that write to the database or upload directory. Keep PostgreSQL running. Set the storage path, backup location, and database connection details in the PowerShell commands below. The dump command prompts for the database password.

```powershell
$ErrorActionPreference = 'Stop'
$storage = 'C:/path/to/active/cloudvault-storage'
$backup = Join-Path 'D:/backups' ("cloudvault-" + (Get-Date -Format 'yyyyMMdd-HHmmss'))

if (-not (Test-Path -LiteralPath $storage -PathType Container)) {
    throw "Upload directory not found: $storage"
}
New-Item -ItemType Directory -Path $backup -Force | Out-Null
pg_dump -h 127.0.0.1 -p 5432 -U cloudvault_app -W -Fc -f (Join-Path $backup 'cloudvault.dump') cloudvault
if ($LASTEXITCODE -ne 0) { throw 'Database dump failed.' }
Copy-Item -LiteralPath $storage -Destination (Join-Path $backup 'cloudvault-storage') -Recurse
pg_restore --list (Join-Path $backup 'cloudvault.dump') | Out-Null
if ($LASTEXITCODE -ne 0) { throw 'Database dump could not be read.' }
```

Confirm the backup contains both `cloudvault.dump` and the copied `cloudvault-storage` directory before restarting the backend. Keep backup access limited to the people who need it. The dump contains account data and the directory contains user uploads.

## Restore from a backup

Use an isolated backend configuration and keep the existing database and upload directory available during verification. Have a PostgreSQL administrator create an empty database named `cloudvault_restore`, owned by the application login, using the setup pattern in the [README](README.md#prerequisites).

Restore the dump and copy the corresponding upload directory to a new location. Replace the example paths and database connection details.

```powershell
$ErrorActionPreference = 'Stop'
$backup = 'D:/backups/cloudvault-YYYYMMDD-HHMMSS'
$restoredStorage = 'C:/path/to/cloudvault-storage-restore'

if (Test-Path -LiteralPath $restoredStorage) {
    throw "Choose a new directory: $restoredStorage"
}
pg_restore -h 127.0.0.1 -p 5432 -U cloudvault_app -W -d cloudvault_restore --no-owner --no-privileges --exit-on-error --single-transaction (Join-Path $backup 'cloudvault.dump')
if ($LASTEXITCODE -ne 0) { throw 'Database restore failed.' }
Copy-Item -LiteralPath (Join-Path $backup 'cloudvault-storage') -Destination $restoredStorage -Recurse
```

Point the restored instance's `DB_URL` at `cloudvault_restore` and set `cloudvault.storage.location` to the new directory. Start the backend with the application revision recorded at backup time and check the Flyway and Hibernate startup logs.

Sign in with a restored account. Browse root and nested folders, and download known files to confirm names and contents. Run the upload smoke test against the restored instance before switching over to it.
