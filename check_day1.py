import json
from collections import Counter
with open('src/data/location-encounters.json', 'r', encoding='utf-8') as f:
    encounters = json.load(f)

ws = [e for e in encounters if e['locationId'] == 'loc_workspace']
day1 = [e for e in ws if e.get('minDay') is None or e.get('minDay', 0) <= 1]
print(f"Total workspace encounters: {len(ws)}")
print(f"Available on Day 1: {len(day1)}")
