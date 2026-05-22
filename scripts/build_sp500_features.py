# scripts/build_sp500_features.py
# Builds sp500_features.csv from market_data.csv
# Creates technical indicators and predictive features for ML models

import sys
from pathlib import Path

try:
    import pandas as pd
    import numpy as np
except ImportError as exc:
    print('ERROR: pandas and numpy are required.')
    raise

# Paths
MARKET_DATA = Path('data/datasets/market_data.csv')
OUTPUT_PATH = Path('data/datasets/sp500_features.csv')

if not MARKET_DATA.exists():
    print(f'ERROR: {MARKET_DATA} not found.')
    print('Run scripts/build_market_data.py first.')
    sys.exit(1)

print('Building sp500_features.csv from market_data.csv...')
print(f'Input: {MARKET_DATA.resolve()}')

# Load market data
df = pd.read_csv(MARKET_DATA, index_col='year')
print(f'Loaded {len(df)} years of market data')
print(f'Columns: {list(df.columns)}')

# S&P 500 is primary asset (SPY_return)
spy_returns = df['SPY_return'].values

# Create technical features from returns
features = pd.DataFrame(index=df.index)

# 1. Rolling means (momentum)
for window in [2, 3, 5]:
    features[f'sma_{window}y'] = pd.Series(spy_returns, index=df.index).rolling(window=window).mean()

# 2. Rolling volatility (risk)
for window in [2, 3, 5]:
    features[f'volatility_{window}y'] = pd.Series(spy_returns, index=df.index).rolling(window=window).std()

# 3. Rolling Sharpe ratio proxy
for window in [3, 5]:
    rolling_ret = pd.Series(spy_returns, index=df.index).rolling(window=window).mean()
    rolling_vol = pd.Series(spy_returns, index=df.index).rolling(window=window).std()
    features[f'sharpe_proxy_{window}y'] = rolling_ret / (rolling_vol + 1e-6)

# 4. Asset returns directly (cross-asset correlations as features)
for col in df.columns:
    features[col] = df[col]

# 5. Lagged returns (past return signal)
for lag in [1, 2, 3]:
    features[f'spy_return_lag_{lag}'] = pd.Series(spy_returns, index=df.index).shift(lag)

# 6. Cumulative returns
cum_ret = pd.Series(spy_returns, index=df.index).fillna(0)
features['cumulative_return_3y'] = cum_ret.rolling(window=3, min_periods=1).apply(lambda x: (1 + x).prod() - 1, raw=False)

# 7. Momentum indicators: (current - SMA) / SMA
sma_5 = pd.Series(spy_returns, index=df.index).rolling(window=5).mean()
features['momentum_vs_sma5'] = (pd.Series(spy_returns, index=df.index) - sma_5) / (sma_5.abs() + 1e-6)

# 8. Relative strength: returns / volatility
features['return_to_volatility'] = pd.Series(spy_returns, index=df.index) / (pd.Series(spy_returns, index=df.index).rolling(window=3).std() + 1e-6)

# 9. Interest rate effect (VTIP_return as proxy for rate environment)
if 'VTIP_return' in df.columns:
    features['rate_environment'] = df['VTIP_return']
    features['rate_spread'] = df['SPY_return'] - df['VTIP_return']

# 10. Diversification benefit (correlation with bonds)
if 'BND_return' in df.columns:
    spy_vol = pd.Series(spy_returns, index=df.index).rolling(window=3).std()
    bnd_vol = df['BND_return'].rolling(window=3).std()
    features['diversification_benefit'] = 1.0 / (spy_vol / (bnd_vol + 1e-6) + 1e-6)

# 11. Gold hedge indicator
if 'GLD_return' in df.columns:
    features['gold_signal'] = df['GLD_return']

# Target: next year S&P 500 is UP (1) or DOWN (0)
features['target_up_next'] = (spy_returns > 0).astype(int)
features['target_up_next'] = features['target_up_next'].shift(-1)

# Drop rows with NaN (mostly from rolling windows)
features = features.dropna()

print(f'\nBuilt {features.shape[1]} features from {features.shape[0]} rows')
print(f'Features shape: {features.shape}')
print(f'Target class distribution:\n{features["target_up_next"].value_counts()}')

# Save
features.to_csv(OUTPUT_PATH)
print(f'\nSaved to: {OUTPUT_PATH.resolve()}')
print('\nPreview (first 5 rows):')
print(features.head(5))
print('\nColumn names:')
print(list(features.columns))
print('\nDone!')
