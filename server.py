from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
import pandas as pd
import joblib


# Global dictionary to hold the model in memory
ml_models = {}

@asynccontextmanager
async def lifespan(app: FastAPI):
    # 1. Load the model ONCE when the server starts
    print("Loading Machine Learning model into memory...")
    try:
        ml_models["sp500_predictor"] = joblib.load("models/best_model_fixed.joblib")
        print("Model loaded successfully!")
    except Exception as e:
        print(f"Error loading model: {e}")
    
    yield # The server runs and listens for requests here
    
    # 2. Clean up memory when the server shuts down
    ml_models.clear()
    print("Model unloaded. Shutting down.")

# Initialize the FastAPI app
app = FastAPI(lifespan=lifespan, title="Zetheta Financial RPG API")

# Allow Next.js (which runs on port 3000) to talk to this API (port 8000)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"], 
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/predict/today")
async def predict_today():
    """
    Endpoint that reads the latest data from the CSV and returns a prediction.
    Next.js will hit this endpoint to get the current market forecast.
    """
    if "sp500_predictor" not in ml_models:
        raise HTTPException(status_code=500, detail="Model is not loaded.")
        
    try:
        # Load the latest row of your engineered features
        df = pd.read_csv("data/datasets/sp500_features_fixed.csv").tail(1)
        
        # Drop the target column so we only have the input features
        X_new = df.drop(columns=['target'], errors='ignore')
        
        # Make the prediction
        model = ml_models["sp500_predictor"]
        prob = model.predict_proba(X_new)[0][1] # Probability of UP
        
        direction = "UP" if prob > 0.5 else "DOWN"
        
        # Return a clean JSON response for Next.js to use
        return {
            "status": "success",
            "prediction": direction,
            "confidence": round(prob * 100, 2),
            "asset": "S&P 500"
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))