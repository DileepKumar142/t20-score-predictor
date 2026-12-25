import json
import joblib, pandas as pd, torch
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field
from common import add_features, make_net

art = joblib.load("artifacts/models.joblib")
info = json.load(open("artifacts/metrics.json"))
net = make_net()
net.load_state_dict(torch.load("artifacts/net.pt", weights_only=True))
net.eval()
app = FastAPI()

class State(BaseModel):
    score: int = Field(ge=0, le=300)
    wickets: int = Field(ge=0, le=9)
    balls: int = Field(ge=36, le=119)
    last30: int = Field(ge=0, le=150)
    venue_avg: float = Field(ge=80, le=250)

@app.post("/predict")
def predict(s: State):
    if s.last30 > s.score:
        raise HTTPException(422, "Runs in last 5 overs cannot exceed the score")
    X = add_features(pd.DataFrame([s.model_dump()]))
    out = {n: m.predict(X)[0] for n, m in art["models"].items()}
    with torch.no_grad():
        z = net(torch.tensor(art["scaler"].transform(X), dtype=torch.float32)).item()
    out["Neural Network"] = z * art["sd"] + art["mu"]
    out = {n: max(s.score, round(float(v))) for n, v in out.items()}
    return {**info, "predictions": out}
