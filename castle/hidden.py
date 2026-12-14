# Hidden ways, far places, pockets and moving stairs. Run by build_map.py, which supplies the helpers.
SHUT = 'closed for now'


def shortcut(id, name, lo, hi, rect, a, pa, b, pb, cite, cert, why, seen, opening, through, saves, short, shape='switchback', length=None):
    """A stair or passage inside the castle with a hidden door at each end. The two ends are fixed; the inside is a pocket."""
    if lo == hi:
        place(id, name, lo, 'secret', rect, '', cite, cert, why, h=3, short=short)
        link(a, id, pa, 'secret', cite, cert, reliable=False, trick=opening); link(id, b, pb, 'secret', cite, cert, reliable=False, trick=opening)
    else: stair(id, name, lo, hi, rect, pa, pb, a, b, cite, cert, why, '', run=round(FLOOR * (hi - lo) / .2 * .26, 2) if lo > 0 else None, linkkind='secret', reliable=False, trick=opening, shape=shape, short=short)
    P[id]['space'] = 'pocket'
    if length: P[id]['stair']['length'] = length
    fa, fb = (face(P[a]['rect'], pa), face(P[b]['rect'], pb))
    hidden(id, name, a, *pa, fa, seen, opening, through, ('place', b, *pb, turn(fb)), f'Same way back: the other end opens from inside onto {P[b]["name"]}', 'open', cite, cert, why, shorter=saves)


def face(r, p):
    """Which wall of rect r the point stands in."""
    d = dict(left=abs(p[0] - r[0]), right=abs(p[0] - r[1]), front=abs(p[1] - r[2]), back=abs(p[1] - r[3]))
    return min(d, key=d.get)


turn = lambda s: dict(left='right', right='left', front='back', back='front')[s]

TAP = 'Pull the tapestry aside'
shortcut('h_tapestry', 'The trick-step stair', 2, 4, (1, 11, 53.4, 56.8), 'back_gallery2', (6, 56.8), 'back_gallery4', (6, 56.8), 'B4 c25, B4 c12, B6 c14, B5 c11', B,
         'A tapestry about halfway along the corridor one floor below the prefects\' bathroom; the stair goes down two floors, so fourth to second', 'A tapestry', TAP, 'A narrow stair, two floors, with a step that vanishes halfway: jump it', (('back_gallery4', (-7.35, 56.8)), ('back_gallery2', (-2.35, 56.8))), 'Trick stair', length=14.69)
shortcut('h_vanishing', 'The shortcut by the stair head', 5, 7, (-33, -19, 35.6, 39), 'north5', (-18.5, 39), 'north7', (-18.5, 39), 'B6 c28', O,
         'In sight of the marble stair, a vanishing step halfway, a tapestry at the foot. Floors not stated', 'A tapestry', TAP, 'A concealed stair, no longer than one flight, that comes out two floors down; a step vanishes halfway', (('front_gallery7', (-7.35, 44)), ('front_gallery5', (-7.35, 44))), 'Hidden stair', length=14.69)
shortcut('h_battle', 'The tapestry stair near the trolls', 6, 7, (17, 20.4, 44, 56.8), 'gallery6', (17, 47), 'south7', (18.7, 44), 'B7 c32', F,
         'Behind a tapestry round the corner from the corridor near the Room; another tapestry at the foot. One floor, seventh to sixth; the book gives no floors', 'A tapestry', TAP, 'A short stair, a tapestry at top and bottom', None, 'Tapestry stair')
shortcut('h_solidwall', 'The door that looks like wall', -1, 1, (-23.1, -19.7, 16.5, 27), 'dungeon_passage', (-19.7, 18), 'link1', (-23.1, 18), 'B6 c19', O,
         'It looks like solid wall, and leads directly to Potions. Where it starts is not stated', 'Plain stone wall', 'Walk straight at it', 'A stair down past the ground floor to the dungeons', None, 'Wall door')
