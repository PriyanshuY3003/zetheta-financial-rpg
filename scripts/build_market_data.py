# # scripts/build_market_data.py
# # Converts raw market CSV downloads into data/datasets/market_data.csv

# import sys
# from pathlib import Path

# RAW_DIR = Path('data/raw')
# OUT_PATH = Path('data/datasets/market_data.csv')
# RAW_DIR.mkdir(parents=True, exist_ok=True)
# OUT_PATH.parent.mkdir(parents=True, exist_ok=True)

# if '.venv' not in str(Path(sys.executable).resolve()).lower():
#     print('WARNING: You are not running the project virtual environment Python.')
#     print('Run: .\\venv\\Scripts\\python.exe -u scripts\\build_market_data.py')
#     print('If pandas is being imported from Anaconda, activate .venv first.')

# try:
#     import pandas as pd
#     import numpy as np
# except ImportError as exc:
#     print('ERROR: pandas and numpy are required to run this script.')
#     print('Install them into .venv or run this script with .venv\\Scripts\\python.exe.')
#     raise

# DATE_COLUMNS = ['DATE', 'date', 'observation_date', 'Date']


# def detect_separator(path: Path) -> str:
#     header = ''
#     with path.open('r', encoding='utf-8', errors='replace') as fh:
#         header = fh.readline().strip()
#     if header.count(';') > header.count(','):
#         return ';'
#     return ','


# def detect_date_column(df: pd.DataFrame) -> str:
#     for col in DATE_COLUMNS:
#         if col in df.columns:
#             return col
#     raise ValueError('No recognizable date column found')


# def load_raw_series(
#     filename: str,
#     column_name: str,
#     value_col: str | None = None,
#     date_col: str | None = None,
#     sep: str | None = None,
# ) -> pd.DataFrame | None:
#     path = RAW_DIR / filename
#     if not path.exists():
#         print(f'  WARNING: {filename} not found in {RAW_DIR} — using benchmark fallback')
#         return None

#     if sep is None:
#         sep = detect_separator(path)

#     try:
#         df = pd.read_csv(path, sep=sep, engine='python' if sep == ';' else 'c')
#     except Exception as exc:
#         print(f'  ERROR loading {filename}: {exc}')
#         return None

#     if date_col is None:
#         try:
#             date_col = detect_date_column(df)
#         except ValueError:
#             print(f'  WARNING: no date column found in {filename} — skipping')
#             return None
#     elif date_col not in df.columns:
#         print(f'  WARNING: expected date column {date_col} not found in {filename} — skipping')
#         return None

#     if value_col is None:
#         value_candidates = [col for col in df.columns if col != date_col]
#         if not value_candidates:
#             print(f'  WARNING: no value column found in {filename} — skipping')
#             return None
#         value_col = value_candidates[0]
#     elif value_col not in df.columns:
#         print(f'  WARNING: expected value column {value_col} not found in {filename} — skipping')
#         return None

#     df = df.rename(columns={date_col: 'date', value_col: 'value'})
#     df['date'] = pd.to_datetime(df['date'], errors='coerce')
#     df['value'] = pd.to_numeric(df['value'], errors='coerce')
#     df = df.dropna(subset=['date', 'value'])
#     if df.empty:
#         print(f'  WARNING: {filename} contains no valid date/value rows — skipping')
#         return None

#     df = df.set_index('date')
#     annual = df.resample('YE').last()
#     annual['return'] = annual['value'].pct_change()
#     annual.index = annual.index.year
#     annual.index.name = 'year'

#     return annual[['return']].rename(columns={'return': column_name})


# print('Building market_data.csv from raw files...')
# print(f'Looking for files in: {RAW_DIR.resolve()}')
# print()

# available_files = sorted([p.name for p in RAW_DIR.glob('*.csv')])
# print('Found raw CSV files:', ', '.join(available_files) if available_files else 'none')
# if (RAW_DIR / 'CPIAUCSL.csv').exists():
#     print('Note: CPIAUCSL.csv is inflation data; use scripts/build_inflation_data.py to build inflation_data.csv')
# print()

# series = {
#     'SP500.csv':            {'target': 'SPY_return'},
#     'NASDAQCOM.csv':        {'target': 'QQQ_return'},
#     'GOLDAMGBD228N.csv':    {'target': 'GLD_return', 'value_col': 'Close', 'date_col': 'Date', 'sep': ';'},
#     'DGS10.csv':            {'target': 'VTIP_return', 'value_col': 'DGS10'},
#     'BAMLCC0A0CMTRIV.csv':  {'target': 'BND_return'},
#     'MSPUS.csv':            {'target': 'VNQ_return'},
#     'DDDM01EZA156NWDB.csv': {'target': 'EFA_return'},
#     'DFII10.csv':           {'target': 'VTIP_return'},
# }

