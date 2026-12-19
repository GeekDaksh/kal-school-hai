"""Measure the notice reader on a labelled test file.

A notice counts as correct only if ALL of these match:
district, action (closed/timing), lowest class, highest class, dates
(and the start hour, for timing changes).

Usage:  python run_eval.py test_final_test.json
"""
import json
import os
import sys

from parser import parse

FIELDS = ["district", "action", "class_min", "class_max", "dates"]


def hour(x):
    return x.split("-")[0].split(":")[0] if x else None


def main(path):
    data = json.load(open(path, encoding="utf-8"))
    ok = 0
    for item in data:
        p, e = parse(item["text"]), item["expect"]
        bad = [f for f in FIELDS if p[f] != e[f]]
        if "timing" in e and hour(p["timing"]) != hour(e["timing"]):
            bad.append("timing")
        if bad:
            print(f"FAIL {item['id']}: " + ", ".join(f"{b}: got {p.get(b)} want {e.get(b)}" for b in bad))
        else:
            ok += 1
    print(f"{os.path.basename(path)}: {ok}/{len(data)} notices fully correct ({ok / len(data):.1%})")


if __name__ == "__main__":
    for p in sys.argv[1:] or sorted(f for f in os.listdir(".") if f.startswith("test_")):
        main(p)
