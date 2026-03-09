from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from app.data import get_bist100_symbols, fetch_stock_data, fetch_stock_info
from app.analysis import calculate_ta, predict_future, generate_recommendation
from app.news import fetch_turkish_financial_news
import uvicorn
import math
import pandas as pd

app = FastAPI(title="BIST Analysis API", description="Turkish Stock Market Analysis and Prediction API")

# Allow CORS for Next.js frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, change this to specific domain
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def read_root():
    return {"message": "Welcome to BIST Analysis API"}

@app.get("/api/symbols")
def get_symbols():
    """Returns a list of BIST100 symbols."""
    symbols = get_bist100_symbols()
    return {"symbols": symbols, "count": len(symbols)}

@app.get("/api/news")
def get_news():
    """Returns the latest Turkish financial news."""
    news = fetch_turkish_financial_news()
    return {"news": news}

@app.get("/api/analyze/{symbol}")
def analyze_symbol(symbol: str):
    """Analyzes a single stock: fetches info, TA, and predictions."""
    if not symbol.endswith(".IS"):
        symbol += ".IS"
        
    info = fetch_stock_info(symbol)
    if not info:
        raise HTTPException(status_code=404, detail=f"Data not found for {symbol}")
        
    df = fetch_stock_data(symbol)
    if df is None or len(df) < 50:
         raise HTTPException(status_code=400, detail="Not enough historical data for analysis")
         
    # 1. Calculate TA
    df = calculate_ta(df)
    
    # 2. Predict Probability of Upward Movement
    prob_up = predict_future(df)
    
    # 3. Generate Recommendation Buy/Hold/Sell
    recommendation = generate_recommendation(df, prob_up)
    
    # Safely extract latest TA values, handle NaNs
    latest = df.iloc[-1]
    
    def safe_float(val):
        return float(val) if not math.isnan(val) else None
        
    # Prepare 1-yr historical data for frontend charting
    historical_prices = []
    # Drop rows without Close price to be safe
    chart_df = df.dropna(subset=['Close']).copy()
    
    # Take the last 250 trading days (~1 year)
    chart_df = chart_df.tail(252)
    
    if 'Date' in chart_df.columns:
        for _, row in chart_df.iterrows():
            historical_prices.append({
                "date": row['Date'].strftime('%Y-%m-%d') if pd.notnull(row['Date']) else "",
                "price": safe_float(row['Close'])
            })
            
    return {
        "symbol": symbol,
        "info": info,
        "recommendation": recommendation,
        "probability_up": float(prob_up),
        "historical_prices": historical_prices,
        "technical_indicators": {
            "RSI": safe_float(latest.get('RSI', None)),
            "MACD": safe_float(latest.get('MACD', None)),
            "Signal": safe_float(latest.get('Signal', None)),
            "SMA_20": safe_float(latest.get('SMA_20', None)),
            "SMA_50": safe_float(latest.get('SMA_50', None)),
            "current_price": safe_float(latest.get('Close', None))
        }
    }

if __name__ == "__main__":
    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)