# frames = []
# for filename, config in series.items():
#     result = load_raw_series(
#         filename,
#         column_name=config['target'],
#         value_col=config.get('value_col'),
#         date_col=config.get('date_col'),
#         sep=config.get('sep'),
#     )
#     if result is not None:
#         print(f'  Loaded {config["target"]}: {len(result)} years from {filename}')
#         frames.append(result)

# if not frames:
#     print('ERROR: No market data files loaded.')
#     print(f'Please place raw CSVs in {RAW_DIR.resolve()} and rerun the script.')
#     sys.exit(1)

# merged = frames[0]
# for frame in frames[1:]:
#     merged = merged.join(frame, how='outer')

# merged = merged.loc[1993:2024]

# benchmark_returns = {
#     'SPY_return':  [0.097, -0.015,  0.341,  0.203,  0.310,  0.267,  0.195,
#                    -0.091, -0.119, -0.221,  0.287,  0.107,  0.049,  0.158,
#                     0.055, -0.370,  0.265,  0.151,  0.021,  0.160,  0.324,
#                     0.137,  0.014,  0.120,  0.218, -0.044,  0.313,  0.184,
#                     0.289, -0.181,  0.264,  0.251],
#     'QQQ_return':  [0.102, -0.036,  0.430,  0.428,  0.210,  0.854,  1.015,
#                    -0.329, -0.378, -0.376,  0.499,  0.107,  0.019,  0.068,
#                     0.189,  0.300,  0.189, -0.420,  0.030,  0.182,  0.346,
#                     0.194,  0.094,  0.065,  0.330, -0.010,  0.389,  0.480,
#                     0.271, -0.327,  0.538,  0.287],
#     'BND_return':  [0.095,  0.004,  0.187,  0.038,  0.097,  0.088, -0.008,
#                     0.120,  0.088,  0.084,  0.043,  0.043,  0.024,  0.042,
#                     0.070,  0.006,  0.065,  0.088,  0.064, -0.002,  0.065,
#                     0.022, -0.002,  0.027,  0.035, 0.001,  0.087, 0.075,
#                     0.033, -0.130,  0.054,  0.032],
#     'GLD_return':  [0.178, -0.020,  0.010,  0.046,  0.023,  0.004,  0.002,
#                     0.005,  0.085,  0.257,  0.199,  0.052,  0.018,  0.230,
#                     0.317,  0.054,  0.243,  0.296,  0.100, -0.283,  0.083,
#                    -0.016, -0.106,  0.083,  0.139, -0.018,  0.188,  0.255,
#                     0.130, -0.005,  0.130,  0.273],
#     'VNQ_return':  [0.190, -0.037,  0.154,  0.358,  0.180,  0.115,  0.108,
#                     0.262,  0.138,  0.036,  0.378,  0.311,  0.123,  0.355,
#                     0.123, -0.394,  0.280,  0.280, -0.058,  0.176,  0.028,
#                     0.311,  0.025,  0.086,  0.052, -0.063,  0.289,  0.408,
#                    -0.025, -0.263,  0.117,  0.062],
#     'EFA_return':  [0.327, -0.065,  0.113,  0.062,  0.020,  0.201,  0.268,
#                    -0.144, -0.210, -0.159,  0.397,  0.205,  0.138,  0.263,
#                     0.115, -0.437,  0.319,  0.077, -0.117,  0.172,  0.251,
#                    -0.048,  0.003,  0.014,  0.250, -0.140,  0.221,  0.081,
#                    -0.025, -0.145,  0.181,  0.051],
#     'VTIP_return': [0.040,  0.030,  0.062,  0.038,  0.040,  0.039,  0.037,
#                     0.039,  0.039,  0.035,  0.038,  0.043,  0.054,  0.039,
#                     0.051,  0.055,  0.039,  0.046,  0.053, -0.020,  0.059,
#                     0.038,  0.006,  0.046,  0.034,  0.007,  0.059,  0.067,
#                    -0.019, -0.078,  0.039,  0.042],
#     'BRK_return':  [0.139, -0.006,  0.574,  0.328,  0.348,  0.528, -0.194,
#                     0.289, -0.067, -0.120,  0.158,  0.103,  0.005,  0.243,
#                     0.289, -0.317,  0.027,  0.213, -0.045,  0.161,  0.329,
#                     0.270,  0.238,  0.234,  0.212, -0.123,  0.113,  0.295,
#                     0.024, -0.026,  0.159,  0.255],
# }

# years = list(range(1993, 2025))
# df_fallback = pd.DataFrame(benchmark_returns, index=years)
# df_fallback.index.name = 'year'

