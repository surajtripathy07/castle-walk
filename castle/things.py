# Things to recognise along the way. Run by build_map.py. BOOK signs are where the book puts them, to the corridor; the metre is ours.
sign('The Fat Lady', 'fat_lady_corridor', -100, 104, 'B1 c9', B, 'Fat Lady')
sign('Window toward Hagrid\'s hut', 'north7', -101, 39, 'B5 c13', B)
sign('Window behind the high table', 'great_hall', 83.75, 13, cert=C)
sign('Lachlan the Lanky', 'north7', -25, 44, 'B5 c13', B, 'Lachlan')
sign('Barnabas and the trolls', 'barnabas', 48.6, 51.5, 'B5 c18', B, 'Trolls')
sign('Man-size vase', 'barnabas', 45, 44.8, 'B5 c18', B)
sign('Window just past the blank wall', 'barnabas', 46.8, 59, 'B5 c18', B)
sign('Ugly dragon-shaped vase', 'south7', 42, 44, 'B5 c27', O)
sign('Blue-and-white vase in a niche', 'north7', -70, 44, 'B6 c25', O)
sign('Sir Cadogan', 'east_landing7', 8, 123, 'B3 c6', B, 'Cadogan')
sign('The gargoyle', 'gargoyle_corridor', 117, 86, 'B6 c10', B, 'Gargoyle')
sign('Paracelsus', 'paracelsus', -114, 39, 'B5 c14', O, 'Paracelsus')
sign('Wilfred the Wistful', 'wilfred1', -80, 32, 'B5 c14', O, 'Wilfred')
sign('Women in crinolines', 'crinoline_stair', -68.5, 127, 'B3 c6', B)
sign('Suit of armour Harry walks into', 'south7', 30, 44, 'B6 c24', O)
sign('Suit of armour that explodes', 'north7', -48, 39, 'B6 c28', O)
sign('House hourglasses', 'entrance_hall', 5.4, 25, 'B5 c28', B)
sign('Suit of armour by the front doors', 'entrance_hall', -5.4, 1.5, 'B2 c12', B)
sign('Stone griffin', 'side_corridor', 44, 56.8, 'B1 c10', F, 'Griffin')
sign('Writing on the wall, between two windows', 'west2', -78, 10.5, 'B2 c8', B, 'Writing')
sign('Witch in a meadow, next to the card-playing wizards', 'west2', -68, 10.5, 'B5 c28', F)
sign('Map of Argyllshire', 'middle2', 60, 59.3, 'B3 c9', O, 'Argyllshire')
sign('Suit of armour whose helmet follows you', 'west3', -62, 10.5, 'B5 c29', O)
sign('Bust that mumbles in Latin', 'west3', -46, 15.5, 'B5 c32', O)
sign('One-eyed witch', 'middle3', 38.5, 61.8, 'B3 c10', B, 'Witch')
sign('Drunk monks', 'south3', 50, 44, 'B6 c17', B, 'Drunk monks')
sign('Large vase, halfway', 'north4', -71, 39, 'B4 c15', B, 'Vase')
sign('Big mirror', 'north4', -44, 44, 'B3 c10', F, 'Mirror')
sign('Landscape with trees', 'north4', -96, 44, 'B3 c8', O, 'Landscape')
sign('Tall suit of armour', 'back_gallery4', 60, 59.3, 'B1 c12', B, 'Armour')
sign('Boris the Bewildered', 'south5', 60, 44, 'B4 c23', B, 'Boris')
sign('Gregory the Smarmy', 'backrow5', 95, 120.5, 'B5 c29', F, 'Gregory')
sign('A patch of swamp behind a rope', 'backrow5', 70, 118, 'B5 c30', B)
sign('Loose windowpane and dead torches', 'gallery5', 17, 92, 'B2 c11', O)
sign('Empty plinth', 'middle6', 60, 59.3, 'B7 c31', O, 'Plinth')
sign('Silver fruit bowl', 'kitchen_corridor', 11.5, 20, 'B4 c21', B, 'Fruit bowl')
sign('Bare damp wall', 'dungeon_last', -50, 123, 'B2 c12', B)
sign('Two stone gargoyles', 'cloister', -24, 56.8, 'B5 c17', B)
# Ours, so that no reach is blank: one clear thing each, never the same twice.
for nm, pl, x, f in [
    ('Arched window with a broken corner', 'west_row0', -50, 10.5), ('Tall clock with no hands', 'west_row0', -24, 15.5), ('Row of umbrella stands', 'link0', -40, 45), ('Cats in a basket, painted', 'link0', -35, 24),
    ('Moss-green sundial', 'cloister', -50, 56.8), ('Bench with carved names', 'cloister', -4, 56.8), ('A ship in a bottle, full size', 'gallery0', 17, 72), ('Huge iron bell', 'gallery0', 17, 94), ('Lantern shaped like an owl', 'gallery0', 12, 112),
    ('Chained iron door', 'dungeon_passage', -14.71, 10), ('Stone basin, always full', 'dungeon_passage', -14.71, 50), ('Dripping stone face', 'dungeon_passage', -19.7, 42), ('Three locked arches', 'dungeon_bend', -32, 60), ('Worn steps that go nowhere, railed off', 'dungeon_bend', -52, 55), ('Green lamp', 'dungeon_deep', -70, 76), ('Snake worn smooth', 'dungeon_deep', -65, 98),
    ('Trifle, painted, still wobbling', 'kitchen_corridor', 6.5, 8), ('Ham the size of a horse, painted', 'kitchen_corridor', 6.5, 33),
    ('Goblin war in forty panels', 'north1', -56, 39), ('Sleeping judges', 'north1', -24, 44), ('Tartan curtain', 'west1', -38, 10.5), ('Stone cat', 'west1', -58, 15.5), ('A painted stag hunt', 'link1', -28.1, 28),
    ('Shelf of old shoes', 'gallery1', 17, 70), ('Window with a red pane', 'gallery1', 17, 92), ('Round table portrait', 'gallery1', 12, 78), ('Stuffed pike', 'gallery1', 12, 112),
    ('Painted apple picker', 'north2', -40, 39), ('Two crossed halberds', 'north2', -56, 44), ('Broken lute in a case', 'link2', -62, 27), ('Damp patch shaped like a boot', 'west2', -92, 15.5), ('Sea battle painting', 'gallery2', 17, 76), ('Chessboard set in the wall', 'gallery2', 12, 90), ('Huntress with one glove', 'middle2', 28, 61.8),
    ('Mummy case, shut', 'north3', -24, 39), ('A tall fan of swords', 'north3', -56, 44), ('Skeleton of a small dragon', 'link3', -62, 26), ('Cracked foe-glass', 'west3', -88, 15.5), ('Cup with no name on it', 'gallery3', 17, 80), ('Runner in a laurel crown', 'gallery3', 12, 100), ('Feather floating in a jar', 'south3', 26, 44), ('Candle that never drips', 'south3', 74, 39), ('Lake-blue curtain', 'backrow3', 28, 123), ('Nurse with a huge bottle, painted', 'backrow3', 84, 118), ('Knight with his visor jammed', 'armour_gallery', 36, 102), ('Pike higher than the ceiling, bent', 'armour_gallery', 41, 112), ('Cauldron maker, painted', 'middle3', 24, 56.8),
    ('Stack of returned books', 'north4', -28, 39), ('Owl feathers on the sill', 'north4', -120, 39), ('Globe of the moon', 'gallery4', 17, 88), ('Reading monk', 'gallery4', 12, 72), ('Stone bookworm', 'back_gallery4', 28, 61.8),
    ('Blue glass window', 'north5', -60, 39), ('Star chart on a ceiling panel', 'north5', -28, 44), ('Marble hand holding a quill', 'north5', -84, 39), ('Feather mosaic', 'north5', -112, 44), ('Bronze eagle lamp', 'raven_lobby', -70, 14), ('Blue curtain', 'raven_lobby', -65, 30), ('Mermaid relief', 'south5', 24, 39), ('Teapot that was a tortoise, cased', 'gallery5', 12, 70), ('Sword swallower, painted', 'gallery5', 12, 106), ('Rope and warning sign', 'backrow5', 34, 118),
    ('Heron window', 'middle_left6', -30, 61.8), ('Puddle that never dries', 'middle_left6', -56, 56.8), ('Broken battlement', 'battlements', -62, 80), ('Brass telescope', 'battlements', -62, 104), ('Weather-worn lion', 'back_left6', -44, 123), ('Painted regatta', 'back_left6', -20, 118), ('Window seat', 'back_left6', 4, 123), ('Row of sleeping owls, painted', 'backrow3', 56, 118), ('Porcelain cow', 'south5', 44, 39), ('Barrel organ', 'backrow5', 52, 123), ('Wheel of fortune, stuck', 'middle6', 46, 56.8), ('Pineapple carved in wood', 'backrow6', 30, 118), ('Gold-framed dinner party', 'backrow6', 62, 123), ('Hourglass with green sand', 'backrow6', 84, 118), ('Duelling harpists', 'gallery6', 12, 76), ('Cabinet of crystal balls, cracked', 'gallery6', 17, 92), ('Saint with a fishing rod', 'gallery6', 12, 48), ('Faded sea chart', 'middle6', 26, 61.8),
    ('Painted hawk with a bell', 'north7', -86, 44), ('Window over the moat stones', 'fat_lady_corridor', -97.5, 60), ('Vineyard painting', 'fat_lady_corridor', -102.5, 80), ('Window seat over the courtyard', 'fat_lady_corridor', -97.5, 94), ('Stair-hall lantern', 'gallery7', 12, 52), ('Juggler, painted', 'gallery7', 17, 72), ('Bust with a dented nose', 'gallery7', 12, 92), ('Moon window', 'gallery7', 17, 110),
    ('Lead window with a swan', 'long_corridor', 62, 59), ('Silent choir, painted', 'long_corridor', 82, 54), ('Phoenix feather under glass', 'gargoyle_corridor', 112, 66), ('Empty frame', 'gargoyle_corridor', 112, 106), ('Lake window, round', 'backrow7', 30, 123), ('Waterwheel painting', 'backrow7', 56, 118), ('Window over the cliff', 'backrow7', 80, 123), ('Spinning weathercock, indoors', 'cadogan_passage', -14, 118), ('Grey pony\'s empty field', 'cadogan_passage', -38, 123),
    ('Bookworm window', 'back_gallery4', -38, 61.8), ('Painted otter', 'back_gallery4', -12, 61.8), ('Rune stone', 'long_corridor', 104, 59), ('Stone swan', 'backrow7', 102, 118), ('Window over the front steps', 'astro1', -14, -1.5), ('Iron star map', 'astro1', -32, 3.5), ('Cold brazier', 'astro1', -48, -1.5), ('Draught that blows out candles', 'astro2', -57, 20), ('Window on the drive', 'wilfred2', -90, 20), ('Window on the gates', 'wilfred2', -108, 20), ('Window on the Willow', 'wilfred2', -126, 20), ('Window on the forest', 'wilfred3', -134, 30)]:
    sign(nm, pl, x, f, cert=C)
