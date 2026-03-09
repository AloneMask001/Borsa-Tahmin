import pandas as pd
import numpy as np
from sklearn.ensemble import RandomForestClassifier
from sklearn.preprocessing import StandardScaler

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
