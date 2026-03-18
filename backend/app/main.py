from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from app.data import get_bist100_symbols, fetch_stock_data, fetch_stock_info
from app.analysis import calculate_ta, predict_future, generate_recommendation, generate_price_projections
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
def analyze_symbol(symbol: str, period: str = "1y"):
    """Analyzes a single stock: fetches info, TA, and predictions."""
    if not symbol.endswith(".IS"):
        symbol += ".IS"
        
    info = fetch_stock_info(symbol)
    if not info:
        # Fallback to prevent UI crash from yfinance rate limits
        info = {
            "symbol": symbol,
            "shortName": symbol,
            "default": True
        }
        
    # Always fetch 1 year of data for TA / projections (needs >= 50 rows)
    df_full = fetch_stock_data(symbol, period="1y")
    if df_full is None:
         raise HTTPException(status_code=400, detail="Could not fetch historical data")
    
    # Fetch the user-requested period for the chart display
    if period != "1y":
        df_chart = fetch_stock_data(symbol, period=period)
        if df_chart is None:
            df_chart = df_full  # Fallback to full data
    else:
        df_chart = df_full
         
    # Use full data for TA (needs enough rows for SMA_50)
    enough_data_for_ta = len(df_full) >= 50
         
    # 1. Calculate TA (Needs enough rows, if not, skip TA calculations)
    if enough_data_for_ta:
        df_ta = calculate_ta(df_full.copy())
        
        # 2. Predict Probability of Upward Movement
        prob_up = predict_future(df_ta.copy())
        
        # 3. Generate Recommendation Buy/Hold/Sell
        recommendation = generate_recommendation(df_ta, prob_up)
        
        # 4. Generate future projections (always from full data)
        projections = generate_price_projections(df_ta, days_ahead=30)
    else:
        df_ta = df_full.copy()
        prob_up = 0.5
        recommendation = "Hold"
        projections = []
    
    # Safely extract latest TA values, handle NaNs
    latest = df_ta.iloc[-1] if not df_ta.empty else pd.Series()
    
    def safe_float(val):
        return float(val) if pd.notnull(val) and not math.isnan(val) else None
        
    # Prepare historical data for frontend charting based on requested period
    historical_prices = []
    # Use df_chart (user-selected period) for the Price Action chart
    chart_display = df_chart.dropna(subset=['Close']).copy()
    
    if 'Date' in chart_display.columns:
        for _, row in chart_display.iterrows():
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
        "projections": projections,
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
