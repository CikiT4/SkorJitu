# SkorJitu

Experimental financial risk assessment platform. Not a licensed lending provider; it distributes no loans and makes no final credit decisions.

## Current state

- No model files are included. Credit ML and fraud analysis report "unavailable" until you add and describe them. OJK checks and ratios work without a model.
- Backend logic tests were run. API tests, frontend tests, the Vite build and a live end-to-end run have not been run yet (packages were not available where this was written). Run them with the commands below.

## Architecture

React app -> REST/JSON -> FastAPI -> shared credit service (features, ML adapter, OJK check, summary) or the separate fraud service. No database; nothing is stored.

Stack: React, TypeScript, Vite, Tailwind CSS, React Router, React Hook Form, Zod, Recharts; Python, FastAPI, Pydantic, Uvicorn; scikit-learn, XGBoost, Joblib, SHAP. Tailwind is set up with theme tokens; most styling lives in component classes in `frontend/src/index.css`.

## Folders

    frontend/src        components, pages, layouts, services, hooks, schemas, types, utils, test
    backend/app         main.py, api, schemas, services, core, utils
    backend/ml/credit   ml_predict.py, ojk_check.py, inspect_model.py, model_contract.example.json
    backend/ml/fraud    fraud_predict.py, fraud_preprocessing.py
    backend/tests
    assets/methodology  Colab exports

## Installation

Needs Node 20+ and the Python version used by your Colab notebook.

Backend (macOS/Linux):

    cd backend
    python3 -m venv .venv
    source .venv/bin/activate
    pip install -r requirements.txt

On Windows PowerShell, activate with `.venv\Scripts\Activate.ps1` (use `python` instead of `python3`).

Frontend:

    cd frontend
    npm install

## Start

Terminal 1:

    cd backend
    source .venv/bin/activate
    uvicorn app.main:app --reload --port 8000

Terminal 2:

    cd frontend
    npm run dev

Open http://localhost:5173. Settings: `ALLOWED_ORIGINS` (backend environment variable) and `VITE_API_BASE_URL` (`frontend/.env`). See the `.env.example` files.

## Test

    cd backend && python -m pytest
    cd frontend && npm test
    cd frontend && npm run build

## Model placement: credit

Only load joblib files you created or trust.

1. In Colab run `!pip freeze | grep -iE "scikit-learn|xgboost|joblib|shap|numpy|pandas"` and `!python --version`. Pin those versions in `backend/requirements.txt` and reinstall.
2. Copy `lc_model_C.joblib` and your training `preprocessing.py` into `backend/ml/credit/`.
3. From `backend/`: `python -m ml.credit.inspect_model`
4. Copy `model_contract.example.json` to `model_contract.json` and fill it in:

| Key | Meaning |
|---|---|
| versions | packages that must match exactly |
| pipeline_key | dotted path to the uncalibrated pipeline inside the artifact |
| features_key | path to the ordered feature list |
| column_names | app feature name to model column name, where they differ |
| preprocess_function | function in preprocessing.py applied to the one-row DataFrame, or null |
| positive_class | class value that means default |
| thresholds | paths to the two category cut-offs, and which class an exact boundary belongs to |
| ranges_key | path to {feature: [min, max]}, or null |

The adapter assumes the artifact is a dictionary. If yours is not, or needs different preprocessing, `backend/ml/credit/ml_predict.py` has to be adjusted.

5. Restart the backend and check http://localhost:8000/api/v1/health. Then compare a few predictions with your notebook for the same inputs.

The calibrator is never read and no score or probability is returned.

## Model placement: fraud

1. Put `fraud_model.joblib` in `backend/ml/fraud/`.
2. Inspect the dataset and model, then implement `fraud_preprocessing.py` (instructions inside).
3. Update the form and `app/schemas/fraud.py` so they match the real features. The current fields follow the project brief and are provisional.

## API

| Method | Path | Notes |
|---|---|---|
| GET | /api/v1/health | service and model status |
| POST | /api/v1/analyze/self-check | returns ojk, risk, summary, metadata; up to 3 SHAP factors |
| POST | /api/v1/analyze/company-risk | same input; up to 6 factors and ratios |
| GET | /api/v1/transaction/model-status | fraud model availability |
| POST | /api/v1/analyze/transaction | 503 when the model is unavailable |

Invalid input returns 422 without echoing submitted values.

## Analysis workflow and rule interpretations

Input is validated, features are built, the model (if available) gives Low/Medium/High, the three OJK checks run, and a summary combines them.

- Age and income checks are applied to Indonesian citizens only; others show Outside Scope.
- The 30% ratio applies to consumptive financing. Productive or undetermined shows Not Applied.
- Any failed check counts as OJK "Fail". If nothing fails but a check does not apply, no combined matrix label is given.
