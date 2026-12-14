# Ethiopia Integrated Land & Civic Registry Platform (EILCRP)

An integrated digital platform for land administration, cadastral property records, jurisdiction and spatial data, residency and identity workflows, government services, and enterprise registration in Ethiopia.

## What the platform provides

- **Jurisdiction and spatial registry:** Hierarchical administrative areas, terminal jurisdictions, boundary data and history, jurisdiction change orders, roads, maps, and spatial APIs.
- **Property cadastre:** Property registration, configurable property types and fields, ownership records, property units, and verification.
- **People and residency:** Person, household, resident, membership, and residency records with review workflows.
- **Digital identities:** Digital ID records, QR-code generation, public verification, printing, and revocation.
- **Government services:** Configurable service categories, intake forms, workflow steps, document submissions, and application processing.
- **Enterprise registry:** Enterprise registration and verification, representatives, supporting documents, users and roles, organizational units, property associations, equipment assets, reports, and activity history.
- **Portals and APIs:** Land-administration UI, property-owner portal, citizen/public API endpoints, a published jurisdiction API, and OGC API Features endpoints.

## Technology

- **Backend:** PHP 8.4, Laravel 13, Laravel Sanctum, Eloquent ORM, Pest
- **Frontend:** React 19, TypeScript 6, Vite 8, React Router 7
- **Frontend libraries:** TanStack Query, Zustand, Axios, Tailwind CSS, MapLibre GL
- **Database:** MySQL is configured in `backend/.env.example`; use a spatially capable database for GIS features.
- **Local development:** XAMPP can provide PHP and MySQL. Docker files are included for deployments that choose containers but are not required for local development.

Use the dependency manifests as the source of truth for versions: [`backend/composer.json`](backend/composer.json) and [`frontend/package.json`](frontend/package.json).

## Repository layout

```text
backend/
  app/                 Laravel controllers, models, services, policies, middleware
  bootstrap/           Laravel application and middleware configuration
  config/              Framework and application configuration
  database/
    factories/         Model factories
    migrations/        Database schema history
    seeders/           Initial configuration and local sample data
  routes/              API and web routes
  tests/               Backend feature and unit tests

frontend/
  src/
    E-service/         Land-administration and property-portal screens
    api/               Typed API client functions
    components/        Shared UI, forms, maps, and tables
    hooks/             Data-fetching and application hooks
    pages/             Public and portal pages
    routes/            React Router definitions
    store/             Global client state
    test/              Frontend tests
  public/              Static public assets

docs/                  Architecture, audit, and feature guides
```

## Local development on Windows (without Docker)

### Prerequisites

- XAMPP with a PHP version that satisfies `^8.4` and the required PHP extensions.
- MySQL with spatial support for GIS-related functionality.
- Composer.
- Node.js and npm versions supported by Vite 8.

Make sure the PHP and MySQL services are running. The commands below use PowerShell and assume the project is at `C:\xampp\htdocs\house-registration-system`.

### 1. Configure the backend

```powershell
Set-Location C:\xampp\htdocs\house-registration-system\backend
composer install

if (-not (Test-Path .env)) {
    Copy-Item .env.example .env
}

php artisan key:generate
```

Create a local database in phpMyAdmin or MySQL. The backend example configuration uses the database name `houseing`, MySQL on `127.0.0.1:3306`, and the XAMPP default `root` account with an empty password. Adjust `backend/.env` to match your local MySQL setup:

```dotenv
APP_NAME="Ethiopia Integrated Land & Civic Registry Platform"
APP_ENV=local
APP_DEBUG=true
APP_URL=http://127.0.0.1:8000

DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=houseing
DB_USERNAME=root
DB_PASSWORD=
```

Apply the schema and seed the initial configuration:

```powershell
php artisan migrate
php artisan db:seed
```

On a new local database, the main seeder creates the initial administrator, roles and permissions, registry configuration, document library, and service catalog. It also loads development jurisdiction and enterprise sample data in local/testing environments. Review `backend/database/seeders/DatabaseSeeder.php` before reseeding an existing database.

### 2. Configure and run the frontend

Open another PowerShell terminal:

```powershell
Set-Location C:\xampp\htdocs\house-registration-system\frontend
npm ci

if (-not (Test-Path .env)) {
    Copy-Item .env.example .env
}
```

The frontend example points to the local Laravel API:

```dotenv
VITE_API_BASE_URL=http://127.0.0.1:8000/api
VITE_ASSET_BASE_URL=http://127.0.0.1:8000
```

Start Vite:

```powershell
npm run dev
```

### 3. Start the backend

In the backend terminal:

```powershell
Set-Location C:\xampp\htdocs\house-registration-system\backend
php artisan serve --host=127.0.0.1 --port=8000
```

Open the frontend URL printed by Vite (normally `http://localhost:5173`). The Land Administration application is available under `/la`; the login page is `/la/login`.

For features that dispatch queued jobs, start a worker in an additional backend terminal:

```powershell
Set-Location C:\xampp\htdocs\house-registration-system\backend
php artisan queue:listen --tries=1
```

### Local setup notes

- `backend/.env` and `frontend/.env` are local configuration files. Do not commit credentials or secrets.
- Optional map integrations may require API keys; see the example environment files.
- The default seeder creates local development records, not authoritative government data. Demo enterprise records, including the EEU example, are synthetic and must not be treated as verified legal records.
- `php artisan migrate:fresh --seed` **drops all existing tables and data** before rebuilding the database. Use it only with a disposable local database.

## Tests and checks

Run backend tests from `backend`:

```powershell
php artisan test
```

Run frontend tests, lint, and production build from `frontend`:

```powershell
npm test
npm run lint
npm run build
```

Use an isolated test database when running backend tests. Never point test configuration at a production or shared database.

## API and application entry points

- Backend API routes: [`backend/routes/api.php`](backend/routes/api.php)
- Web and OGC routes: [`backend/routes/web.php`](backend/routes/web.php)
- Frontend application bootstrap: [`frontend/src/main.tsx`](frontend/src/main.tsx)
- Frontend route map: [`frontend/src/routes/index.tsx`](frontend/src/routes/index.tsx) and [`frontend/src/routes/e-service/Laroute.tsx`](frontend/src/routes/e-service/Laroute.tsx)
- Enterprise feature guide: [`docs/enterprise-module-guide.md`](docs/enterprise-module-guide.md)
- Deployment guide: [`DEPLOYMENT_GUIDE.md`](DEPLOYMENT_GUIDE.md)

## Data and verification principles

- Enterprises, organizational units, equipment assets, and land properties are distinct records. Linking an enterprise to a property records an association; it does not by itself prove ownership.
- Uploaded supporting documents require review. Approval depends on the applicable identifiers, active representatives, required current documents, and verification checklist.
- GIS locations and sample records should only be treated as authoritative when backed by approved source data.

