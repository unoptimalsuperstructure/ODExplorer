# ODExplorer
An interactive numerical ODE explorer.

## Requirements
- Python 3.x (recommended: 3.12 or above)
- Django 6.x (recommended: 6.1.3 or above)
- Git

## Setup
1. Clone the repository:
```
git clone https://github.com/unoptimalsuperstructure/odexplorer.git
cd odexplorer
```

2. Create and activate a virtual environment.

For Windows, use PowerShell:
```
python -m venv .venv
.\\.venv\\Scripts\\Activate.ps1
```

For Mac/Linux, use Bash:

```
python3 -m venv .venv
source .venv/bin/activate
```

3. Install dependencies:

```
python -m pip install -r requirements.txt
```

4. Apply database migrations:

```
python manage.py migrate
```

5. Start the development server:
```
python manage.py runserver
```

6. Visit http://127.0.0.1:8000/ in your browser.
