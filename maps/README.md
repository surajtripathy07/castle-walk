# Maps

Plans of the castle in this repo, inside and out. North is at the top of every drawing.

## Inside: one plan per floor

Drawn from [castle/map.json](../castle/map.json), the same map the walk is built from. Every floor sits in the same frame, so a spot on one floor is directly above its twin on the floor below. You enter by the front doors at the left edge.

- [Dungeons and basement](inside/level-b-dungeons.svg)
- [Ground floor](inside/level-0-ground.svg)
- Floors [1](inside/level-1.svg), [2](inside/level-2.svg), [3](inside/level-3.svg), [4](inside/level-4.svg), [5](inside/level-5.svg), [6](inside/level-6.svg), [7](inside/level-7.svg)
- [Tower tops](inside/level-8-tower-tops.svg)
- [Grounds near the castle](inside/castle-grounds.svg)

Each sheet has a scale bar and a key. Stairs show their treads, with an arrow pointing up. Small white circles are doors. Green diamonds are landmarks you can know a place by. A purple dashed outline is a room behind a door that is bigger or smaller than its footprint on the plan.

How sure each place is lives in `castle/map.json`, in the `cert` field:
- `BOOK`: a chapter of the books places it.
- `FAN`: it follows LukeGki's floor plans, credited in the main README.
- `OPEN`: the books leave it open, so the position is ours.
- `CONNECTOR`: a corridor or stair we added so the places join up.

`npm run map` rebuilds the map and redraws these sheets with [draw.py](draw.py), which uses the drawing code in [castle/plan.py](../castle/plan.py).

## Outside: the grounds and the country

[grounds-plan.svg](grounds-plan.svg) shows the station, the boat crossing, Hogsmeade, the lane, the gates, the drive and the Forest paths, with an inset of the grounds. [GROUNDS.md](GROUNDS.md) gives the reasoning for every position, with chapter references and a BOOK, INFERRED or OURS mark on each.

Only the grounds near the castle are built in the walk. The station, Hogsmeade, the lane and the deep Forest are plans so far, and most positions across the lake are our own guesses.
