"""Train ML + DL models. Uses data/deliveries.csv (Cricsheet columns) if present, else synthetic data."""
import copy, json, os
import joblib, numpy as np, pandas as pd, torch
from sklearn.ensemble import GradientBoostingRegressor, RandomForestRegressor
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_absolute_error, r2_score
from sklearn.preprocessing import StandardScaler
from common import add_features, make_net

rng = np.random.default_rng(42)
torch.manual_seed(42)

def synthetic(n=1500):
    rows = []
    for m in range(n):
        venue, form = rng.integers(140, 186), rng.normal(1, 0.12)
        score, wk, hist, start = 0, 0, [], len(rows)
        for b in range(1, 121):
            phase = 1.0 if b <= 36 else 0.92 if b <= 90 else 1.28
            rate = venue / 120 * form * phase * (1 - 0.045 * wk)
            out = rng.random() < (0.042 if b <= 90 else 0.075)
            runs = 0 if out else min(int(rng.poisson(rate)), 6)
            wk, score = wk + int(out), score + runs
            hist.append(runs)
            if b >= 36:
                rows.append((m, score, wk, b, sum(hist[-30:]), venue))
            if wk == 10:
                break
        rows[start:] = [r + (score,) for r in rows[start:]]
    return pd.DataFrame(rows, columns=["match", "score", "wickets", "balls", "last30", "venue_avg", "total"])

def cricsheet(path):
    d = pd.read_csv(path, low_memory=False)
    d = d[d.innings == 1].copy()
    d["runs"] = d.runs_off_bat + d.extras
    d["legal"] = d.wides.isna() & d.noballs.isna()
    out = []
    for m, g in d.groupby("match_id", sort=False):
        score, balls, wk = g.runs.cumsum(), g.legal.cumsum(), g.wicket_type.notna().cumsum()
        if balls.iloc[-1] < 120 and wk.iloc[-1] < 10:
            continue  # rain-shortened or incomplete
        s = pd.DataFrame({"score": score, "wickets": wk, "balls": balls, "legal": g.legal})
        s = s[s.legal].copy()
        s["last30"] = s.score - s.score.shift(30, fill_value=0)
        s["match"], s["venue"], s["total"] = m, g.venue.iloc[0], score.iloc[-1]
        out.append(s[s.balls >= 36])
    return pd.concat(out, ignore_index=True)

real = os.path.exists("data/deliveries.csv")
df = cricsheet("data/deliveries.csv") if real else synthetic()

# split by match so balls from one innings never appear in two sets
ids = rng.permutation(df["match"].unique())
a, b = int(.7 * len(ids)), int(.85 * len(ids))
tr, va, te = (df[df["match"].isin(x)].copy() for x in (ids[:a], ids[a:b], ids[b:]))

if real:  # venue average from training matches only
    per_match = tr.drop_duplicates("match")
    avg = per_match.groupby("venue").total.mean()
    for part in (tr, va, te):
        part["venue_avg"] = part.venue.map(avg).fillna(per_match.total.mean())

Xtr, Xva, Xte = (add_features(p) for p in (tr, va, te))
models = {
    "Linear Regression": LinearRegression(),
    "Random Forest": RandomForestRegressor(n_estimators=80, min_samples_leaf=20, n_jobs=-1, random_state=42),
    "Gradient Boosting": GradientBoostingRegressor(n_estimators=150, random_state=42),
}
for m in models.values():
    m.fit(Xtr, tr.total)

# deep learning model
sc = StandardScaler().fit(Xtr)
mu, sd = tr.total.mean(), tr.total.std()
T = lambda x: torch.tensor(np.asarray(x), dtype=torch.float32)
x, y = T(sc.transform(Xtr)), T((tr.total - mu) / sd).view(-1, 1)
net = make_net()
opt = torch.optim.Adam(net.parameters(), lr=0.003)
best, best_state = 1e9, None
for epoch in range(30):
    net.train()
    for i in torch.randperm(len(x)).split(512):
        opt.zero_grad()
        torch.nn.functional.smooth_l1_loss(net(x[i]), y[i]).backward()
        opt.step()
    net.eval()
    with torch.no_grad():
        mae = mean_absolute_error(va.total, net(T(sc.transform(Xva))).numpy().ravel() * sd + mu)
    if mae < best:
        best, best_state = mae, copy.deepcopy(net.state_dict())
net.load_state_dict(best_state)

def predict(name, X):
    if name == "Neural Network":
        with torch.no_grad():
            return net(T(sc.transform(X))).numpy().ravel() * sd + mu
    return models[name].predict(X)

metrics = {}
for name in [*models, "Neural Network"]:
    metrics[name] = {
        "val_mae": round(float(mean_absolute_error(va.total, predict(name, Xva))), 2),
        "test_mae": round(float(mean_absolute_error(te.total, predict(name, Xte))), 2),
        "test_r2": round(float(r2_score(te.total, predict(name, Xte))), 3),
    }
best_name = min(metrics, key=lambda k: metrics[k]["val_mae"])

os.makedirs("artifacts", exist_ok=True)
joblib.dump({"models": models, "scaler": sc, "mu": mu, "sd": sd}, "artifacts/models.joblib")
torch.save(net.state_dict(), "artifacts/net.pt")
json.dump({"best": best_name, "data": "cricsheet" if real else "synthetic", "metrics": metrics},
          open("artifacts/metrics.json", "w"), indent=2)
print(json.dumps(metrics, indent=2), "\nBest:", best_name)
