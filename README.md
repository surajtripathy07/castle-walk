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

| | | | |
|---|---|---|---|
| ![The front of the castle at night](media/castle-front.jpg)<br>The front of the castle, from the drive | ![The Ravenclaw common room](media/ravenclaw.jpg)<br>The Ravenclaw common room | ![Potions](media/potions.jpg)<br>Potions, in the dungeons | ![Fawkes on his perch](media/fawkes.jpg)<br>Fawkes, in the headmaster's office |

At Christmas:

| | | |
|---|---|---|
| [![The castle in snow at sunset](media/xmas-sunset.gif)](media/xmas-sunset.mp4)<br>The castle in snow at sunset | [![Snow on the roofs](media/xmas-roofs.gif)](media/xmas-roofs.mp4)<br>Snow on the roofs | [![The Great Hall at Christmas](media/xmas-hall.gif)](media/xmas-hall.mp4)<br>The Great Hall at Christmas |

The recordings above show an earlier build, so some rooms look different now. They come from the pages themselves at phone size, drawn frame by frame. The flight over the castle and the boat crossing are sped up.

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

- **Thumb:** push the circle gently to stroll, all the way to run, and drag anywhere else to look.
- **Take me:** choose a place from the list and it leads you there. Pause, or push the circle to take over.
- **Broom:** out in the grounds, tap it to rise, push the circle to fly the way you look, and tap Land to come down. You can land on the Astronomy Tower and take off from it again.
- **Double tap:** look at a stair or a corridor and tap twice to walk on that way. One tap on the floor walks to that spot.
- **Mini map:** the way you face is always up. Tap the small round map for the plan of every floor.
- **Christmas:** the castle is dressed for Christmas, with snow outside. Tap the holly to put the ordinary castle back, and again for Christmas.
- **Keyboard:** W A S D or the arrow keys to run, hold Shift to walk, drag to look. On the broom, Space climbs and Shift sinks.

Some things answer a touch: the telescopes, the brass planets, the pear, and eight books in the library. The front doors lead out to the grounds.

## What is open

- **Take me** lists 70 places inside the castle. You can go into 61 of them, eight are things to look at, and one is still shut. Out in the grounds it lists 13 more.
- **All four common rooms, each with its dormitories:** Gryffindor; Ravenclaw, where the knocker asks a riddle; Hufflepuff; and Slytherin. The passwords and riddles are made up for this project.
- **Rooms:** the Great Hall, the Kitchens, the library, the hospital wing, the headmaster's office, the teachers' rooms, the classrooms, the bathrooms, the Owlery, the Astronomy Tower and the Room of Requirement.
- **Below the school:** the Chamber of Secrets, and the rooms under the trapdoor.
- **Fifteen secret ways**, behind tapestries, panels, statues and a mirror. The ways that lead out of the school stop before the end.
- **The grounds:** walk out of the front doors to the drive and the gates, the gamekeeper's cabin, the boats in their harbour under the castle, the paddock with its hippogriffs, two clearings in the Forest, the Whomping Willow, which hits back, the beech by the lake, greenhouse three and the Quidditch pitch.
- **Still shut:** the classroom where the mirror stood, for most of the year, and the door to the vegetable patch.
- **Night, morning and dusk:** the round button at the top left picks the hour, or lets it turn by itself. The rooms and the views from the windows follow it.
- **Signs of life:** hippogriffs that bow, spiders and a lost car in the Forest's hollow, ghosts, a pixie loose in the Defence classroom, Peeves, the caretaker's cat, owls in the Owlery, suits of armour that stir, and portraits that turn their heads and blink.
- **Not built:** the students and teachers. Only one of the five moving stairs on the map moves. The station and the village stand across the lake, but only to look at. The tunnel under the Willow isn't built.

## Maps

