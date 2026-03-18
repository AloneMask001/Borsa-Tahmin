import pandas as pd
import numpy as np
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LinearRegression
from sklearn.ensemble import RandomForestClassifier
from datetime import timedelta

def calculate_ta(df: pd.DataFrame):
    """
    Calculates Technical Analysis indicators: RSI, MACD, SMA(20), SMA(50).
    Assumes df has a 'Close' column.
    """
    if df is None or df.empty or 'Close' not in df.columns:
        return df

    # Simple Moving Averages
    df['SMA_20'] = df['Close'].rolling(window=20).mean()
    df['SMA_50'] = df['Close'].rolling(window=50).mean()

    # RSI (14 periods)
    delta = df['Close'].diff()
    gain = (delta.where(delta > 0, 0)).rolling(window=14).mean()
    loss = (-delta.where(delta < 0, 0)).rolling(window=14).mean()
    
    # Avoid division by zero
    loss = loss.replace(0, 1e-10)
    rs = gain / loss
    df['RSI'] = 100 - (100 / (1 + rs))

    # MACD
    ema_12 = df['Close'].ewm(span=12, adjust=False).mean()
    ema_26 = df['Close'].ewm(span=26, adjust=False).mean()
    df['MACD'] = ema_12 - ema_26
    df['Signal'] = df['MACD'].ewm(span=9, adjust=False).mean()

    return df

def predict_future(df: pd.DataFrame):
    """
    Trains a simple Random Forest model to predict if the next day's 
    closing price will be higher than today's.
    Returns the probability of the price going UP.
    """
    if df is None or len(df) < 60:
        return 0.5 # Not enough data

    # Create features
    features = ['Close', 'SMA_20', 'SMA_50', 'RSI', 'MACD', 'Signal']
    
    # Drop rows with NaN values resulting from rolling windows
    model_df = df.copy().dropna(subset=features)
    
    if len(model_df) < 10:
        return 0.5
        
    # Target: 1 if next day's close is higher, 0 otherwise
    model_df['Target'] = (model_df['Close'].shift(-1) > model_df['Close']).astype(int)
    
    # The last row won't have a target (since shift(-1) is NaN), drop it for training
    train_df = model_df.iloc[:-1]
    
    X = train_df[features]
    y = train_df['Target']
    
    if len(X) < 10 or y.nunique() <= 1:
        return 0.5
        
    scaler = StandardScaler()
    X_scaled = scaler.fit_transform(X)
    
    clf = RandomForestClassifier(n_estimators=100, random_state=42)
    clf.fit(X_scaled, y)
    
    # Predict on the VERY LAST row (today's data)
    last_row = model_df.iloc[-1:][features]
    last_row_scaled = scaler.transform(last_row)
    
    prob_up = clf.predict_proba(last_row_scaled)[0][1] # Probability of class 1 (UP)
    
    return float(prob_up)

def generate_recommendation(df: pd.DataFrame, prob_up: float):
    """
    Generates a Buy/Hold/Sell recommendation based on latest TA and ML Probability.
    """
    if df is None or len(df) == 0:
        return "Hold"
        
    last_row = df.iloc[-1]
    
    score = 0
    # Technical Rules
    if last_row['RSI'] < 30:
        score += 1  # Oversold
    elif last_row['RSI'] > 70:
        score -= 1  # Overbought
        
    if last_row['MACD'] > last_row['Signal']:
        score += 1
    elif last_row['MACD'] < last_row['Signal']:
        score -= 1
        
    if last_row['Close'] > last_row['SMA_20']:
        score += 1
    else:
        score -= 1
        
    # ML Probability Rule (Strong weight)
    if prob_up > 0.60:
        score += 2
    elif prob_up < 0.40:
        score -= 2
        
    if score >= 2:
        return "Buy"
    elif score <= -2:
        return "Sell"
    else:
        return "Hold"

