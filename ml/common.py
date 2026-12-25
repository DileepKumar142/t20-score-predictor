import torch.nn as nn

FEATURES = ["score", "wickets", "balls", "last30", "venue_avg", "crr", "balls_left"]

def add_features(d):
    d["crr"] = d["score"] * 6 / d["balls"]
    d["balls_left"] = 120 - d["balls"]
    return d[FEATURES]

def make_net():
    return nn.Sequential(nn.Linear(len(FEATURES), 64), nn.ReLU(), nn.Dropout(0.1),
                         nn.Linear(64, 32), nn.ReLU(), nn.Linear(32, 1))
