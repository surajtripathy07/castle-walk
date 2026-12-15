# Castle walk

A Hogwarts you can walk through in a browser, built for a phone.

![Walking up the Great Hall under the floating candles](media/great-hall.gif)

**An unofficial, non-commercial fan project.** It is not affiliated with or endorsed by J.K. Rowling or Warner Bros., who own the names and the world. It contains no book text and no film art.

Made by Suraj Tripathi: [GitHub](https://github.com/surajtripathy07), [surajtripathi.info](https://surajtripathi.info)

## A look around

Each picture links to a sharper video.

| | | |
|---|---|---|
| [![The castle in the morning](media/above.gif)](media/above.mp4)<br>The castle and its lake, in the morning | [![Boats on the lake](media/boats.gif)](media/boats.mp4)<br>Crossing the lake by night | [![The Fat Lady](media/fat-lady.gif)](media/fat-lady.mp4)<br>"Take me" leads to the Fat Lady |
| [![The kitchens](media/kitchens.gif)](media/kitchens.mp4)<br>Through the painting, into the kitchens | [![Divination](media/divination.gif)](media/divination.mp4)<br>Up the ladder into Divination | [![The Moon](media/moon.gif)](media/moon.mp4)<br>A telescope on the Astronomy Tower |
| [![The Room of Requirement](media/room-of-requirement.gif)](media/room-of-requirement.mp4)<br>The Room of Requirement | [![Through the round hole](media/gryffindor.gif)](media/gryffindor.mp4)<br>Through the round hole to the Gryffindor common room | [![The headmaster's office](media/headmaster.gif)](media/headmaster.mp4)<br>A knock, and into the headmaster's office |
| [![The snake tap](media/snake-tap.gif)](media/snake-tap.mp4)<br>The tap with the snake, in Moaning Myrtle's bathroom | [![The screaming book](media/library-book.gif)](media/library-book.mp4)<br>The book that screams, in the library | [Great Hall as a video](media/great-hall.mp4) |

The recordings come from the pages themselves at phone size, drawn frame by frame. The flight over the castle and the boat crossing are sped up.

## Run it

You need [Node.js](https://nodejs.org) 20.11 or later. The built pages are in `site/`, so there is nothing to install.

```
npm start
```

Open http://localhost:8080. To walk on your phone, put it on the same Wi-Fi and run this instead. It prints the address to open:

```
npm start -- --phone
```

The first visit takes about a minute to prepare. Later visits are much quicker.

## Walk

- **Thumb:** push the circle to walk, push further to run, and drag anywhere else to look.
- **Take me:** choose a place from the list and it leads you there. Pause, or push the circle to take over.
- **Double tap:** look at a stair or a corridor and tap twice to walk on that way. One tap on the floor walks to that spot.
- **Mini map:** tap the small round map for the plan of every floor.
- **Keyboard:** W A S D or the arrow keys, hold Shift to run, drag to look.

Some things answer a touch: the telescopes, the brass planets, the pear. The outside is a page of its own, with seven places to stand and three hours of the day.

## What is open

- **You can go in:** the Entrance Hall, Great Hall, Kitchens, Room of Requirement, Divination, Astronomy Tower, Owlery, courtyard, battlements, trophy room, gallery of armour, the dungeon passage, and the stairs and corridors of all seven floors. The Owlery and the trophy room are still bare.
- **Behind a word or a touch:** the Gryffindor common room, through the round hole behind the Fat Lady; the headmaster's office, past the gargoyle and up the moving stair; Moaning Myrtle's bathroom, with the snake on one tap; the library, where one book screams. The passwords are made up for this project.
- **Still shut:** the Ravenclaw, Hufflepuff and Slytherin common rooms, the hospital wing, the prefects' bathroom, the classrooms and the teachers' rooms. Their doors stand in the right corridors and do not open. The dormitories and their stair are not built.
- **Not built:** the secret ways behind tapestries, the passages that lead out of the castle, and the people. You cannot walk from the inside to the outside page.

## Maps

[maps/](maps/README.md) holds the plans: [one sheet per floor](maps/README.md#inside-one-plan-per-floor), drawn from the same map the walk uses, and [the grounds and the country round them](maps/grounds-plan.svg), with [the reasoning behind each position](maps/GROUNDS.md). Outside the grounds, the station, Hogsmeade, the lane and the deep Forest aren't built yet. Most positions across the lake are our own guesses.

## How it is made

- **One map.** `castle/build_map.py` writes `castle/map.json`: 196 places and 213 links between them, in metres, each with the book and chapter it rests on. `castle/check.py` walks the map and fails if a door, a stair or a walk from the books does not fit.
- **Drawn by code.** The page builds the castle from that map with [three.js](https://threejs.org), a piece at a time as you come near. Most stone, furniture, paintings and all sound are made by arithmetic.
- **Two finished rooms.** The Great Hall and the Room of Requirement have their own source in `hall/` and are fitted into the castle when it is built.
- **The outside.** `castle/outside` has its own version of the map, with the lake and shore moved. Its light is worked out in advance and stored in the page.

To build it again (Python 3 as well, for the map):

```
npm install
npm run map
npm run build
```

Working out the outside light again (`castle/outside/tools/bake-f.mjs`) and repainting the Fat Lady (`castle/app/tools/portrait.mjs`) also need Google Chrome.

## Credits

**Layout: [LukeGki](https://hogwartslukegki.wordpress.com/).** Parts of the room layout follow LukeGki's Hogwarts floor plans and research where the books leave it open. In `castle/map.json` those entries are marked `"cert": "FAN"`: 32 places, 19 links, 4 landmarks and 3 wall niches. Three of the places are hidden stairs, which are listed a second time under `hiddenWays`. None of LukeGki's images or text are here. That work is LukeGki's, all rights reserved. LukeGki is not affiliated with this project.

**The world:** Harry Potter and Hogwarts are by J.K. Rowling. Names and world belong to J.K. Rowling and Warner Bros.

**Code, textures and data by others:**

| What | From | Licence |
|---|---|---|
| three.js | [mrdoob/three.js](https://github.com/mrdoob/three.js) | MIT |
| Star positions | [d3-celestial](https://github.com/ofrohn/d3-celestial) by Olaf Frohn | BSD 3-Clause |
| Nine surface textures and the Milky Way photograph | [Poly Haven](https://polyhaven.com) | CC0 |
| The stag, reduced to points of light | [Quaternius](https://poly.pizza/m/tQdzbZ1Cmw) | CC0 |

[THIRD_PARTY.md](THIRD_PARTY.md) lists every file, its author and the licence texts.

## Licence

[MIT](LICENSE). It covers the code, and the models and artwork made for this project.

It does not cover:

- the names and world of Harry Potter
- LukeGki's plans
- the third-party files above, which keep their own licences
