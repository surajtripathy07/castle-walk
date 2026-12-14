#!/usr/bin/env python3
"""Writes map.json from one set of places.

Authoring axes: x right, f forward into the castle, both in metres from the front doors.
map.json exports three.js axes: x right, y up, z = -f.
"""
import json, math, pathlib, re

HERE = pathlib.Path(__file__).resolve().parent
FIRST, FLOOR, RISE, GOING = 5.04, 7.2, .18, .32
RUN = 40 * GOING                       # one flight from the first floor up
WALK, RUNNING, STAIR_FACTOR = 1.5, 3.6, .7  # running and stairs match the finished rooms; 1.5 is an ordinary walking pace
B, F, O, C = 'BOOK', 'FAN', 'OPEN', 'CONNECTOR'
P, N, L, H, S, J, W = {}, [], [], [], [], [], []
Y = lambda lvl: 0.0 if lvl == 0 else -5.04 if lvl == -1 else round(FIRST + FLOOR * (lvl - 1), 3)
ORD = ['ground', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh']


def place(id, name, lvl, kind, rect, land, cite, cert, why, y=None, h=None, short=None, **kw):
    """`why` says exactly what the mark covers. Everything else about the place, metres included, is ours."""
    h = h or (4.4 if lvl <= 0 else 5.4)
    n = dict(id=id, name=name, short=name if short is None else short, level=lvl, kind=kind, rect=[round(v, 2) for v in rect], y0=Y(lvl) if y is None else y, landmark=land, cite=cite, cert=cert, position=why, **kw)
    n['y1'] = round(n['y0'] + h, 3)
    assert id not in P, id
    P[id] = n; N.append(n)


def link(a, b, at, kind='door', cite='', cert=O, y=None, reliable=True, oneWay=False, trick=None, path=None):
    y = P[a]['y0'] if y is None else y
    y = list(y) if isinstance(y, (list, tuple)) else [y, y]
    e = dict(**{'from': a, 'to': b}, kind=kind, at=list(at), y=y, cite=cite, cert=cert, reliable=reliable, oneWay=oneWay)
    if trick: e['trick'] = trick
    if path: e['path'] = path
    L.append(e)


def stair(id, name, lo, hi, rect, foot, head, a, b, cite, cert, why, land='', run=None, kind='stair', y0=None, y1=None, lvl=None, inside=None, reliable=True, trick=None, linkkind='stair', shape='straight', flats=0, **kw):
    y0, y1 = Y(lo) if y0 is None else y0, Y(hi) if y1 is None else y1
    run = run or round((y1 - y0) / RISE * GOING, 2)
    extra = dict(stair=dict(foot=list(foot), head=list(head), rise=round(y1 - y0, 3), run=run, shape=shape, flats=flats), **kw)
    if inside: extra['inside'] = inside
    place(id, name, lo if lvl is None else lvl, kind, rect, land, cite, cert, why, y=y0, h=y1 - y0 + (2.2 if kind == 'stair' else 0), **extra)
    link(a, id, foot, linkkind, cite, cert, y=y0, reliable=reliable, trick=trick)
    link(id, b, head, linkkind, cite, cert, y=y1, reliable=reliable, trick=trick)


def sign(name, place, x, f, cite='', cert=O, label='', kind='sign'):
    S.append(dict(name=name, place=place, at=(x, f), cite=cite, cert=cert, label=label, kind=kind))


SIDE = dict(left=(-1, 0), right=(1, 0), front=(0, -1), back=(0, 1))


def hidden(id, name, at, x, f, facing, seen, opening, through, far, back, status, cite, cert, why, shorter=None, kind='way'):
    """far: ('world', worldId, (x,y,z), facing) or ('place', placeId, x, f, facing). Facing is where you look on arrival."""
    H.append(dict(id=id, name=name, at=at, spot=(x, f), facing=facing, seen=seen, opening=opening, through=through, far=far, back=back, status=status, cite=cite, cert=cert, position=why, shorter=shorter, kind=kind))


# ================================================================== ground floor
place('entrance_hall', 'Entrance Hall', 0, 'hall', (-5.75, 5.75, 0, 29), 'Marble stair ahead on the left; giant hourglasses; oak doors behind', 'B1 c7', B, 'Inside the front doors, Great Hall to its right, marble stair facing the doors. Built: hall/c', h=15, built='hall/c')
place('vestibule', 'Great Hall doors', 0, 'threshold', (5.75, 11.75, 10, 16), 'The great double doors', 'B1 c7', O, 'Between the two halls; where along the wall they stand is not settled. Built: hall/c', h=8, built='hall/c', short='')
place('great_hall', 'Great Hall', 0, 'hall', (11.75, 83.75, 0, 26), 'Enchanted ceiling; four long tables', 'B1 c7', B, 'To the right of the Entrance Hall. Built: hall/c. Ground is kept clear to slide it forward', h=18, built='hall/c', reserve=[11.75, 83.75, -8, 26])
place('hall_chamber', 'Champions\' chamber', 0, 'room', (83.75, 93, 12, 23), 'Portraits all round; a fire', 'B4 c16', B, 'Reached by a door at the back of the high table', short='Champions')
place('first_years_room', 'First-years\' chamber', 0, 'room', (5.75, 11.75, 1.5, 9), 'Small and bare', 'B1 c7', O, 'Beside the Entrance Hall. The book crosses back over the hall from it to the Great Hall, so it should be on the other wall; kept on this one until the hall is opened again', short='First-years')
place('broom_closet', 'Broom closet', 0, 'room', (-7.75, -5.75, 4.2, 6.7), 'Mops and buckets', 'B2 c12', B, 'Off the Entrance Hall, on the side across from the Great Hall; where along that wall is ours', short='Closet')
place('ground_corridor', 'Ground-floor corridor', 0, 'corridor', (-19.25, -5.75, 11.2, 14.8), 'Opens straight across from the Great Hall', 'B5 c27', B, 'Opposite side of the hall from the Great Hall. Built: hall/c, at its own width', built='hall/c', short='')
place('west_row0', 'Classroom corridor', 0, 'corridor', (-62, -19.25, 10.5, 15.5), '', '', C, 'Carries the built corridor on', ends={'left': 'window north'}, short='')
place('classroom11', 'Classroom eleven', 0, 'room', (-34, -22, 0, 10.5), 'A forest indoors', 'B5 c27', B, 'Ground floor, in the corridor leading off the hall opposite the Great Hall', short='Firenze')
place('link0', 'Filch\'s corridor', 0, 'corridor', (-40, -35, 15.5, 56.8), '', '', C, 'Joins the classroom corridor to the cloister')
place('filch', 'Filch\'s office', 0, 'room', (-57, -40, 18, 26), 'No window; one oil lamp', 'B2 c8, B5 c28', F, 'On the ground floor, below the Vanishing Cabinet room on the first floor, because the cabinet was dropped above it. No book names the office\'s floor', short='Filch')
place('care_classroom', 'Spare classroom', 0, 'room', (-35, -20, 30, 43), 'Cages and straw', 'B5 c18', B, 'Ground floor; an unused room', short='Care class')
place('staffroom', 'Staffroom', 0, 'room', (-34, -15, 46, 56.8), 'Two stone gargoyles at the door', 'B5 c17', F, 'Beside the courtyard', short='Staffroom')
place('cloister', 'Cloister', 0, 'corridor', (-62, 12, 56.8, 61.8), 'Open arches on the courtyard', '', C, 'Near side of the courtyard')
place('courtyard', 'Courtyard', 0, 'courtyard', (-57, 0, 61.8, 118), 'Dripping balcony in one corner, sun in another', 'B5 c12, B6 c22', F, 'Enclosed, left half of the castle', h=70)
place('gallery0', 'Long gallery, ground floor', 0, 'corridor', (12, 17, 56.8, 118), '', '', C, 'From the cloister to the back stair', short='Long gallery', ends={'front': 'corner window', 'back': 'window east'})
place('east_landing0', 'Foot of the back stair', 0, 'landing', (0, 12, 100.2, 105.2), 'Narrow lamps', '', C, 'Second way up', short='Back stair')
link('entrance_hall', 'vestibule', (5.75, 13), cite='B1 c7', cert=B); link('vestibule', 'great_hall', (11.75, 13), cite='B1 c7', cert=B)
link('great_hall', 'hall_chamber', (83.75, 17.2), cite='B4 c16', cert=B); link('entrance_hall', 'first_years_room', (5.75, 4.45), cite='B1 c7', cert=O)
link('entrance_hall', 'broom_closet', (-5.75, 5.4), cite='B2 c12', cert=B); link('entrance_hall', 'ground_corridor', (-5.75, 13), 'corridor', 'B5 c27', B)
link('ground_corridor', 'west_row0', (-19.25, 13)); link('west_row0', 'classroom11', (-28, 10.5), cite='B5 c27', cert=B)
link('west_row0', 'link0', (-37.5, 15.5), 'corridor'); link('link0', 'filch', (-40, 22)); link('link0', 'care_classroom', (-35, 36.5)); link('link0', 'cloister', (-37.5, 56.8), 'corridor')
link('cloister', 'staffroom', (-24, 56.8), cert=F); link('cloister', 'courtyard', (-30, 61.8), cert=F)
link('cloister', 'gallery0', (12, 59.3), 'corridor'); link('gallery0', 'east_landing0', (12, 102.7), 'corridor')

# ================================================================== dungeons and basement
stair('dungeon_stair', 'Dungeon stairs', -1, 0, (-14.71, -5.75, 7, 9), (-14.71, 8), (-5.75, 8), 'dungeon_passage', 'entrance_hall', 'B5 c38', B, 'Door on the right for someone coming off the marble stair, so the left wall as you come in', 'Narrow, cold', narrow='narrow stone staircase (B2 c5)')
place('dungeon_passage', 'Dungeon passage', -1, 'corridor', (-19.7, -14.71, 3, 55), 'Cold; few torches', 'B2 c5', C, 'From the foot of the narrow stair', ends={'front': 'iron-barred window'})
place('potions', 'Potions classroom', -1, 'room', (-34, -19.7, 3, 15), 'Cauldrons; jars along the walls', 'B5 c17', B, 'In the dungeons, at the bottom of the stairs', short='Potions')
place('snape_office', 'Snape\'s office', -1, 'room', (-30, -19.7, 29, 37), 'Shadowy shelves of glass jars', 'B2 c5', B, 'Off the cold passage below the narrow stair', short='Snape')
place('dungeon_five', 'Dungeon five', -1, 'room', (-14.71, -4, 16, 27), 'Scrubbed ceiling', 'B2 c8', F, 'Off the main dungeon passage; the book gives only its number')
place('nick_dungeon', 'Deathday party dungeon', -1, 'room', (-14.71, -3, 31, 54), 'Black tapers', 'B2 c8', F, 'Further along the passage, the largest room on it', short='Deathday')
place('dungeon_bend', 'Labyrinth, first reach', -1, 'corridor', (-70, -14.71, 55, 60), '', 'B2 c12', C, 'Winding way to Slytherin', short='Labyrinth', ends={'right': 'blocked arch', 'left': 'bend'})
place('dungeon_deep', 'Labyrinth, second reach', -1, 'corridor', (-70, -65, 60, 118), '', 'B2 c12', C, 'Deeper, toward the lake', short='Labyrinth')
place('dungeon_last', 'Labyrinth, last reach', -1, 'corridor', (-70, -35, 118, 123), '', 'B2 c12', C, 'Plain wet wall hides the door', short='', ends={'right': 'the passage goes on behind a locked grille'})
place('slytherin', 'Slytherin common room', -1, 'room', (-66, -36, 123, 136), 'Long, low; round green lamps', 'B2 c12', B, 'Underground, deep in the dungeons, behind a stone door in the wall', short='Slytherin')
link('dungeon_passage', 'potions', (-19.7, 9), cite='B5 c17', cert=B); link('dungeon_passage', 'snape_office', (-19.7, 33), cite='B2 c5', cert=B)
link('dungeon_passage', 'dungeon_five', (-14.71, 21)); link('dungeon_passage', 'nick_dungeon', (-14.71, 42.5)); link('dungeon_passage', 'dungeon_bend', (-17.2, 55), 'corridor')
link('dungeon_bend', 'dungeon_deep', (-67.5, 60), 'corridor'); link('dungeon_deep', 'dungeon_last', (-67.5, 118), 'corridor')
link('dungeon_last', 'slytherin', (-50, 123), 'secret', 'B2 c12', B, trick='password')
stair('kitchen_stair', 'Basement stairs', -1, 0, (2.75, 4.75, 29, 37.96), (3.75, 37.96), (3.75, 29), 'basement_turn', 'entrance_hall', 'B4 c17', B, 'Through a door to the right of the marble stair. Doorway built: hall/c', 'Bright below', narrow='built doorway')
place('basement_turn', 'Foot of the basement stairs', -1, 'corridor', (0, 11.5, 37.96, 43), '', 'B4 c21', C, 'Where the steps come out', short='', ends={'left': 'food painting', 'right': 'corner'})
place('kitchen_corridor', 'Kitchen corridor', -1, 'corridor', (6.5, 11.5, 2, 37.96), 'Broad, bright, paintings of food', 'B4 c21', B, 'At the foot of the steps; a giant painted fruit bowl hides the kitchens', ends={'front': 'tall suit of armour (B1 c12)'})
place('kitchens', 'Kitchens', -1, 'hall', (11.5, 83, 0, 26), 'Four tables under the four house tables', 'B4 c21', B, 'Directly beneath the Great Hall', h=4.6)
place('hufflepuff', 'Hufflepuff common room', -1, 'room', (-2, 14, 43, 56), 'Not described in the seven books', 'B5 c18', F, 'Off the basement corridor that also leads to the kitchens, by the foot of the steps', short='Hufflepuff')
link('basement_turn', 'kitchen_corridor', (9, 37.96), 'corridor', 'B4 c21', B); link('kitchen_corridor', 'kitchens', (11.5, 20), 'secret', 'B4 c21', B, trick='tickle the pear')
link('basement_turn', 'hufflepuff', (6, 43))

# ================================================================== the two stairs and the bones of every floor
stair('marble1', 'Marble stair, hall to first', 0, 1, (-5.75, 1.05, 16.6, 25.56), (-2.35, 16.6), (-2.35, 25.56), 'entrance_hall', 'hall_landing', 'B1 c7', B, 'Faces the front doors and leads to the upper floors. Built: hall/c', 'Wide white marble', inside='entrance_hall', built='hall/c')
place('hall_landing', 'First landing, over the hall', 1, 'landing', (-5.75, 1.05, 25.56, 29), 'Looks down into the Entrance Hall', 'B5 c28', B, 'The first landing of the marble stair. Built: hall/c, and its height stays at 5.04 m', inside='entrance_hall', built='hall/c', short='')
place('first_passage', 'Passage to the stair hall', 1, 'corridor', (-3.95, -.75, 29, 39), 'Short arched passage', '', C, 'Built: hall/c; its far door must open', built='hall/c', h=2.7, short='')
link('hall_landing', 'first_passage', (-2.35, 29), 'corridor')
TOP = {1: 'A stone griffin across the landing', 2: 'Tall window over the courtyard', 3: 'A knight in rusted plate', 4: 'A painted harvest field', 5: 'A cracked bell in a niche', 6: 'Painted witches wearing wigs', 7: 'No flight above you'}


def bones(n, front=True, back=False, gal_to=118):
    o = ORD[n]
    if front:
        place(f'front_gallery{n}', f'Stair hall, front side, {o} floor', n, 'landing', (-16, 12, 39, 44), TOP[n] if n % 2 else 'Looks down the stair hall', '', C, 'Where the marble stair arrives' if n % 2 else 'Across the stair hall from the arriving flight', short='Stair hall')
    if n == 4:
        place('back_gallery4', 'The tapestry corridor', 4, 'corridor', (-48, 60, 56.8, 61.8), TOP[4], 'B4 c25', B, 'The corridor below the prefects\' bathroom, a tapestry about halfway along', short='Tapestry way', ends={'left': 'window north', 'right': 'tall suit of armour under a window'})
    elif back:
        place(f'back_gallery{n}', f'Stair hall, back side, {o} floor', n, 'landing', (-16, 12, 56.8, 61.8), TOP[n] if n % 2 == 0 else 'Looks down the stair hall', '', C, 'Where the marble stair arrives' if n % 2 == 0 else 'Across the stair hall from the arriving flight', short='Stair hall')
    if n == 4:
        place('gallery4a', 'Long gallery, front end', 4, 'corridor', (12, 17, 39, 56.8), '', '', C, 'Between the two sides of the stair hall', short='', ends={'front': 'corner'})
        link('front_gallery4', 'gallery4a', (12, 41.5), 'corridor'); link('gallery4a', 'back_gallery4', (14.5, 56.8), 'corridor'); front = False
    place(f'gallery{n}', f'Long gallery, {o} floor', n, 'corridor', (12, 17, 61.8 if n == 4 else 39, gal_to), '', '', C, 'Beside the stair hall, then on to the back stair', short='Long gallery', ends={'front': 'corner', **({'back': 'window east'} if gal_to == 108 else {})})
    if front: link(f'front_gallery{n}', f'gallery{n}', (12, 41.5), 'corridor')
    if n == 4: link('back_gallery4', 'gallery4', (14.5, 61.8), 'corridor')
    elif back: link(f'back_gallery{n}', f'gallery{n}', (12, 59.3), 'corridor')
    if n % 2:
        place(f'east_landing{n}', f'Back stair, {o} floor', n, 'landing', (0, 17, 118, 123), 'Window over the lake', '', C, 'Head of the back stair', short='Back stair')
        link(f'gallery{n}', f'east_landing{n}', (14.5, 118), 'corridor')
    else:
        place(f'east_landing{n}', f'Back stair, {o} floor', n, 'landing', (0, 12, 100.2, 105.2), 'Narrow lamps', '', C, 'Turn of the back stair', short='Back stair')
        link(f'gallery{n}', f'east_landing{n}', (12, 102.7), 'corridor')


for n in range(1, 8): bones(n, True, n in (2, 4, 6), 118 if n % 2 or n == 6 else 108)
link('first_passage', 'front_gallery1', (-2.35, 39))
CLIMB = 'Our reading that the marble stair runs on to the seventh: B6 c24 supports it, B4 c21 speaks against it'
for n in range(1, 7):
    nm = f'Marble stair, {ORD[n]} to {ORD[n+1]}'
    if n % 2: stair(f'marble{n+1}', nm, n, n + 1, (-4.85, .15, 44, 56.8), (-2.35, 44), (-2.35, 56.8), f'front_gallery{n}', f'back_gallery{n+1}', 'B6 c24', O, CLIMB, 'Marble; portraits all the way')
    else: stair(f'marble{n+1}', nm, n, n + 1, (-9.85, -4.85, 44, 56.8), (-7.35, 56.8), (-7.35, 44), f'back_gallery{n}', f'front_gallery{n+1}', 'B6 c24', O, CLIMB, 'Marble; portraits all the way')
for n in range(7):
    nm = f'Back stair, {ORD[n]} to {ORD[n+1]}'; fl = 3.84 if n == 0 else 0
    if n % 2 == 0: stair(f'back{n+1}', nm, n, n + 1, (7, 11, 105.2, 118), (9, 105.2), (9, 118), f'east_landing{n}', f'east_landing{n+1}', '', C, 'Second full stair, at the back', 'Plain grey stone', flats=fl)
    else: stair(f'back{n+1}', nm, n, n + 1, (1, 5, 105.2, 118), (3, 118), (3, 105.2), f'east_landing{n}', f'east_landing{n+1}', '', C, 'Second full stair, at the back', 'Plain grey stone')


def north(n, left, name, short=None, ends=None):
    place(f'north{n}', name, n, 'corridor', (left, -16, 39, 44), '', '', C, 'Left off the stair hall', ends=ends or {}, short=short)
    link(f'front_gallery{n}', f'north{n}', (-16, 41.5), 'corridor')


def south(n, right, name, short=None, ends=None):
    place(f'south{n}', name, n, 'corridor', (17, right, 39, 44), '', '', C, 'Right, past the long gallery', ends=ends or {}, short=short)
    link(f'gallery{n}', f'south{n}', (17, 41.5), 'corridor')


def middle(n, right, name, short=None, ends=None):
    place(f'middle{n}', name, n, 'corridor', (17, right, 56.8, 61.8), '', '', C, 'Right off the back side of the stair hall, across the long gallery', ends=ends or {}, short=short)
    link(f'gallery{n}', f'middle{n}', (17, 59.3), 'corridor')


def backrow(n, right, name, short=None, ends=None):
    place(f'backrow{n}', name, n, 'corridor', (17, right, 118, 123), '', '', C, 'Right off the back stair', ends=ends or {}, short=short)
    if n % 2: link(f'east_landing{n}', f'backrow{n}', (17, 120.5), 'corridor')


def west(n, left, right, xl, name, short=None, ends=None):
    place(f'link{n}', f'Cross passage, {ORD[n]} floor', n, 'corridor', (xl, xl + 5, 15.5, 39), '', '', C, 'Toward the front of the castle', short='Cross passage')
    link(f'north{n}', f'link{n}', (xl + 2.5, 39), 'corridor')
    place(f'west{n}', name, n, 'corridor', (left, right, 10.5, 15.5), '', '', C, 'Behind the castle\'s front wall', ends=ends or {}, short=short)
    link(f'link{n}', f'west{n}', (xl + 2.5, 15.5), 'corridor')


# ================================================================== first floor
north(1, -62, 'Binns\'s corridor', short='', ends={'left': 'window north'})
west(1, -62, -23.1, -28.1, 'McGonagall\'s corridor', short='', ends={'left': 'window north', 'right': 'corner'})
place('mcgonagall', 'McGonagall\'s study', 1, 'room', (-52, -43, 0, 10.5), 'Small fire; Quidditch pitch from the window', 'B1 c15', B, 'On the first floor', short='McGonagall')
place('cabinet_room', 'Vanishing Cabinet room', 1, 'room', (-57, -40, 18, 26), 'The great black-and-gold cabinet', 'B5 c28', B, 'The cabinet is on the first floor', short='Cabinet')
place('history', 'History of Magic', 1, 'room', (-60, -46, 44, 56), 'Binns drifts in through the blackboard', '', F, 'First floor, this side', short='Binns')
place('muggle_studies', 'Muggle Studies', 1, 'room', (-46, -32, 28, 39), 'Plugs and batteries', 'B3 c16', B, 'Hermione leaves the marble stair for it on the first floor')
place('empty_classroom1', 'Empty classroom', 1, 'room', (-40, -26, 44, 55), 'Stacked desks', 'B5 c32', B, 'Off the first-floor corridor', short='Empty room')
place('side_corridor', 'Side corridor with the griffin', 1, 'corridor', (17, 50, 56.8, 61.8), 'Large stone griffin', 'B1 c10', F, 'On the first floor, right of the stair; the book gives a deserted side corridor and no floor', short='Griffin', ends={'right': 'window south'})
place('troll_bathroom', 'Girls\' bathroom (the troll)', 1, 'washroom', (34, 46, 61.8, 72), 'Row of sinks', 'B1 c10', F, 'On the first floor, round the corner from the side corridor; the book gives no floor', short='Troll bathroom')
link('west1', 'mcgonagall', (-47.5, 10.5), cite='B3 c5'); link('north1', 'muggle_studies', (-38, 39), cite='B3 c16', cert=B)
place('cabinet_lobby', 'Lobby before the cabinet', 1, 'corridor', (-50.5, -46.5, 15.5, 18), '', '', C, 'Off McGonagall\'s corridor', short='', narrow='a doorway deep')
link('west1', 'cabinet_lobby', (-48.5, 15.5), 'corridor'); link('cabinet_lobby', 'cabinet_room', (-48.5, 18))
link('north1', 'history', (-53, 44), cert=F); link('north1', 'empty_classroom1', (-33, 44), cite='B5 c32', cert=B)
link('gallery1', 'side_corridor', (17, 59.3), 'corridor'); link('side_corridor', 'troll_bathroom', (40, 61.8))

# ================================================================== second floor
north(2, -62, 'Front corridor, second floor', short='Front corridor', ends={'left': 'window north'})
west(2, -98, -57, -62, 'The messages corridor', short='', ends={'left': 'door to the small stair', 'right': 'window'})
P['west2'].update(cite='B2 c8', cert=B, position='The last deserted passage, round a corner, a floor above the first')
place('myrtle', 'Moaning Myrtle\'s bathroom', 2, 'washroom', (-84, -70, 15.5, 28), 'Out-of-order sign; a copper tap that never worked', 'B4 c22', B, 'Second floor, girls only', short='Myrtle')
middle(2, 60, 'Argyllshire corridor', short='Argyllshire', ends={'right': 'map of Argyllshire (B3 c9)'})
P['middle2'].update(cite='B3 c9', cert=B, position='The map hangs on the second floor; that it is this corridor is ours')
place('classroom2', 'Classroom, second floor', 2, 'room', (36, 50, 61.8, 73), 'Rows of desks', '', C, 'A spare room; nothing in the books happens here', short='Classroom')
link('west2', 'myrtle', (-77, 15.5), cite='B2 c8', cert=B); link('middle2', 'classroom2', (43, 61.8))

# ================================================================== third floor
north(3, -62, 'Front corridor, third floor', short='Front corridor', ends={'left': 'window north'})
west(3, -98, -40, -62, 'Defence corridor', short='Defence', ends={'left': 'window niche against a tower', 'right': 'window'})
stair('defence_stair', 'Small stair by Myrtle\'s', 2, 3, (-98, -84, 7.9, 10.5), (-97.4, 10.5), (-84.6, 10.5), 'west2', 'west3', 'B2 c16', B, 'The nearest stairs down from the Defence office, to the corridor with the messages', 'Through the corridor\'s end door', narrow='a small stair', short='Small stair')
place('defence_office', 'Defence teacher\'s office', 3, 'room', (-52, -43, 0, 10.5), 'One room, Lockhart to Umbridge; pitch in the distance', 'B5 c13', B, 'On the third floor; Harry has known the same office under three teachers', short='Umbridge')
place('defence_class', 'Defence classroom', 3, 'room', (-84, -68, 15.5, 30), 'Curtained windows', 'B6 c9', B, 'Four floors below the Gryffindor common room', short='Defence class')
south(3, 78, 'Charms corridor', ends={'right': 'locked door'})
P['south3'].update(cite='B1 c9', cert=F, position='The forbidden door is at the end of the corridor the hidden passage comes out in, near Charms')
place('charms', 'Charms classroom', 3, 'room', (56, 73, 27, 39), 'Window on the front drive', 'B5 c30, B1 c9', F, 'Third floor, over the front; its window sees the front drive, and the hidden passage comes out near it. The room has its own space; what the window shows is the view from the front wall, left of the doors', short='Charms')
place('forbidden', 'The forbidden corridor', 3, 'room', (78, 100, 39, 44), 'Trapdoor in the floor', 'B1 c9', B, 'On the third floor', short='Forbidden')
middle(3, 60, 'The witch\'s corridor', short='Witch', ends={'right': 'window south'})
P['middle3'].update(cite='B3 c10', cert=B, position='A third-floor corridor, the one-eyed witch halfway along')
place('witch_class', 'Classroom by the witch', 3, 'room', (21, 36, 61.8, 73), 'Where the map changed hands', 'B3 c10', B, 'Unused classroom, on the statue\'s left', short='Classroom')
place('trophy', 'Trophy room', 3, 'room', (17, 36, 84, 98), 'Crystal cases; a door at either end', 'B1 c9', B, 'On the third floor', short='Trophies')
place('armour_gallery', 'Armour gallery', 3, 'corridor', (36, 41, 84, 118), 'Suits of armour down both sides', 'B1 c9', B, 'The long gallery beyond the trophy room', ends={'front': 'one last suit of armour'})
backrow(3, 95, 'Hospital corridor', ends={'right': 'window south'})
place('hospital', 'Hospital wing', 3, 'room', (46, 76, 123, 135), 'Two rows of white beds', 'B5 c32', O, 'Two floors up from the top of the marble stair, if that means the first floor', short='Hospital wing')
link('west3', 'defence_office', (-47.5, 10.5), cite='B5 c13', cert=B); link('west3', 'defence_class', (-76, 15.5))
link('south3', 'charms', (70, 39)); link('south3', 'forbidden', (78, 41.5), cite='B1 c9', cert=B, trick='locked; opens to a simple charm')
link('middle3', 'witch_class', (32, 61.8), cite='B3 c10', cert=B); link('gallery3', 'trophy', (17, 91), cite='B1 c9', cert=B)
link('trophy', 'armour_gallery', (36, 91), cite='B1 c9', cert=B); link('armour_gallery', 'backrow3', (38.5, 118), 'corridor'); link('backrow3', 'hospital', (61, 123))

# ================================================================== fourth floor
north(4, -126, 'Owlery corridor, fourth floor', short='Owlery way')
P['north4'].update(cite='B4 c15', cert=B, position='The fourth-floor corridor on the way from the Fat Lady to the Owlery, a large vase halfway')
place('toilet4', 'Montague\'s toilet', 4, 'washroom', (-76, -64, 44, 54), 'Last cubicle', 'B5 c28', B, 'A toilet on the fourth floor; where on it is ours', short='Boys\' toilet')
place('library', 'Library', 4, 'hall', (-60, -16, 44, 56.8), 'Thousands of shelves; a roped-off section at the back', 'B1 c12', O, 'Floor never stated. Fourth by Harry\'s own count above the kitchens', h=7, short='Library')
place('erised_room', 'Unused classroom (Mirror of Erised)', 4, 'room', (44, 58, 61.8, 72), 'Tall gold mirror', 'B1 c12', B, 'A door to the left, along the corridor from the library, by a tall suit of armour', short='Erised')
place('girls_bath4', 'Girls\' bathroom', 4, 'washroom', (17, 30, 66, 77), 'Plain mirrors', 'B6 c15', O, 'One floor below Transfiguration', short='Girls\' bathroom')
link('north4', 'toilet4', (-70, 44)); link('back_gallery4', 'library', (-28, 56.8)); link('back_gallery4', 'erised_room', (54, 61.8), cite='B1 c12', cert=B); link('gallery4', 'girls_bath4', (17, 71))

# ================================================================== fifth floor
north(5, -126, 'Ravenclaw\'s way', short='Ravenclaw way')
place('raven_lobby', 'Passage to the Ravenclaw stair', 5, 'corridor', (-70, -65, 1, 39), 'Blue light at the far end', '', C, 'Toward the western tower', short='', ends={})
south(5, 64, 'Boris\'s corridor', short='Boris', ends={'right': 'window south'})
P['south5'].update(cite='B4 c23', cert=B, position='On the fifth floor; the statue of Boris stands in it')
place('prefect_bath', 'Prefects\' bathroom', 5, 'washroom', (28, 44, 44, 55.5), 'Sunken marble pool; painted mermaid', 'B4 c23', B, 'Fifth floor, on the left past Boris, four doors along', short='Prefects\' bath')
place('transfiguration', 'Transfiguration classroom', 5, 'room', (17, 34, 68, 82), 'Cages; a cat on the desk', 'B2 c11', O, 'One stair up from the library, off a draughty corridor; a long way from the Defence office (B5 c32)', short='McGonagall')
backrow(5, 95, 'Gregory\'s corridor', short='Gregory', ends={'right': 'statue of Gregory the Smarmy'})
P['backrow5'].update(cite='B5 c30', cert=B, position='The swamp corridor: fifth floor, east wing')
place('arithmancy', 'Arithmancy', 5, 'room', (40, 56, 123, 133), 'Number charts; lake windows', 'B5 c30', F, 'Off the swamp corridor, which pupils had to be ferried across; no book names the class')
link('north5', 'raven_lobby', (-67.5, 39), 'corridor'); link('south5', 'prefect_bath', (36, 44), cite='B4 c23', cert=B, trick='password')
link('gallery5', 'transfiguration', (17, 75)); link('backrow5', 'arithmancy', (48, 123), cert=F)

# ================================================================== sixth floor
place('middle_left6', 'Passage below the marble stair', 6, 'corridor', (-62, -16, 56.8, 61.8), 'Courtyard windows', 'B6 c24', B, 'The passageway below, off the marble stair, that leads to the boys\' bathroom', short='Passageway')
place('bathroom6', 'Boys\' bathroom, sixth floor', 6, 'washroom', (-52, -38, 44, 56.8), 'Cracked mirror over the basins', 'B6 c24', B, 'On the floor below the seventh', short='Boys\' bathroom')
place('battlements', 'North battlements', 6, 'corridor', (-62, -57, 61.8, 118), 'Open walk above the courtyard', 'B7 c31', F, 'Sixth floor, on the north side beside the courtyard; the book gives no floor', short='Battlements', h=4.2)
place('back_left6', 'Back corridor, left', 6, 'corridor', (-62, 17, 118, 123), 'Lake on one side, courtyard on the other', '', C, 'Joins the battlements to the long gallery', short='Back corridor')
backrow(6, 95, 'Slughorn\'s corridor', short='Slughorn')
P['backrow6'].update(cite='B6 c15', position='A corridor with a last classroom at its end; no book gives the floor')
place('slughorn', 'Slughorn\'s office', 6, 'room', (36, 52, 123, 134), 'Bigger than the usual office', 'B6 c15', F, 'Sixth floor; the book says only up the marble stair', short='Slughorn')
place('slughorn_class', 'Last classroom', 6, 'room', (95, 107, 114, 127), 'The last door in the corridor', 'B6 c15', F, 'The last classroom in the corridor by Slughorn\'s party; on his floor, so sixth', short='Last class')
middle(6, 60, 'Plinth corridor', short='Plinth', ends={'right': 'an empty plinth'})
place('sinistra', 'Professor Sinistra\'s room', 6, 'room', (-30, -16, 39, 52), 'Star charts', '', F, 'Sixth floor', short='Sinistra')
link('back_gallery6', 'middle_left6', (-16, 59.3), 'corridor', 'B6 c24', B); link('middle_left6', 'bathroom6', (-45, 56.8), cite='B6 c24', cert=B)
link('middle_left6', 'battlements', (-59.5, 61.8)); link('battlements', 'back_left6', (-59.5, 118)); link('back_left6', 'gallery6', (14.5, 118), 'corridor')
link('back_left6', 'backrow6', (17, 120.5), 'corridor'); link('backrow6', 'slughorn', (44, 123)); link('backrow6', 'slughorn_class', (95, 120.5)); link('front_gallery6', 'sinistra', (-16, 41.5), cert=F)

# ================================================================== seventh floor
P['front_gallery7'].update(name='Top of the marble stair', cite='B5 c13', cert=B, position='Arrival on the seventh floor; Lachlan is to the right', short='Stair head')
north(7, -102.5, 'Lachlan\'s corridor', short='Lachlan')
P['north7'].update(cite='B5 c13', cert=B, position='Right at the top of the stairs; the statue of Lachlan the Lanky stands in it')
place('paracelsus', 'Owlery corridor, short way', 7, 'corridor', (-126, -102.5, 39, 44), 'Bust of Paracelsus, halfway', 'B5 c14', O, 'Right-hand way from the Fat Lady\'s passage; floor not stated, but Harry has just left the portrait hole', short='Paracelsus')
place('wilfred1', 'Owlery corridor, long way', 7, 'corridor', (-80, -75, 25, 39), 'Wilfred the Wistful', 'B5 c14', O, 'Left-hand way; floor not stated', short='Wilfred')
place('wilfred2', 'The window walk', 7, 'corridor', (-134, -75, 20, 25), 'Window after window', 'B5 c14', O, 'Its outer wall stands 15 m behind the castle\'s front, so that the thirteenth window shows past it', short='Window walk')
place('wilfred3', 'The window walk, last turn', 7, 'corridor', (-134, -129, 25, 35.5), 'West windows', 'B5 c14', O, 'Comes round to the far side of the West Tower', short='')
place('fat_lady_corridor', 'The Fat Lady\'s corridor', 7, 'corridor', (-102.5, -97.5, 44, 104), 'The Fat Lady fills the far end', 'B3 c8, B5 c13', B, 'You turn into it past a window that looks toward Hagrid\'s; it is on the seventh floor', short='Fat Lady\'s way', supports='arcade')
place('gryffindor', 'Gryffindor common room', 7, 'tower', (-109, -91, 104, 122), 'Red armchairs; a fire', 'B1 c7', B, 'Through the hole behind the Fat Lady, at the end of the corridor', h=6, short='Gryffindor')
place('south7', 'Trelawney\'s corner', 7, 'corridor', (17, 50, 39, 44), 'Big blue-and-white vase', 'B6 c25', C, 'A second corner between the Fat Lady and the trolls', short='')
place('barnabas', 'Barnabas\'s corridor', 7, 'corridor', (45, 48.6, 44, 59), 'Trolls on the right, blank wall on the left', 'B5 c18, B6 c25', B, 'On the seventh floor: tapestry right, blank wall left as Harry comes round the corner. Built: hall/requirement, at its own width', h=5, built='hall/requirement', short='Trolls', ends={'back': 'window over the south court; the way turns right here'})
place('requirement', 'Room of Requirement', 7, 'secret', (25.4, 44.4, 45.3, 57.7), 'Whatever you need', 'B5 c18', B, 'Behind the blank wall facing the trolls. Built: hall/requirement', h=5.9, built='hall/requirement')
place('boys_bathroom7', 'Boys\' bathroom, seventh floor', 7, 'washroom', (38, 50, 27, 39), 'Straight ahead as you run from the Room', 'B5 c27', B, 'To the right on leaving the Room', short='Boys\' bathroom')
place('long_corridor', 'The long corridor', 7, 'corridor', (48.6, 112, 54, 59), 'Windows on the south court, one class door', '', C, 'From the trolls\' window toward Dumbledore\'s corner', short='Long corridor')
place('gargoyle_corridor', 'Dumbledore\'s corridor', 7, 'corridor', (112, 117, 54, 118), 'One stone gargoyle, alone, halfway along', 'B6 c10, B6 c25, B4 c28', B, 'On the seventh floor, round the corner from where Harry leaves Trelawney', short='Dumbledore', ends={'front': 'corner window'})
place('backrow7', 'South passage', 7, 'corridor', (17, 117, 118, 123), 'A bit of the lake from the window', 'B3 c6', B, 'To the right from the landing: south, with the lake in the window', short='Lake passage', ends={'right': 'corner window'})
place('cadogan_passage', 'Passage to the North Tower', 7, 'corridor', (-62, 0, 118, 123), 'A narrow spiral stair at the far end', 'B3 c6', F, 'On the seventh, running to the foot of the North Tower spiral', short='North passage')
P['east_landing7'].update(name='Sir Cadogan\'s landing', landmark='One big painting of grass with a fat grey pony', cite='B3 c6', cert=B, position='At the top of the seventh long staircase on the way to the North Tower', short='Cadogan')
place('astro1', 'Astronomy corridor', 7, 'corridor', (-57, -6, -1.5, 3.5), '', 'B6 c28, B1 c14', F, 'On the seventh, at the foot of the tower; the book gives no floor', short='Astronomy way', ends={'left': 'window north'})
place('astro2', 'The next empty corridor', 7, 'corridor', (-57, -52, 3.5, 39), '', 'B6 c28', C, 'Round the first corner from the tower; the stair comes into sight round the second', short='')
place('flitwick', 'Flitwick\'s office', 7, 'room', (-72, -60, 28, 39), 'Thirteenth window along from the West Tower', 'B3 c21', B, 'Seventh floor; the window is number thirteen counted from the West Tower (windows every 5 m)', short='Flitwick')
place('runes', 'Ancient Runes', 7, 'room', (86, 102, 44, 54), 'A carved stone by the door', 'B6 c21', O, 'A class Hermione goes to; no book says where')
place('bathroom_fl', 'Bathroom by the common room', 7, 'washroom', (-90, -81, 27, 39), 'Where Ron runs before a match', 'B6 c24', F, 'On the seventh, near the common room; the book says only near', short='Bathroom')
link('north7', 'paracelsus', (-102.5, 41.5), 'corridor'); link('north7', 'fat_lady_corridor', (-100, 44), 'corridor', 'B5 c13', B); link('fat_lady_corridor', 'gryffindor', (-100, 104), cite='B1 c7', cert=B, trick='password')
link('north7', 'wilfred1', (-77.5, 39), 'corridor'); link('wilfred1', 'wilfred2', (-77.5, 25), 'corridor'); link('wilfred2', 'wilfred3', (-131.5, 25), 'corridor')
link('gallery7', 'south7', (17, 41.5), 'corridor'); link('south7', 'barnabas', (46.8, 44), 'corridor', 'B6 c25', B); link('south7', 'boys_bathroom7', (46.8, 39), cite='B5 c27', cert=B)
link('barnabas', 'long_corridor', (48.6, 57.2), 'corridor'); link('long_corridor', 'gargoyle_corridor', (112, 56.5), 'corridor', 'B6 c25', B); link('gargoyle_corridor', 'backrow7', (114.5, 118), 'corridor')
link('east_landing7', 'backrow7', (17, 120.5), 'corridor', 'B3 c6', B); link('east_landing7', 'cadogan_passage', (0, 120.5), 'corridor')
link('north7', 'astro2', (-54.5, 39), 'corridor'); link('astro2', 'astro1', (-54.5, 3.5), 'corridor')
link('north7', 'flitwick', (-66, 39), cite='B3 c21', cert=B); link('north7', 'bathroom_fl', (-85, 39)); link('long_corridor', 'runes', (94, 54))
link('barnabas', 'requirement', (45, 51.5), 'secret', 'B5 c18', B, reliable=False, trick='opens when you need it')

# ================================================================== towers
for i, nm, r, c, ce, w, y in [('owl', 'West Tower', (-138, -126, 35.5, 47.5), 'B4 c15', F, 'Front, far left', Y(4)), ('rav', 'Ravenclaw Tower', (-74, -61, -12, 1), 'B5 c18', B, 'Western side', Y(5)),
                              ('ast', 'Astronomy Tower', (-6, 6, 0, 12), 'B5 c31', B, 'Its parapet stands directly above the front doors', Y(7)), ('gry', 'Gryffindor Tower', (-109, -91, 104, 122), '', O, 'Far left, at the back; LukeGki has it over the front doors, in the middle', Y(7)),
                              ('north', 'North Tower', (-75, -62, 114, 127), '', F, 'Far back, left', Y(7)), ('head', 'Headmaster\'s tower', (122, 132, 81, 91), '', F, 'Back half, right', Y(7) + 9)]:
    place(i + '_base', nm + ', lower part', 0, 'solid', r, '', c, ce, w, h=y, short=nm) if i != 'ast' else place('ast_base', nm + ', lower part', 2, 'solid', r, '', c, ce, w + '; it stands on the Entrance Hall', y=15.4, h=y - 15.4, short=nm)
place('north_wall', 'Courtyard wall, north', 0, 'solid', (-62, -57, 61.8, 118), '', '', C, 'Carries the north battlements', h=Y(6), short='')
place('back_range', 'Back range, left', 0, 'solid', (-57, 0, 118, 123), '', '', C, 'Closes the courtyard and carries the upper corridors', h=Y(6), short='')
R = (-138, -126, 35.5, 47.5)
stair('owl1', 'West Tower stair, fourth to fifth', 4, 5, R, (-126, 41.5), (-126, 41.5), 'north4', 'north5', 'B4 c15', F, 'The Owlery stair begins on the fourth floor', 'Tight stone spiral', kind='spiral', short='West Tower')
stair('owl2', 'West Tower stair, fifth to seventh', 5, 7, R, (-126, 41.5), (-126, 41.5), 'north5', 'paracelsus', 'B4 c15', C, 'The same stair, further up', 'Tight stone spiral', kind='spiral', short='West Tower')
stair('owl3', 'West Tower stair, seventh to Owlery', 7, 8, R, (-126, 41.5), (-130, 41.5), 'paracelsus', 'owlery', 'B5 c14', O, 'The stair can also be joined from the seventh floor; that rests on our reading of B5 c14', 'Tight stone spiral', kind='spiral', y1=58.14, lvl=7, short='West Tower')
link('wilfred3', 'owl3', (-131.5, 35.5), 'stair')
place('owlery', 'Owlery', 8, 'tower', R, 'Round, no glass in the windows', 'B4 c15', B, 'At the top of the West Tower', y=58.14, h=9)
stair('raven_stair', 'Ravenclaw spiral stair', 5, 8, (-74, -61, -12, 1), (-67.5, 1), (-67.5, -4), 'raven_lobby', 'ravenclaw', 'B7 c29', F, 'A spiral stair that starts on the fifth floor', 'Tight, giddy spiral', kind='spiral', y1=60.0, lvl=5, short='Ravenclaw stair')
place('ravenclaw', 'Ravenclaw common room', 8, 'tower', (-74, -61, -12, 1), 'Eagle knocker that asks riddles; starry dome', 'B5 c18', B, 'In a tower at the western end', y=60.0, h=14, short='Ravenclaw')
stair('astronomy_stair', 'Astronomy Tower stair', 7, 8, (-6, 6, 0, 12), (-6, 2), (0, 6), 'astro1', 'astronomy_top', 'B6 c27', B, 'The spiral stair from the ramparts down into the castle', 'Spiral; door with an iron ring at the top', kind='spiral', y1=108.0, lvl=7, short='Astronomy stair')
place('astronomy_top', 'Astronomy Tower ramparts', 8, 'tower', (-6, 6, 0, 12), 'Open sky; front doors straight below', 'B5 c31', B, 'Directly above the front doors', y=108.0, h=3, short='Astronomy Tower')
stair('moving_stair', 'Gargoyle\'s moving stair', 7, 8, (117, 122, 83.5, 88.5), (117, 86), (122, 86), 'gargoyle_corridor', 'headmaster', 'B6 c10', B, 'Behind the gargoyle on the seventh floor', 'It turns and carries you up', run=22, kind='spiral', y1=57.24, lvl=7, trick='password; moves by itself', short='')
place('headmaster', 'Headmaster\'s office', 8, 'tower', (122, 132, 81, 91), 'Round room; sleeping portraits', 'B4 c28', B, 'Up the hidden stair behind the gargoyle', y=57.24, h=9, short='Dumbledore')
stair('crinoline_stair', 'North Tower spiral', 7, 8, (-75, -62, 114, 127), (-62, 120.5), (-68.5, 120), 'cadogan_passage', 'trapdoor_landing', 'B3 c6', B, 'The narrow spiral stair of the North Tower', 'Crinoline ladies at the foot, sinister monks near the top', kind='spiral', y1=64.08, lvl=7, short='North Tower')
place('trapdoor_landing', 'Landing below the trapdoor', 8, 'landing', (-75, -62, 114, 127), 'Round trapdoor overhead', 'B3 c6', B, 'Top of the North Tower stair', y=64.08, h=3.6, short='')
place('divination', 'Divination classroom', 9, 'tower', (-75, -62, 114, 127), 'Little tables; shelves of teacups', 'B3 c6', B, 'Up the silver ladder, through the trapdoor', y=67.68, h=6, short='Divination')
link('trapdoor_landing', 'divination', (-68.5, 120), 'ladder', 'B3 c6', B, y=(64.08, 67.68), trick='ladder is let down for the class')
stair('boys_stair', 'Boys\' dormitory stair', 7, 8, (-113, -109, 106, 110), (-109, 108), (-109, 108), 'gryffindor', 'boys_dorm', 'B1 c7', B, 'A spiral stair off the common room', 'Spiral', kind='spiral', y1=83.0, lvl=7, short='Boys')
stair('girls_stair', 'Girls\' dormitory stair', 7, 8, (-113, -109, 115, 119), (-109, 117), (-109, 117), 'gryffindor', 'girls_dorm', 'B5 c17', B, 'Off the common room; it melts into a slide for boys', 'Spiral', kind='spiral', y1=61.0, lvl=7, trick='a slide for boys', short='Girls')
place('girls_dorm', 'Girls\' dormitories', 8, 'tower', (-109, -91, 104, 122), 'Not described', '', F, 'In Gryffindor Tower, stacked with the boys\'; which is higher is ours', y=61.0, h=12, short='')
place('boys_dorm', 'Harry\'s dormitory', 9, 'tower', (-109, -91, 104, 122), 'Five four-posters', 'B1 c7', B, 'Up the spiral stair, near the top of a tower', y=83.0, h=6, short='Gryffindor dormitories')

# ================================================================== grounds
G = -1.2
stair('front_steps', 'Front steps', 0, 0, (-4, 4, -3.2, 0), (0, -3.2), (0, 0), 'terrace', 'entrance_hall', 'B4 c28', B, 'Stone steps to the front doors', 'Broad stone steps', run=3.2, y0=G, y1=0.0, short='')
P['front_steps']['level'] = -9
place('terrace', 'Foot of the front steps', -9, 'ground', (-7.9, 11.5, -17, -3.2), 'Great Hall on one side, the Astronomy Tower over the doors', '', C, 'Where carriages stop', y=G, short='Front steps')
place('front_lawn', 'Front lawns', -9, 'ground', (-100, 130, -75, -17), 'Sloping grass', 'B3 c6', F, 'In front of the castle, falling away', y=G, short='Lawns')
link('terrace', 'front_lawn', (0, -17), 'path')


def ground(id, name, rect, y, land, cite, cert, why, frm, path, h=4, kind='ground', **kw):
    place(id, name, -9, kind, rect, land, cite, cert, why, y=y, h=h, **kw)
    link(frm, id, path[0], 'path', cite, cert, y=(P[frm]['y0'], y), path=[list(p) for p in path])


ground('gates', 'Gates with winged boars', (-6, 6, -346, -340), -30, 'Stone columns, winged boars on top', 'B4 c12', B, 'At the end of the sweeping drive', 'front_lawn', [(0, -75), (14, -160), (-12, -250), (0, -340)], short='Gates')
ground('pitch', 'Quidditch pitch', (35, 100, -270, -160), -16, 'Three gold hoops each end', 'B2 c7', F, 'Down the sloping lawns', 'front_lawn', [(65, -75), (65, -160)], h=20, short='Quidditch')
ground('hut', 'Hagrid\'s hut', (-240, -232, -90, -82), -20, 'One wooden room; pumpkins behind', 'B3 c6', B, 'Down the sloping lawns, beside the Forbidden Forest', 'front_lawn', [(-100, -60), (-232, -86)], short='Hagrid')
ground('willow', 'Whomping Willow', (-176, -158, -200, -182), -14, 'A lone, ill-tempered tree', 'B3 c9', B, 'Alone in the grounds', 'front_lawn', [(-100, -70), (-158, -186)], h=12, short='Willow')
ground('forest', 'Forbidden Forest', (-420, -252, -240, 170), -22, 'A wall of dark trees', 'B3 c6', F, 'Beyond Hagrid\'s hut', 'hut', [(-240, -86), (-252, -86)], h=20, short='Forest')
ground('veg_patch', 'Vegetable patch', (-126, -114, 56, 72), -1.6, 'Cabbages', 'B3 c21', B, 'Crossed on the way round to the greenhouses', 'cloister', [(-62, 59.3), (-114, 59.3)], short='Cabbages')
ground('greenhouses', 'Greenhouses', (-172, -136, 56, 84), -2.4, 'Three long glass roofs', 'B1 c8', B, 'Out behind the castle', 'veg_patch', [(-126, 64), (-136, 64)], h=5, short='Greenhouses')
link('front_lawn', 'veg_patch', (-100, -30), 'path', 'B3 c21', O, y=(G, -1.6), path=[[-100, -30], [-148, 10], [-146, 50], [-120, 52], [-120, 56]])
SHORE = 'a gentle shore; castle/outside has one'  # the lake has dropped 102 m below these two
ground('beech', 'Beech tree by the lake', (156, 164, -70, -62), -8, 'A broad beech', 'B5 c28', O, 'The book has it beside the lake. The shore below is too far down here, so it stands on the lawn for now; the outside view moves it', 'front_lawn', [(130, -64), (156, -66)], h=12, short='Beech', waiting=SHORE)
ground('tomb', 'White tomb', (156, 164, -112, -104), -8, 'White marble', 'B6 c30', O, 'The book has it beside the lake. Waiting with the beech', 'beech', [(160, -70), (160, -104)], short='White tomb', waiting=SHORE)
place('lake', 'The lake', -9, 'water', (170, 900, -640, 400), 'Black water; the giant squid', 'B1 c6', B, 'Below the castle, which stands high above it', y=-110.5, h=.5, short='Lake')
ground('harbour', 'Underground harbour', (118, 130, 112, 124), -110.5, 'Rocks and pebbles; small boats', 'B1 c6', B, 'Under the castle, at the end of a dark water tunnel. A passage in the rock climbs to the grass below the walls', 'front_lawn', [(130, -25), (142, 20), (142, 105), (122, 105), (122, 0), (142, 0), (142, 100), (124, 112)], h=6, kind='cave', short='Boats')
link('harbour', 'lake', (130, 118), 'water', 'B1 c6', B, y=(-110.5, -110.5), reliable=False, trick='by boat, through the tunnel; a curtain of ivy hides its mouth', path=[(130, 118), (170, 118)])

exec((HERE / 'hidden.py').read_text())
exec((HERE / 'things.py').read_text())

# ================================================================== book journeys, checked by check.py


def journey(name, cite, via, turns=(), least=None, most=None, **kw): J.append(dict(name=name, cite=cite, via=via, turns=[list(t) for t in turns], leastMinutes=least, mostMinutes=most, **kw))


UP = ['marble1', 'marble2', 'marble3', 'marble4', 'marble5', 'marble6', 'marble7', 'front_gallery7']
journey('Great Hall to the troll tapestry', 'B5 c18', ['great_hall', 'entrance_hall'] + UP + ['south7', 'barnabas'], [('barnabas', 'left')], 2.5)
journey('Front doors to the gargoyle', 'B4 c28', ['front_steps'] + UP + ['south7', 'barnabas', 'long_corridor', 'gargoyle_corridor', 'moving_stair'], (), 3, None, bookMinutes=5, bookPace='running')
journey('Front doors to the Fat Lady', 'B4 c19', ['front_steps'] + UP + ['north7', 'fat_lady_corridor', 'gryffindor'], [('north7', 'right')], 3, None, bookMinutes=5, bookPace='running')
journey('Great Hall to the Fat Lady', 'B5 c13', ['great_hall'] + UP + ['north7', 'fat_lady_corridor', 'gryffindor'], [('north7', 'right')], 3)
journey('Fat Lady to the gargoyle, past the trolls', 'B6 c25', ['gryffindor', 'fat_lady_corridor', 'north7', 'south7', 'barnabas', 'long_corridor', 'gargoyle_corridor', 'moving_stair'], [('north7', 'left'), ('barnabas', 'left'), ('long_corridor', 'right'), ('gargoyle_corridor', 'left')], 1, None, corners=2, cornersBefore='barnabas')
journey('Troll tapestry to the gargoyle', 'B5 c27', ['barnabas', 'long_corridor', 'gargoyle_corridor', 'moving_stair'], [('gargoyle_corridor', 'left')], None, 5)
journey('Seventh-floor corridor down to the boys\' bathroom', 'B6 c24', ['barnabas', 'south7', 'front_gallery7', 'marble7', 'back_gallery6', 'middle_left6', 'bathroom6'], (), None, 5)
journey('Astronomy Tower to the front doors, by the stairs', 'B6 c28', ['astronomy_top', 'astronomy_stair', 'astro1', 'astro2', 'north7', 'front_gallery7', 'marble7', 'marble4', 'marble1', 'entrance_hall', 'front_steps'], [('astro2', 'right'), ('north7', 'right')], None, None, corners=2, cornersBefore='front_gallery7', sight=['north7', 25])
journey('Astronomy Tower to the front doors, by the hidden stair', 'B6 c28', ['astronomy_top', 'astronomy_stair', 'astro1', 'astro2', 'north7', 'h_vanishing', 'north5', 'front_gallery5', 'marble5', 'marble1', 'entrance_hall', 'front_steps'], [('astro2', 'right'), ('north7', 'right')], None, None, tricks=True, quickerThan='Astronomy Tower to the front doors, by the stairs')
journey('Great Hall to Divination', 'B3 c6', ['great_hall', 'marble1', 'back7', 'east_landing7', 'cadogan_passage', 'crinoline_stair', 'divination'], [('cadogan_passage', 'left')], None, None, bookMinutes=10, bookPace='hurrying, lost')
journey('Fat Lady to the Owlery, short way', 'B5 c14', ['gryffindor', 'fat_lady_corridor', 'paracelsus', 'owl3', 'owlery'], [('north7', 'right')])
journey('Fat Lady to the Owlery, long way', 'B5 c14', ['gryffindor', 'fat_lady_corridor', 'north7', 'wilfred1', 'wilfred2', 'wilfred3', 'owl3', 'owlery'], [('north7', 'left')])
journey('Defence office to Myrtle\'s bathroom', 'B2 c16', ['defence_office', 'west3', 'defence_stair', 'west2', 'myrtle'])
journey('Great Hall to Snape\'s office', 'B2 c5', ['great_hall', 'entrance_hall', 'dungeon_stair', 'dungeon_passage', 'snape_office'])
journey('Great Hall to the kitchens', 'B4 c21', ['great_hall', 'entrance_hall', 'kitchen_stair', 'kitchen_corridor', 'kitchens'])
journey('West Tower to the hospital wing', 'B3 c22', ['owlery', 'owl3', 'owl2', 'north5', 'marble5', 'marble4', 'hospital'])
journey('Prefects\' bathroom to the second floor, by the tapestry', 'B4 c25', ['prefect_bath', 'south5', 'marble5', 'back_gallery4', 'h_tapestry', 'middle2'], (), None, None, tricks=True)
journey('Gryffindor Tower to Hagrid\'s hut', 'B3 c6', ['gryffindor', 'marble7', 'marble1', 'front_steps', 'front_lawn', 'hut'])

# Claims of the form "A is nearer than B", from the same starting place.
NEARER = [dict(start='barnabas', near='library', far='gryffindor', cite='B5 c27'), dict(start='barnabas', near='owlery', far='gryffindor', cite='B5 c27')]

P['great_hall']['endWindows'] = dict(wall='right', x=83.75, built='hall/c ENDWIN', windows=[dict(z=-13, width=5, sill=6.2, spring=13.2), dict(z=-20.6, width=3.6, sill=6.2, spring=11.2), dict(z=-5.4, width=3.6, sill=6.2, spring=11.2)])
P['front_gallery7']['arriveFacing'] = 'front of the castle (west)'
P['barnabas']['needs'] = 'Open the built end wall beside the vase (local x = -7.5) and 3.6 m of the tapestry wall beside the window (local x 3.9 to 7.5)'
P['barnabas']['localToCastle'] = f'x = 45 + localZ ; z = -(51.5 + localX) ; y = {Y(7)} + localY'
P['entrance_hall']['localToCastle'] = 'hall/c: x = 11.75 - localZ ; z = localX - 13 ; y = localY'

exec((HERE / 'export.py').read_text())
if __name__ == '__main__': main()