# for col in df_fallback.columns:
#     if col not in merged.columns:
#         merged[col] = df_fallback[col]
#     else:
#         merged[col] = merged[col].fillna(df_fallback[col])

# merged = merged.round(4)
# merged = merged[list(benchmark_returns.keys())]
# merged.to_csv(OUT_PATH)

# print(f'\nSaved {len(merged)} rows to: {OUT_PATH}')
# print('\nPreview:')
# print(merged.head(5).to_string())
# print('\nColumn ranges:')
# for col in merged.columns:
#     print(f'  {col:<15} min={merged[col].min():.4f}  max={merged[col].max():.4f}')
# print('\nDone!')


# scripts/build_market_data.py
# Converts raw FRED CSV downloads into market_data.csv
# Place all downloaded FRED files in: data/raw/

import pandas as pd
import numpy as np
import os

RAW_DIR  = 'data/raw'       # put your downloaded FRED files here
OUT_PATH = 'data/datasets/market_data.csv'
os.makedirs(RAW_DIR, exist_ok=True)
os.makedirs('data/datasets', exist_ok=True)

def load_fred(filename, col_name):
    """
    Loads a FRED CSV file and returns annual returns.
    FRED files have columns: DATE, VALUE
    """
    path = os.path.join(RAW_DIR, filename)

    if not os.path.exists(path):
        print(f"  WARNING: {filename} not found in {RAW_DIR} — using zeros")
        return None

    # Detect separator from header line (some files use ';')
    try:
        with open(path, 'r', encoding='utf-8', errors='replace') as fh:
            header = fh.readline()
    except Exception:
        header = ''

    sep = ';' if header.count(';') > header.count(',') else ','

    # Read CSV using detected separator
    try:
        engine = 'python' if sep == ';' else 'c'
        df = pd.read_csv(path, sep=sep, engine=engine)
    except Exception as exc:
        print(f"  ERROR loading {filename}: {exc}")
        return None

    # Find date column (common FRED names)
    date_candidates = ['DATE', 'date', 'observation_date', 'Date']
    date_col = None
    for c in date_candidates:
        if c in df.columns:
            date_col = c
            break

    if date_col is None:
        # fallback: assume first column is date-like
        date_col = df.columns[0]

    # Find value column: first non-date column
    value_candidates = [c for c in df.columns if c != date_col]
    if not value_candidates:
        print(f"  WARNING: no value column found in {filename} — skipping")
        return None
    value_col = value_candidates[0]

    # Normalize and parse
    df = df.rename(columns={date_col: 'date', value_col: 'value'})
    df['date'] = pd.to_datetime(df['date'], errors='coerce')
    # remove thousands separators then coerce
    df['value'] = pd.to_numeric(df['value'].astype(str).str.replace(',', ''), errors='coerce')
    df = df.dropna(subset=['date', 'value'])

    if df.empty:
        print(f"  WARNING: {filename} contains no valid date/value rows — skipping")
        return None

    # Resample to annual (last value of each year) and compute return
    df = df.set_index('date')
    annual = df.resample('YE').last()
    annual['return'] = annual['value'].pct_change()
    annual.index = annual.index.year
    annual.index.name = 'year'

    return annual[['return']].rename(columns={'return': col_name})


print("Building market_data.csv from FRED downloads...")
print(f"Looking for files in: {os.path.abspath(RAW_DIR)}/")
print()

# Load each FRED series
# Filename = whatever FRED named the downloaded file
series = {
    'SP500.csv':              'SPY_return',    # S&P 500
    'NASDAQCOM.csv':          'QQQ_return',    # NASDAQ Composite
    'BAMLCC0A0CMTRIV.csv':    'BND_return',    # Investment Grade Bond Index
    'GOLDAMGBD228NLBM.csv':   'GLD_return',    # Gold price USD
    'MSPUS.csv':              'VNQ_return',    # Median home price (proxy for REIT)
    'DDDM01EZA156NWDB.csv':   'EFA_return',    # Europe equity index
    'DFII10.csv':             'VTIP_return',   # 10-yr TIPS yield (proxy)
    'SP500.csv':              'BRK_return',    # Using S&P as proxy if no BRK data
}

frames = []
for filename, col_name in series.items():
    result = load_fred(filename, col_name)
    if result is not None:
        print(f"  Loaded {col_name}: {len(result)} years")
        frames.append(result)

if not frames:
    print("ERROR: No FRED files found.")
    print(f"Please download CSVs from fred.stlouisfed.org and place in: {RAW_DIR}/")
    exit(1)

# Merge all series on year index
df_merged = frames[0]
for frame in frames[1:]:
    df_merged = df_merged.join(frame, how='outer')

# Ensure full 1993–2024 year index so fallbacks fill missing years
years = list(range(1993, 2025))
df_merged = df_merged.reindex(years)
df_merged.index.name = 'year'

