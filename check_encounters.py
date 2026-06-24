import json

with open('src/data/location-encounters.json', 'r', encoding='utf-8') as f:
    encounters = json.load(f)

ws = [e for e in encounters if e['locationId'] == 'loc_workspace']

for e in ws[:10]:
    print(f"{e['npcId']} chance:{e.get('triggerChance')} reqRel:{e.get('requiresRelationship')} minDay:{e.get('minDay')}")
