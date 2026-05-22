# scripts/build_inflation_data.py
import pandas as pd

# Read CSV and detect the date column (FRED exports use 'observation_date')
df = pd.read_csv('data/raw/CPIAUCSL.csv')

# Determine which column contains the dates
date_candidates = ['observation_date', 'Date', 'DATE', 'date']
date_col = None
for c in date_candidates:
    if c in df.columns:
        date_col = c
        break
if date_col is None:
    raise ValueError('No recognizable date column found in data/raw/CPIAUCSL.csv')

# Parse dates and standardize column names
df[date_col] = pd.to_datetime(df[date_col])
df = df.rename(columns={date_col: 'date'})
# Rename the CPI column to a friendly name (take the first non-date col)
value_cols = [c for c in df.columns if c != 'date']
if not value_cols:
    raise ValueError('No value column found in data/raw/CPIAUCSL.csv')
df = df.rename(columns={value_cols[0]: 'cpi_all_urban'})

# Add derived columns the model needs
df['year']  = df['date'].dt.year
df['month'] = df['date'].dt.month

# Annual inflation % change (year-over-year)
df = df.sort_values('date')
df['annual_inflation_pct'] = df['cpi_all_urban'].pct_change(periods=12).round(4) * 100

# Cumulative price index (base = Jan 1990 = 1.000)
base = df[df['date'] == '1990-01-01']['cpi_all_urban'].values[0]
df['cumulative_price_index'] = (df['cpi_all_urban'] / base).round(3)

# Core CPI (optional — download CPILFESL from FRED separately)
# df['cpi_core'] = ...

# Keep only the columns the model uses
result = df[['year', 'month', 'cpi_all_urban',
             'annual_inflation_pct', 'cumulative_price_index']].dropna()

result.to_csv('data/datasets/inflation_data.csv', index=False)
print("Saved inflation_data.csv with", len(result), "rows")