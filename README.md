# Wheel Strategy Analyzer

A small FastAPI web app that imports a manual option-chain CSV, pulls 3 years of Yahoo Finance history, prices options with Black-Scholes, compares model price with current market price, and ranks wheel strategy candidates.

## Run Locally

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app:app --reload
```

Then open `http://127.0.0.1:8000`.

## CSV Columns

The importer is flexible. Use any of these common names:

- `Strike` or `Strike Price`
- `Call LTP`, `Call Bid`, `Call Ask`, `Call IV`, `Call OI`, `Call Volume`
- `Put LTP`, `Put Bid`, `Put Ask`, `Put IV`, `Put OI`, `Put Volume`

It also recognizes `CE LTP`, `PE LTP`, `CE Bid`, `PE Ask`, and similar variants.

## Deploy Simply

The simplest deployment is one backend service. Push this folder to GitHub, create a Render/Railway/Fly service, install `requirements.txt`, and run:

```bash
uvicorn app:app --host 0.0.0.0 --port $PORT
```

No separate frontend deployment is required.