shortcut('h_fourth', 'The fourth-floor dodge', 4, 6, (34, 48, 53.4, 56.8), 'back_gallery4', (36, 56.8), 'middle6', (36, 56.8), 'B6 c18', O,
         'Taken when Peeves jams a door on the fourth floor, on the way up to the Fat Lady. Nothing more is told', 'A hanging', 'OPEN: lift the hanging (no book says)', 'A stair up', None, 'Hanging')
shortcut('h_panel', 'The sliding panel', 3, 4, (-33, -19, 35.6, 39), 'north3', (-31.5, 39), 'north4', (-20.5, 39), 'B1 c7, B6 c23', F,
         'Third floor to fourth. Percy takes the first years through a sliding panel; years later Harry dives into a shortcut on the third floor to miss Peeves. One way serves both; the books give no floor for Percy\'s', 'Panelled wall', 'Slide the panel', 'A stair up one floor', None, 'Sliding panel', shape='straight')
shortcut('h_percy', 'Percy\'s tapestry', 5, 6, (8.6, 12, 46, 56.8), 'gallery5', (12, 47.5), 'gallery6', (12, 55), 'B1 c7', F,
         'Fifth floor to sixth. The second hidden doorway of the first night, behind a hanging tapestry; the book gives no floor', 'A tapestry', TAP, 'A stair up one floor', None, 'Percy\'s tapestry')
shortcut('h_charms', 'The hidden passage to Charms', 3, 3, (74, 77, 44, 118), 'backrow3', (75.5, 118), 'south3', (75.5, 44), 'B1 c9', B,
         'Behind a tapestry, after the armour gallery; comes out near the Charms classroom, a long way from the trophy room', 'A tapestry', 'Go straight through the tapestry', 'A long dark passage on one level', None, 'Hidden passage')
shortcut('h_fireworks', 'The door behind the tapestry', 2, 2, (-64.6, -62, 15.5, 44), 'west2', (-63.3, 15.5), 'north2', (-62, 41.5), 'B5 c28', O,
         'A concealed door a little way along the corridor one floor below the Defence office. Where it leads is not told', 'A tapestry', TAP, 'A narrow passage', None, 'Tapestry door')
shortcut('h_filch', 'Filch\'s tapestry', 1, 1, (-64.6, -62, 10.5, 44), 'west1', (-62, 13), 'north1', (-62, 41.5), 'B2 c8', O,
         'Filch comes out of it into a corridor above the ground floor. Floor not stated; first, because the office lies on a floor below', 'A tapestry', TAP, 'A narrow passage', None, 'Tapestry')