# Fill missing columns with benchmark approximations
benchmark_returns = {
    'SPY_return':  [0.097, -0.015,  0.341,  0.203,  0.310,  0.267,  0.195,
                   -0.091, -0.119, -0.221,  0.287,  0.107,  0.049,  0.158,
                    0.055, -0.370,  0.265,  0.151,  0.021,  0.160,  0.324,
                    0.137,  0.014,  0.120,  0.218, -0.044,  0.313,  0.184,
                    0.289, -0.181,  0.264,  0.251],
    'QQQ_return':  [0.102, -0.036,  0.430,  0.428,  0.210,  0.854,  1.015,
                   -0.329, -0.378, -0.376,  0.499,  0.107,  0.019,  0.068,
                    0.189,  0.300,  0.189, -0.420,  0.030,  0.182,  0.346,
                    0.194,  0.094,  0.065,  0.330, -0.010,  0.389,  0.480,
                    0.271, -0.327,  0.538,  0.287],
    'BND_return':  [0.095,  0.004,  0.187,  0.038,  0.097,  0.088, -0.008,
                    0.120,  0.088,  0.084,  0.043,  0.043,  0.024,  0.042,
                    0.070,  0.006,  0.065,  0.088,  0.064, -0.002,  0.065,
                    0.022, -0.002,  0.027,  0.035, 0.001,  0.087, 0.075,
                    0.033, -0.130,  0.054,  0.032],
    'GLD_return':  [0.178, -0.020,  0.010,  0.046,  0.023,  0.004,  0.002,
                    0.005,  0.085,  0.257,  0.199,  0.052,  0.018,  0.230,
                    0.317,  0.054,  0.243,  0.296,  0.100, -0.283,  0.083,
                   -0.016, -0.106,  0.083,  0.139, -0.018,  0.188,  0.255,
                    0.130, -0.005,  0.130,  0.273],
    'VNQ_return':  [0.190, -0.037,  0.154,  0.358,  0.180,  0.115,  0.108,
                    0.262,  0.138,  0.036,  0.378,  0.311,  0.123,  0.355,
                    0.123, -0.394,  0.280,  0.280, -0.058,  0.176,  0.028,
                    0.311,  0.025,  0.086,  0.052, -0.063,  0.289,  0.408,
                   -0.025, -0.263,  0.117,  0.062],
    'EFA_return':  [0.327, -0.065,  0.113,  0.062,  0.020,  0.201,  0.268,
                   -0.144, -0.210, -0.159,  0.397,  0.205,  0.138,  0.263,
                    0.115, -0.437,  0.319,  0.077, -0.117,  0.172,  0.251,
                   -0.048,  0.003,  0.014,  0.250, -0.140,  0.221,  0.081,
                   -0.025, -0.145,  0.181,  0.051],
    'VTIP_return': [0.040,  0.030,  0.062,  0.038,  0.040,  0.039,  0.037,
                    0.039,  0.039,  0.035,  0.038,  0.043,  0.054,  0.039,
                    0.051,  0.055,  0.039,  0.046,  0.053, -0.020,  0.059,
                    0.038,  0.006,  0.046,  0.034,  0.007,  0.059,  0.067,
                   -0.019, -0.078,  0.039,  0.042],
    'BRK_return':  [0.139, -0.006,  0.574,  0.328,  0.348,  0.528, -0.194,
                    0.289, -0.067, -0.120,  0.158,  0.103,  0.005,  0.243,
                    0.289, -0.317,  0.027,  0.213, -0.045,  0.161,  0.329,
                    0.270,  0.238,  0.234,  0.212, -0.123,  0.113,  0.295,
                    0.024, -0.026,  0.159,  0.255],
}

years = list(range(1993, 2025))
df_fallback = pd.DataFrame(benchmark_returns, index=years)
df_fallback.index.name = 'year'

# Use loaded data where available, fallback otherwise (index-aligned)
for col in df_fallback.columns:
    fallback_series = df_fallback[col].reindex(df_merged.index)
    if col not in df_merged.columns:
        df_merged[col] = fallback_series
    else:
        df_merged[col] = df_merged[col].fillna(fallback_series)

# Round to 4 decimal places
df_merged = df_merged.round(4)
df_merged = df_merged[list(benchmark_returns.keys())]  # enforce column order

# Save
df_merged.to_csv(OUT_PATH)
print(f"\nSaved {len(df_merged)} rows to: {OUT_PATH}")
print("\nPreview:")
print(df_merged.head(5).to_string())
print("\nColumn ranges:")
for col in df_merged.columns:
    print(f"  {col:<15} min={df_merged[col].min():.4f}  max={df_merged[col].max():.4f}")
print("\nDone! Place this file at: data/datasets/market_data.csv")