import yfinance as yf
import pandas as pd
from datetime import datetime, timedelta

def get_bist100_symbols():
    """
    Returns a list of BIST100 symbols formatted for Yahoo Finance (.IS).
    For MVP, we use a static list of the most popular liquid stocks 
    if a dynamic scraper isn't available, but here is a representative slice.
    """
    # A representative list of top BIST liquid stocks for the MVP
    # In a full production app, this would be scraped or loaded from a DB
    symbols = [
        "THYAO.IS", "GARAN.IS", "AKBNK.IS", "YKBNK.IS", "SISE.IS", 
        "EREGL.IS", "TUPRS.IS", "BIMAS.IS", "ASELS.IS", "SASA.IS",
        "HEKTS.IS", "KCHOL.IS", "SAHOL.IS", "ENKAI.IS", "ISCTR.IS",
        "TOASO.IS", "FROTO.IS", "TCELL.IS", "TTKOM.IS", "PETKM.IS",
        "ARCLK.IS", "KOZAL.IS", "TAVHL.IS", "VESTL.IS", "PGSUS.IS",
        "MGROS.IS", "EKGYO.IS", "KOZAA.IS", "DOHOL.IS", "SOKM.IS"
    ]
    return symbols

def fetch_stock_data(symbol: str, period: str = "1y", interval: str = "1d"):
    """
    Fetches historical stock data from Yahoo Finance.
    """
    try:
        ticker = yf.Ticker(symbol)
        df = ticker.history(period=period, interval=interval)
        if df.empty:
            return None
            
        # Clean up column names and index
        df.reset_index(inplace=True)
        # Handle timezone-aware dates if present
        if 'Date' in df.columns and df['Date'].dt.tz is not None:
             df['Date'] = df['Date'].dt.tz_localize(None)
        elif 'Datetime' in df.columns and df['Datetime'].dt.tz is not None:
             df['Datetime'] = df['Datetime'].dt.tz_localize(None)
             
        return df
    except Exception as e:
        print(f"Error fetching data for {symbol}: {e}")
        return None

def fetch_stock_info(symbol: str):
    """
    Fetches basic info for a given stock symbol.
    """
    try:
        ticker = yf.Ticker(symbol)
        info = ticker.info
        return {
            "symbol": symbol,
            "shortName": info.get("shortName", symbol),
            "longName": info.get("longName", ""),
            "sector": info.get("sector", "N/A"),
            "industry": info.get("industry", "N/A"),
            "longBusinessSummary": info.get("longBusinessSummary", ""),
            "fullTimeEmployees": info.get("fullTimeEmployees"),
            "website": info.get("website", ""),
            
            # Price & Volume
            "regularMarketPrice": info.get("currentPrice", info.get("regularMarketPrice")),
            "previousClose": info.get("previousClose"),
            "open": info.get("open"),
            "dayHigh": info.get("dayHigh"),
            "dayLow": info.get("dayLow"),
            "volume": info.get("volume"),
            "averageVolume": info.get("averageVolume"),
            "fiftyTwoWeekHigh": info.get("fiftyTwoWeekHigh"),
            "fiftyTwoWeekLow": info.get("fiftyTwoWeekLow"),
            
            # Valuations
            "marketCap": info.get("marketCap", 0),
            "trailingPE": info.get("trailingPE"),
            "forwardPE": info.get("forwardPE"),
            "priceToBook": info.get("priceToBook"),
            "enterpriseValue": info.get("enterpriseValue"),
            
            # Fundamentals & Ratios
            "dividendYield": info.get("dividendYield"),
            "beta": info.get("beta"),
            "returnOnEquity": info.get("returnOnEquity"),
            "returnOnAssets": info.get("returnOnAssets"),
            "revenueGrowth": info.get("revenueGrowth"),
            "earningsGrowth": info.get("earningsGrowth"),
            "profitMargins": info.get("profitMargins"),
            "operatingMargins": info.get("operatingMargins"),
            "grossMargins": info.get("grossMargins"),
            
            # Financial Health
            "totalDebt": info.get("totalDebt"),
            "totalCash": info.get("totalCash"),
            "debtToEquity": info.get("debtToEquity"),
            "currentRatio": info.get("currentRatio"),
            "freeCashflow": info.get("freeCashflow")
        }
    except Exception as e:
        print(f"Error fetching info for {symbol}: {e}")
        return None