# Doors in the open castle that only open for those who know.
for i, nm, at, pt, fc, seen, opn, thr, far, back, cite, cert, why in [
    ('d_pear', 'The kitchen painting', 'kitchen_corridor', (11.5, 20), 'right', 'A giant painting of a silver fruit bowl', 'Tickle the pear until it turns into a handle', 'A doorway', ('place', 'kitchens', 11.5, 20, 'right'), 'Push the door from inside', 'B4 c21', B, 'In the corridor of food paintings'),
    ('d_slytherin', 'The Slytherin wall', 'dungeon_last', (-50, 123), 'back', 'Plain wet wall', 'Say the password', 'A stone door slides open', ('place', 'slytherin', -50, 123, 'back'), 'The door opens from inside', 'B2 c12', B, 'Deep in the dungeons'),
    ('d_fatlady', 'The portrait hole', 'fat_lady_corridor', (-100, 104), 'back', 'The portrait of the Fat Lady', 'Give her the password', 'A round hole: climb through', ('place', 'gryffindor', -100, 104, 'back'), 'Push the portrait open', 'B1 c7', B, 'At the end of the corridor'),
    ('d_eagle', 'The eagle knocker', 'raven_stair', (-67.5, -4), 'front', 'A door with nothing to turn or unlock', 'Knock and answer the eagle\'s question', 'A doorway', ('place', 'ravenclaw', -67.5, -4, 'front'), 'Opens from inside', 'B7 c29', B, 'At the top of the spiral stair'),
    ('d_prefects', 'The prefects\' door', 'south5', (36, 44), 'back', 'A plain door', 'Say the password', 'A doorway', ('place', 'prefect_bath', 36, 44, 'back'), 'Opens from inside', 'B4 c23', B, 'On the left past Boris, four doors along'),
    ('d_gargoyle', 'The gargoyle', 'gargoyle_corridor', (117, 86), 'right', 'One ugly stone gargoyle against the wall', 'Say the password: it leaps aside and the wall splits', 'A stair that carries you up in circles', ('place', 'headmaster', 122, 86, 'right'), 'The stair brings you down; the wall opens from inside', 'B6 c10', B, 'Halfway along Dumbledore\'s corridor'),
    ('d_requirement', 'The Room of Requirement', 'barnabas', (45, 51.5), 'left', 'A blank stretch of wall opposite the trolls', 'Walk past three times thinking hard of what you need', 'A door appears', ('place', 'requirement', 44.4, 51.5, 'left'), 'The same door, from inside', 'B5 c18', B, 'Facing the tapestry of Barnabas')]:
    hidden(i, nm, at, *pt, fc, seen, opn, thr, far, back, 'open', cite, cert, why, kind='door')

