# ODExplorer

An interactive numerical ODE explorer.

## Requirements

- Python 3.12 or above
- Django 6.x
- Node.js and npm
- Git

## Setup

### 1. Clone the repository

```bash
git clone https://github.com/unoptimalsuperstructure/odexplorer.git
cd odexplorer
```

### 2. Create and activate a Python virtual environment

**Windows (PowerShell):**

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
```

**Mac/Linux (Bash):**

```bash
python3 -m venv .venv
source .venv/bin/activate
```

### 3. Install Python dependencies

**Important:** ODExplorer uses a Python virtual environment to isolate its dependencies from other Python projects on your system. Installing the requirements may install different versions of packages already present in your environment. Activate the virtual environment before installing dependencies.

For development, including running the backend tests, install:

```bash
python -m pip install -r requirements-dev.txt
```

This installs both the application dependencies listed in `requirements.txt` and the additional development dependencies.

### 4. Configure environment variables

Create a `.env` file in the project root using `.env.example` as a template.

For Windows (PowerShell):

```powershell
Copy-Item .env.example .env
```

For Mac/Linux:

```bash
cp .env.example .env
```

Generate a Django secret key:

```bash
python -c "from django.core.management.utils import get_random_secret_key; print(get_random_secret_key())"
```

Copy the generated key into `.env`, along with the appropriate development settings.

### 5. Apply database migrations

```bash
python manage.py migrate
```

### 6. Install frontend dependencies

Make sure Node.js and npm are installed.

Navigate to the frontend directory:

```bash
cd frontend
```

Install the dependencies using the lockfile:

```bash
npm ci
```

This installs the frontend dependencies, including development and testing tools such as Vitest and React Testing Library.

Return to the project root:

```bash
cd ..
```

## Running the application

ODExplorer uses Django for the backend and React for the interactive frontend. Both development servers must be running.

### 1. Start the Django backend

From the project root, with the Python virtual environment activated:

```bash
python manage.py runserver
```

Django runs at:

`http://localhost:8000/`

### 2. Start the Vite frontend

Open a **second terminal**.

Navigate to the frontend directory:

```bash
cd frontend
```

Start the Vite development server:

```bash
npm run dev
```

Vite runs at:

`http://localhost:5173/`

### 3. Open ODExplorer

Visit:

`http://localhost:5173/`

Vite serves the React calculator and proxies requests for Django pages and API endpoints to the Django backend.

Both development servers must remain running while using the application.

## Developer testing

Backend tests (from project root): `python -m pytest`

Frontend tests (from frontend/): `npm run test -- --run`

Frontend linting: `npm run lint`

Frontend production build: `npm run build`

## Project structure

- **Django:** Backend API, ODE definitions, numerical methods and database functionality.
- **React:** Interactive calculator interface and solution visualisation.
- **Plotly:** Numerical solution graphs.
- **KaTeX:** Mathematical equation rendering.

## Troubleshooting

### Node.js and npm not recognised

If your terminal reports that `node` or `npm` is not recognised, ensure that Node.js is installed and its installation directory is included in your system's `PATH` environment variable.

Verify the installation by running:

```bash
node --version
npm --version
```

If these commands work only in the terminal session where Node.js was installed, you may need to add its installation directory to `PATH` manually.

Typical installation directories include:

- **Windows:** `C:\Program Files\nodejs\`
- **macOS (Apple Silicon, Homebrew):** `/opt/homebrew/bin`
- **macOS (Intel, Homebrew):** `/usr/local/bin`

On Linux, the location depends on your installation method or package manager.

After modifying `PATH`, close and reopen your terminal or VSCode terminal for the changes to take effect.

## Acknowledgements and AI Usage

OpenAI ChatGPT (GPT-6) was used as an AI-assisted tool during the development of ODExplorer. More details are available in the file [`AI_USAGE.md`](https://github.com/unoptimalsuperstructure/ODExplorer/blob/main/README.md).
