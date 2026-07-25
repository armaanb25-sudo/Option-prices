from __future__ import annotations

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from wheel_analyzer.data import load_history, market_snapshot, normalize_option_chain, read_option_csv
from wheel_analyzer.strategy import analyze_chain


app = FastAPI(title="Wheel Strategy Analyzer")
app.mount("/static", StaticFiles(directory="static"), name="static")


@app.get("/")
def index():
    return FileResponse("static/index.html")


@app.get("/sample_option_chain.csv")
def sample_csv():
    return FileResponse("sample_option_chain.csv", media_type="text/csv", filename="sample_option_chain.csv")


@app.post("/api/analyze")
async def analyze(
    symbol: str = Form(...),
    dte: int = Form(30),
    capital: float = Form(500000),
    lot_size: int = Form(1),
    risk_free_rate: float = Form(0.05),
    option_chain: UploadFile = File(...),
):
    try:
        raw_csv = await option_chain.read()
        chain = normalize_option_chain(read_option_csv(raw_csv))
        history = load_history(symbol, period="3y")
        snapshot = market_snapshot(history)
        result = analyze_chain(symbol, snapshot, chain, dte, capital, lot_size, risk_free_rate)
        return result
    except Exception as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