# Ways that leave the castle's coordinates. Each far place has its own origin and can be built or changed alone.
OUT = lambda p: ('world', *p)
hidden('w_chamber', 'The tap that never worked', 'myrtle', -82, 26, 'left', 'A row of sinks; a tiny snake scratched on one copper tap', 'Speak to the snake in Parseltongue: the tap spins and the sink sinks away', 'A wide pipe: a long, steep, winding slide', OUT(('chamber_of_secrets', (0, 0, 0), 'back')), 'A phoenix carries you up the pipe; in ours, hold a tail feather at the pipe\'s mouth', SHUT, 'B2 c16', B, 'In Moaning Myrtle\'s bathroom')
hidden('w_trapdoor', 'The trapdoor', 'forbidden', 89, 41.5, 'back', 'A trapdoor under a three-headed dog', 'Play it music, lift the ring', 'A drop in the dark onto something soft', OUT(('under_the_trapdoor', (0, 0, 0), 'back')), 'Brooms from the chamber of keys lift you back up through the trapdoor', SHUT, 'B1 c16', B, 'Third floor, in the corridor that is out of bounds')
hidden('w_honeydukes', 'The one-eyed witch', 'middle3', 38.5, 61.8, 'back', 'The one-eyed witch, in stone', 'Tap the hump with your wand and say the word: the hump opens', 'A stone slide, then a long earthy passage', OUT(('honeydukes', (0, 0, 0), 'front')), 'Back along the passage, climb the slide, tap the hump from inside', SHUT, 'B3 c10', B, 'Third floor, in the middle of her corridor')
hidden('w_willow', 'The knot on the Willow', 'willow', -167, -191, 'back', 'A lone tree that hits anyone who comes near', 'Press the right knot and the tree goes still', 'A gap in the roots, then a very low tunnel: crawl', OUT(('shrieking_shack', (0, 0, 0), 'back')), 'Back down the tunnel; press the knot from below', SHUT, 'B3 c17', B, 'At the roots of the Whomping Willow')
hidden('w_hogshead', 'The tunnel to the Hog\'s Head', 'requirement', 27, 56, 'left', 'A small door, there only when the Room is asked for a way out', 'Need it: the Room makes the tunnel', 'A few steps down, then a long lamp-lit passage with a worn earth floor', OUT(('hogs_head', (0, 0, 0), 'front')), 'Through the girl\'s portrait over the bar\'s mantelpiece', SHUT, 'B7 c29', B, 'From inside the Room of Requirement')
hidden('w_mirror', 'The big mirror', 'north4', -44, 44, 'back', 'A very large mirror', 'OPEN: no book says how it opened; ours swings out', 'A roomy passage, blocked by fallen rock', OUT(('mirror_passage', (0, 0, 0), 'back')), 'Back out through the mirror', 'caved in', 'B3 c10, B5 c17', B, 'On the fourth floor')
hidden('w_gregory', 'Gregory the Smarmy', 'backrow5', 95, 120.5, 'right', 'A statue with an ingratiating smile', 'OPEN: no book says; ours moves when flattered', 'A passage out of the school', OUT(('gregory_passage', (0, 0, 0), 'back')), 'Back behind the statue', SHUT, 'B1 c9', B, 'Hidden by Gregory the Smarmy\'s statue')
hidden('w_plinth', 'The empty plinth', 'middle6', 60, 59.3, 'right', 'A plinth with no statue on it', 'Move the statue away (it has gone)', 'A hole in the wall and a passage out', OUT(('plinth_passage', (0, 0, 0), 'back')), 'Back through the hole', SHUT, 'B7 c31', O, 'A statue on it hid a secret passageway. Floor not stated')
hidden('w_cabinet', 'The Vanishing Cabinet', 'cabinet_room', -55, 22, 'left', 'A great black-and-gold cabinet, broken', 'Mend it, step in and shut the door', 'Nothing at all: you are simply elsewhere', OUT(('borgin_and_burkes', (0, 0, 0), 'front')), 'Its twin in the shop brings you back', SHUT, 'B5 c28, B6 c27', B, 'On the first floor until Book 5; hidden in the Room of Requirement in Book 6')
hidden('w_sixthyear', 'The Room\'s other door', 'requirement', 43, 57, 'back', 'A cupboard in the corner', 'Open the cupboard and climb', 'A long steep stair lit by torches, with odd corners, ending at a wall that melts when pushed', ('place', 'north5', -90, 44, 'front'), 'Up the marble stair again', SHUT, 'B7 c29', B, 'It comes out somewhere new each day; the one time we follow it, on the fifth floor')
hidden('w_road', 'The gates and the road to Hogsmeade', 'gates', 0, -346, 'front', 'Tall gates, winged boars on the columns', 'On Hogsmeade days', 'The road to the village', OUT(('hogsmeade', (0, 0, 0), 'front')), 'Back up the road to the gates', SHUT, 'B3 c5, B4 c12', B, 'The end of the drive', kind='road')

UNPLACED = [
    ('Two of the seven passages on the Marauder\'s Map', 'B3 c10', 'Four are known to Filch and never described. Gregory\'s and the one behind the plinth may be two of them'),
    ('Filch\'s shortcut near the library', 'B1 c12', 'Harry only guesses that it exists. LukeGki\'s plan has one on the fourth floor, but on our plan a cut from the library is no shorter than the corridor'),
    ('A shortcut toward the tallest tower', 'B1 c14', 'Used once, not described'),
    ('Secret ways between classes', 'B6 c15', 'Not described'),
    ('Other trick stairs, and doors that want politeness or a tickle', 'B1 c8', 'General remark, no places'),
]

# Far places. Parts use the same axes but their own origin, which is the arrival point.
WORLDS = {}


def world(id, name, cite, cert, parts=(), joins=(), note=''): WORLDS[id] = dict(id=id, name=name, cite=cite, cert=cert, note=note, origin='its own: the arrival point', parts=[dict(id=p[0], name=p[1], rect=list(p[2]), y=p[3], h=p[4], cert=p[5]) for p in parts], joins=[dict(**{'from': a, 'to': b}, at=list(at), y=y, opening=o) for a, b, at, y, o in joins])


