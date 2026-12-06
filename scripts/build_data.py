"""Rebuild the portfolio's data files from Muna's project repositories.

Runs in GitHub Actions (weekly, on push, or by hand), so a retrained model or a
new result in a project repo shows up on the site without editing the site.

    python scripts/build_data.py            # downloads from GitHub
    python scripts/build_data.py --local DIR   # reads repo clones in DIR instead
"""
import csv, io, json, sys, urllib.request
from collections import defaultdict
from pathlib import Path

USER = "munakandel"
OUT = Path(__file__).resolve().parents[1] / "data"
LOCAL = Path(sys.argv[sys.argv.index("--local") + 1]) if "--local" in sys.argv else None


def get(repo, path):
    if LOCAL:
        return (LOCAL / repo / path).read_text(encoding="utf-8")
    url = f"https://raw.githubusercontent.com/{USER}/{repo}/HEAD/" + urllib.request.quote(path)
    with urllib.request.urlopen(url, timeout=120) as r:
        return r.read().decode("utf-8")


def rows(text):
    return list(csv.DictReader(io.StringIO(text)))


def save(name, obj):
    (OUT / name).write_text(json.dumps(obj, separators=(",", ":")), encoding="utf-8")
    print("wrote", name)


def emergency():
    repo, d = "Emergency-Detection-and-Prioritization-from-Hurricane-Tweets", "publishable_outputs/"
    models = []
    for f, kind in [("08_transformers_task1_final.csv", "transformer"), ("04_baselines_task1.csv", "baseline"),
                    ("09_transformers_task2_final.csv", "transformer"), ("05_baselines_task2.csv", "baseline")]:
        for r in rows(get(repo, d + f)):
            models.append({"task": r["Task"], "model": r["Model"], "kind": kind,
                           "acc": float(r["Test_Accuracy"]), "f1": float(r["Test_F1_macro"])})
    ranked = rows(get(repo, d + "12_emergency_ranked.csv"))
    tiers = defaultdict(int)
    tier_col = next(c for c in ranked[0] if c.lower() in ("urgency_tier", "tier"))
    for r in ranked:
        tiers[r[tier_col]] += 1
    matches = []
    for r in rows(get(repo, d + "14_semantic_matches.csv"))[:6]:
        matches.append({"need": r["emergency_tweet"], "type": r["emergency_need_type"], "tier": r["urgency_tier"],
                        "urgency": float(r["urgency_score"]), "offer": r["support_tweet"],
                        "score": float(r["final_match_score"])})
    summary = json.loads(get(repo, d + "13_experiment_summary.json"))
    lat = rows(get(repo, d + "15_inference_latency.csv"))[0]
    save("emergency.json", {"models": models, "tiers": tiers, "matches": matches, "summary": summary,
                            "latency_ms": float(lat["Mean_Latency_ms"]), "per_sec": float(lat["Throughput_tweets_per_sec"])})


def chronic():
    data = rows(get("Chronic-disease-Risk-Mapping", "GeoMap Visualization/map_data_CDC_places_model.csv"))
    by = defaultdict(lambda: {"st": "", "n": 0, "pop": 0, "high": 0, "obsHigh": 0, "hot": 0, "pHigh": 0.0})
    total = defaultdict(int)
    for r in data:
        c = by[r["CountyFIPS"].zfill(5)]
        obs, pred = r["Chronic_Risk_Class"], r["I_Chronic_Risk_Class"]
        c["st"] = r["StateAbbr"]
        c["n"] += 1
        c["pop"] += int(float(r["TotalPopulation"] or 0))
        c["high"] += pred == "High"
        c["obsHigh"] += obs == "High"
        c["hot"] += obs == "Low" and pred in ("Medium", "High")
        c["pHigh"] += float(r["P_Chronic_Risk_ClassHigh"] or 0)
        total[pred] += 1
    counties = {k: [v["n"], round(v["high"] / v["n"], 3), v["hot"], v["pop"], round(v["pHigh"] / v["n"], 3), v["st"]]
                for k, v in by.items()}
    save("chronic.json", {"fields": ["tracts", "share_high", "hotspots", "population", "mean_p_high", "state"],
                          "tracts": len(data), "predicted": total, "counties": counties})


def hospitals():
    rows_ = json.loads(get("hospital-recommendation-app-django", "hosp_rec_app/fixtures/hospitals.json"))
    pts = []
    for r in rows_:
        f = r["fields"]
        if f.get("hosLat") and f.get("hosLong"):
            pts.append([round(f["hosLat"], 4), round(f["hosLong"], 4), 1 if f.get("hosType") == "Government" else 0,
                        len(f.get("hosSpec") or [])])
    save("hospitals.json", {"count": len(pts), "points": pts})


def nsl():
    m = json.loads(get("nepali-sign-language", "results/metrics.json"))
    letters = rows(get("nepali-sign-language", "results/per_letter.csv"))
    keep = {k: v for k, v in m.items() if not isinstance(v, (list, dict))}
    keep["letters"] = [[r["letter"], r["romanization"], r["kind"], float(r["accuracy_on_unseen_signers"])] for r in letters]
    save("nsl.json", keep)


if __name__ == "__main__":
    OUT.mkdir(exist_ok=True)
    failed = []
    for step in (emergency, chronic, hospitals, nsl):
        try:
            step()
        except Exception as e:      # keep the last good file if one repo is unreachable
            failed.append(f"{step.__name__}: {e}")
    for f in failed:
        print("::warning::could not refresh", f)
