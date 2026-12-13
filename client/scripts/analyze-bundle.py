"""Показує, з яких пакетів складаються chunks збірки.

    ANALYZE=json npx vite build && python3 scripts/analyze-bundle.py [шаблон-імені-chunk ...]
"""
import collections
import json
import re
import sys

data = json.load(open("stats.json"))
parts, metas = data["nodeParts"], data["nodeMetas"]
aggregate = collections.defaultdict(lambda: collections.defaultdict(int))
for meta in metas.values():
    for chunk, part_uid in meta["moduleParts"].items():
        match = re.search(r"node_modules/((?:@[^/]+/)?[^/]+)", meta["id"])
        aggregate[chunk][match.group(1) if match else "код застосунку"] += parts[part_uid]["renderedLength"]

patterns = sys.argv[1:] or [r"assets/(index|react|router)-"]
for chunk in sorted(aggregate, key=lambda c: -sum(aggregate[c].values())):
    if any(re.search(p, chunk) for p in patterns):
        print(f"\n== {chunk}: {sum(aggregate[chunk].values()) / 1024:.0f} кБ")
        for package, size in sorted(aggregate[chunk].items(), key=lambda x: -x[1])[:10]:
            print(f"   {size / 1024:7.1f} кБ  {package}")