world('chamber_of_secrets', 'Chamber of Secrets', 'B2 c16, c17', B, [
    ('pipe_mouth', 'Mouth of the pipe', (-4, 4, -2, 8), 0, 4, B), ('tunnel_bones', 'Bone tunnel', (-2.5, 2.5, 8, 44), 0, 3.5, B), ('tunnel_skin', 'The shed skin', (-2.5, 24, 44, 50), 0, 5, B),
    ('rockfall', 'The rockfall', (24, 30, 44, 50), 0, 5, B), ('tunnel_turns', 'The turning tunnel', (30, 35, 44, 78), 0, 3.5, B), ('serpent_wall', 'The serpent door', (30, 46, 78, 84), 0, 7, B),
    ('long_chamber', 'The long chamber', (28, 54, 84, 176), 0, 24, B), ('statue', 'Slytherin\'s statue', (34, 48, 176, 188), 0, 24, B)],
    [('pipe_mouth', 'tunnel_bones', (0, 8), 0, 'open'), ('tunnel_bones', 'tunnel_skin', (0, 44), 0, 'open, round a bend'), ('tunnel_skin', 'rockfall', (24, 47), 0, 'open'), ('rockfall', 'tunnel_turns', (30, 47), 0, 'a gap to squeeze through'),
     ('tunnel_turns', 'serpent_wall', (32.5, 78), 0, 'open, round another bend'), ('serpent_wall', 'long_chamber', (41, 84), 0, 'speak to the two carved serpents and the wall parts'), ('long_chamber', 'statue', (41, 176), 0, 'the mouth opens when called')], 'Deep under the school, probably under the lake. Order from the book; sizes ours')
world('under_the_trapdoor', 'Under the trapdoor', 'B1 c16, c17', B, [
    ('snare', 'Devil\'s Snare', (-6, 6, -4, 8), 0, 12, B), ('slope', 'The sloping passage', (-1.8, 1.8, 8, 28), -2, 5, B), ('keys', 'The flying keys', (-9, 9, 28, 50), -2, 14, B), ('chess', 'The chessboard', (-12, 12, 50, 76), -2, 12, B),
    ('troll', 'The troll\'s room', (-6, 6, 76, 88), -2, 8, B), ('potions_riddle', 'The seven bottles', (-5, 5, 88, 98), -2, 6, B), ('mirror_room', 'The last chamber', (-10, 10, 98, 118), -3, 10, B)],
    [('snare', 'slope', (0, 8), 0, 'get free of the plant'), ('slope', 'keys', (0, 28), -2, 'open'), ('keys', 'chess', (0, 50), -2, 'catch the right key'), ('chess', 'troll', (0, 76), -2, 'win the game'), ('troll', 'potions_riddle', (0, 88), -2, 'open'), ('potions_riddle', 'mirror_room', (0, 98), -2, 'pick the right bottle')], 'Order from the book; sizes ours')