[maps/](maps/README.md) holds the plans: [one sheet per floor](maps/README.md#inside-one-plan-per-floor), drawn from the same map the walk uses, and [the grounds and the country round them](maps/grounds-plan.svg), with [the reasoning behind each position](maps/GROUNDS.md). Outside the grounds, the station, Hogsmeade and the lane are only scenery so far. Most positions across the lake are our own guesses.

## How it is made

- **One map.** `castle/build_map.py` writes `castle/map.json`: 196 places and 213 links between them, in metres, each with the book and chapter it rests on. `castle/check.py` walks the map and fails if a door, a stair or a walk from the books does not fit.
- **Drawn by code.** The page builds the castle from that map with [three.js](https://threejs.org), a piece at a time as you come near. Most stone and furniture, and all sound but one scream and one old carol, are made by arithmetic. Most paintings on the walls are real ones, from museums.
- **Finished rooms.** The Great Hall, the Room of Requirement, the Gryffindor common room with its two dormitories, the headmaster's office and the library have their own source in `hall/`. They are fitted into the castle when it is built. `castle/app/tools/rooms.json` lists the newer ones.
- **The outside.** `castle/outside` holds an earlier study of the grounds, with the lake and shore moved and three hours of the day. The grounds you walk in grew out of it. `npm run build:outside` still builds it, but it is not on the website.

To build it again (Python 3 as well, for the map):

```
npm install
npm run map
npm run build
```

Working out that study's light again (`castle/outside/tools/bake-f.mjs`) and repainting the Fat Lady (`castle/app/tools/portrait.mjs`) also need Google Chrome.

## Visits

The website counts visits with Google Analytics: pages opened, how long the castle took to open, which places were reached, and errors. Nothing is counted when you run it yourself. Add `?notrack` to the address to be left out.

## Credits

**Layout: [LukeGki](https://hogwartslukegki.wordpress.com/).** Parts of the room layout follow LukeGki's Hogwarts floor plans and research where the books leave it open. In `castle/map.json` those entries are marked `"cert": "FAN"`: 32 places, 19 links, 4 landmarks and 3 wall niches. Three of the places are hidden stairs, which are listed a second time under `hiddenWays`. None of LukeGki's images or text are here. That work is LukeGki's, all rights reserved. LukeGki is not affiliated with this project.

**The world:** Harry Potter and Hogwarts are by J.K. Rowling. Names and world belong to J.K. Rowling and Warner Bros.

**Code, textures and data by others:**

| What | From | Licence |
|---|---|---|
| three.js | [mrdoob/three.js](https://github.com/mrdoob/three.js) | MIT |
| Star positions | [d3-celestial](https://github.com/ofrohn/d3-celestial) by Olaf Frohn | BSD 3-Clause |
| Twenty surface textures, a fern and the Milky Way photograph | [Poly Haven](https://polyhaven.com) | CC0 |
| Photographs of grass, leaves and pine needles | [ambientCG](https://ambientcg.com) | CC0 |
| The scream in the library | [UncleSigmund, Freesound, by way of Wikimedia Commons](https://commons.wikimedia.org/wiki/File:UncleSigmund_-_ahhh_(cc0)_(freesound).mp3) | CC0 |
| The stag, reduced to points of light | [Quaternius](https://poly.pizza/m/tQdzbZ1Cmw) | CC0 |
| The bodies and faces of the ghosts and Peeves | [MakeHuman](https://github.com/makehumancommunity/makehuman) | CC0 |
| 124 paintings on the castle walls | [Cleveland Museum of Art](https://www.clevelandart.org/open-access) | CC0 |
| 30 portraits in the headmaster's office | [The Metropolitan Museum of Art](https://www.metmuseum.org/about-the-met/policies-and-documents/open-access) | CC0 |
| Six paintings, by Franz Xaver Winterhalter, Joshua Reynolds, Thomas Duncan, Amélie Lundahl and Eduard von Grützner (two) | [Wikimedia Commons](https://commons.wikimedia.org) | Public domain |

[THIRD_PARTY.md](THIRD_PARTY.md) lists every file, its author and the licence texts.

## Licence

[MIT](LICENSE). It covers the code, and the models and artwork made for this project.

It does not cover:

- the names and world of Harry Potter
- LukeGki's plans
- the third-party files above, which keep their own licences