def generate_price_projections(df: pd.DataFrame, days_ahead: int = 30):
    """
    Generates realistic per-stock price projections using an ensemble approach:
      1. EMA momentum — short-term trend direction (clamped to avoid extremes)
      2. Linear regression slope on recent 30 days — medium-term trend
      3. Mean-reversion pull toward 50-day SMA — dominant stabilizer
      4. Volatility-based noise — realistic daily variance seeded by stock data
    Returns a list of dicts with target dates and projected prices.
    """
    if df is None or len(df) < 10:
        return []
        
    recent_df = df.tail(60).copy()
    recent_df = recent_df.dropna(subset=['Close'])
    if len(recent_df) < 5:
        return []

    closes = recent_df['Close'].values
    last_price = closes[-1]
    
    # --- Component 1: EMA momentum (short-term direction) ---
    ema_5 = pd.Series(closes).ewm(span=5, adjust=False).mean().iloc[-1]
    ema_20 = pd.Series(closes).ewm(span=20, adjust=False).mean().iloc[-1]
    ema_momentum = (ema_5 - ema_20) / last_price
    
    # --- Component 2: Linear regression slope on recent 30 days ---
    lr_window = min(30, len(closes))
    lr_data = closes[-lr_window:]
    X_lr = np.arange(lr_window).reshape(-1, 1)
    lr_model = LinearRegression()
    lr_model.fit(X_lr, lr_data)
    slope_pct = lr_model.coef_[0] / last_price
    
    # --- Blend and CLAMP trend to prevent extreme projections ---
    raw_trend = 0.5 * ema_momentum + 0.5 * slope_pct
    # Clamp daily trend to ±0.3% so we never get unrealistic drops/spikes
    clamped_trend = np.clip(raw_trend, -0.003, 0.003)
    
    # --- Component 3: Mean-reversion target ---
    sma_50 = pd.Series(closes).rolling(window=min(50, len(closes))).mean().iloc[-1]
    mean_reversion_gap = (sma_50 - last_price) / last_price
    
    # --- Component 4: Volatility from historical returns ---
    returns = np.diff(closes) / closes[:-1]
    daily_volatility = np.std(returns) if len(returns) > 1 else 0.015
    # Clamp volatility to a reasonable range
    daily_volatility = np.clip(daily_volatility, 0.005, 0.04)
    
    # Seed RNG with a hash of the stock's recent price data for reproducibility per stock
    seed_val = int(abs(last_price * 1000 + closes[0] * 100 + len(closes))) % (2**31)
    rng = np.random.RandomState(seed_val)
    
    # --- Combine components to project each day ---
    last_date = df.iloc[-1]['Date'] if 'Date' in df.columns and pd.notnull(df.iloc[-1]['Date']) else pd.Timestamp.today()
    
    projections = []
    current_price = last_price
    target_days = [1, 3, 7, 30]
    
    for i in range(1, days_ahead + 1):
        # Trend fades over time (damping)
        trend_decay = max(0.1, 1.0 - (i / days_ahead) * 0.8)
        trend_today = clamped_trend * trend_decay
        
        # Mean-reversion gets stronger over time
        reversion_strength = 0.03 + (i / days_ahead) * 0.07  # 3% to 10% pull per day
        reversion_today = reversion_strength * mean_reversion_gap / days_ahead
        
        # Random walk noise scaled by actual volatility
        noise = rng.normal(0, daily_volatility * 0.7)
        
        # Total daily change
        daily_change_pct = trend_today + reversion_today + noise
        
        current_price = current_price * (1 + daily_change_pct)
        
        # Prevent negative prices (cap at 70% of last price)
        current_price = max(current_price, last_price * 0.7)
        # Cap growth at 130% of last price 
        current_price = min(current_price, last_price * 1.3)
        
        future_date = last_date + pd.Timedelta(days=i)
        
        # Skip weekends roughly
        if future_date.weekday() >= 5:
            future_date += pd.Timedelta(days=(7 - future_date.weekday()))
            
        projections.append({
            "date": future_date.strftime('%Y-%m-%d'),
            "price": float(round(current_price, 2)),
            "is_future": True,
            "day_offset": i,
            "label": f"+{i}d" if i in target_days else ""
        })
        
    return projections