world('honeydukes', 'Honeydukes cellar', 'B3 c10', B, [('passage_h', 'End of the long passage', (-1.2, 1.2, -2, 12), 0, 2.2, B), ('cellar', 'Cellar under the shop', (-5, 5, 12, 22), 2, 3, B)], [('passage_h', 'cellar', (0, 12), 2, 'steps and a trapdoor in the cellar floor')], 'Named end only for now')
world('shrieking_shack', 'Shrieking Shack', 'B3 c17', B, [('shack_room', 'Boarded-up room', (-4, 4, -2, 7), 0, 3, B), ('shack_hall', 'Hallway and stairs', (4, 7, -2, 7), 0, 6.5, B), ('shack_bed', 'Upstairs room', (-4, 4, 7, 14), 3.2, 3, B)], [('shack_room', 'shack_hall', (4, 2), 0, 'door'), ('shack_hall', 'shack_bed', (4, 7), 3.2, 'crumbling stairs')], 'The tunnel comes up in the downstairs room')
world('hogs_head', 'Hog\'s Head', 'B7 c28', B, [('bar_upstairs', 'Sitting room over the bar', (-4, 4, -2, 5), 0, 3, B)], (), 'You come out over the mantelpiece, behind the girl\'s portrait')
world('borgin_and_burkes', 'Borgin and Burkes', 'B6 c27', B, [('shop', 'The shop', (-5, 5, -2, 9), 0, 3.5, B)], (), 'Named end only')
world('hogsmeade', 'Hogsmeade road', 'B3 c5', B, [('road', 'The road', (-4, 4, -2, 60), 0, 20, O)], (), 'Named end only')
world('mirror_passage', 'Passage behind the mirror', 'B3 c10', B, [('rubble', 'Blocked passage', (-2.5, 2.5, -2, 14), 0, 3, B)], (), 'Roomy, then blocked by a cave-in. It once came out in Hogsmeade')
world('gregory_passage', 'Passage behind Gregory', 'B1 c9', O, [('greg_end', 'Passage', (-1.5, 1.5, -2, 14), 0, 2.4, O)], (), 'Where it comes out is not told')
world('plinth_passage', 'Passage behind the plinth', 'B7 c31', O, [('plinth_end', 'Passage', (-1.5, 1.5, -2, 14), 0, 2.4, O)], (), 'Where it comes out is not told')

# Pockets: own origin and true size behind a door. `view` is where its windows would be in the castle: (x, y, f), facing.
TOPY = Y(7)
for i, size, view in [('requirement', (12.4, 5.9, 19), None), ('gryffindor', (20, 8, 20), ((-109.5, TOPY + 3, 113), 'left')), ('boys_stair', (4, 30, 4), None), ('girls_stair', (4, 16, 4), None),
                      ('girls_dorm', (16, 8, 16), ((-109.5, 64, 113), 'left')), ('boys_dorm', (16, 9, 16), ((-109.5, 86, 113), 'left')), ('ravenclaw', (22, 14, 22), ((-67.5, 63, -12.5), 'front')),
                      ('slytherin', (30, 4.5, 12), None), ('hufflepuff', (18, 4.5, 16), None), ('transfiguration', (17, 6, 14), ((34.5, Y(5) + 3, 75), 'right')), ('charms', (17, 6, 12), ((-30, Y(3) + 3, -3.4), 'front'))]:
    P[i]['space'] = 'pocket'; P[i]['trueSize'] = dict(x=size[0], y=size[1], z=size[2])
    if view: P[i]['view'] = view
# The books see the Willow (B3 c15) and the beech (B5 c29) from this dormitory, and both lie out in front
P['boys_dorm']['views'] = [P['boys_dorm']['view'], ((-100, 86, 100), 'front')]

# Moving stairs: the ordinary end is in `links`; these are the other places a flight may swing to. The marble stair never moves.
MOVES = [dict(stair=f'back{n+1}', when=w, swingsTo=t, arrives=a, cite='B1 c8', cert=O, back='Marble stair, always') for n, w, t, a in [
    (1, 'Fridays', 'north3', (-58, 41.5)), (2, 'now and then', 'back_gallery4', (56, 59.3)), (3, 'Fridays', 'south5', (60, 41.5)), (5, 'now and then', 'south7', (24, 41.5))]]
stair('swivel', 'The swivelling staircase', 2, 3, (-57, -53.4, 19.6, 34.4), (-57, 20.6), (-57, 33.4), 'link2', 'link3', 'B5 c32', F, 'Beside the Defence corridor, the way round when that is closed; the book does not say where it stands', 'It turns while you are on it', reliable=False, trick='swings', linkkind='stair', short='Swivel stair')
MOVES.append(dict(stair='swivel', when='whenever it likes', swingsTo='west3', arrives=(-60, 13), cite='B5 c32', cert=O, back='Marble stair, always'))
for m_ in MOVES: P[m_['stair']]['moves'] = True
