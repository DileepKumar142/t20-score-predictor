# T20 first-innings score predictor
React (5173) -> Node/Express (5000) -> FastAPI (8000) -> ML + DL models

## Run (3 terminals; Python 3.10+, Node 18+)
1. cd ml && pip install -r requirements.txt && python train.py && uvicorn api:app --port 8000
2. cd server && npm install && npm start
3. cd client && npm install && npm run dev   # open http://localhost:5173

## Real data
Download the T20 "CSV (Ashwin)" zip from cricsheet.org, combine the ball-by-ball files
(not the *_info.csv files) into ml/data/deliveries.csv, then run train.py again.
Without it, the models train on simulated matches, so accuracy says nothing about real cricket.

Combine script (run inside the extracted folder):
    import glob, pandas as pd
    files = [f for f in glob.glob("*.csv") if not f.endswith("_info.csv")]
    pd.concat(map(pd.read_csv, files)).to_csv("deliveries.csv", index=False)

## Models
Linear Regression, Random Forest, Gradient Boosting (ML); feed-forward neural network in PyTorch (DL).
Best model is picked on validation MAE and reported on a separate test set, split by match.
