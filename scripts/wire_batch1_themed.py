import sys

file_path = 'src/components/icons/JournalStickers.tsx'

with open(file_path, 'r', encoding='utf-8', newline='') as f:
    text = f.read()

# 1. Turtle
turtle_anchor = "  '/assets/stickers/sponge_cleaning_cloth.webp': '/assets/stickers/turtle_cleaning_sponge.webp',"
turtle_add = """  '/assets/stickers/cozy_underwear.webp': '/assets/stickers/turtle_cozy_underwear.webp',
  '/assets/stickers/pair_of_socks.webp': '/assets/stickers/turtle_pair_of_socks.webp',
  '/assets/stickers/broom_dustpan.webp': '/assets/stickers/turtle_broom_dustpan.webp',"""
if turtle_anchor in text:
    text = text.replace(turtle_anchor, turtle_anchor + '\r\n' + turtle_add)
    print('Updated TURTLE_STICKER_SWAPS')
else:
    print('Failed to find turtle anchor')

# 2. Dino
dino_anchor = "  '/assets/stickers/sponge_cleaning_cloth.webp': '/assets/stickers/dino_cleaning_sponge.webp',"
dino_add = """  '/assets/stickers/cozy_underwear.webp': '/assets/stickers/dino_cozy_underwear.webp',
  '/assets/stickers/pair_of_socks.webp': '/assets/stickers/dino_pair_of_socks.webp',
  '/assets/stickers/broom_dustpan.webp': '/assets/stickers/dino_broom_dustpan.webp',"""
if dino_anchor in text:
    text = text.replace(dino_anchor, dino_anchor + '\r\n' + dino_add)
    print('Updated DINO_STICKER_SWAPS')
else:
    print('Failed to find dino anchor')

# 3. Frog
frog_anchor = "  '/assets/stickers/sponge_cleaning_cloth.webp': '/assets/stickers/frog_cleaning_sponge.webp',"
frog_add = """  '/assets/stickers/cozy_underwear.webp': '/assets/stickers/frog_cozy_underwear.webp',
  '/assets/stickers/pair_of_socks.webp': '/assets/stickers/frog_pair_of_socks.webp',
  '/assets/stickers/broom_dustpan.webp': '/assets/stickers/frog_broom_dustpan.webp',"""
if frog_anchor in text:
    text = text.replace(frog_anchor, frog_anchor + '\r\n' + frog_add)
    print('Updated FROG_STICKER_SWAPS')
else:
    print('Failed to find frog anchor')

# 4. Space
space_anchor = "  '/assets/stickers/sponge_cleaning_cloth.webp': '/assets/stickers/space_cleaning_sponge.webp',"
space_add = """  '/assets/stickers/cozy_underwear.webp': '/assets/stickers/space_cozy_underwear.webp',
  '/assets/stickers/pair_of_socks.webp': '/assets/stickers/space_pair_of_socks.webp',
  '/assets/stickers/broom_dustpan.webp': '/assets/stickers/space_broom_dustpan.webp',"""
if space_anchor in text:
    text = text.replace(space_anchor, space_anchor + '\r\n' + space_add)
    print('Updated SPACE_STICKER_SWAPS')
else:
    print('Failed to find space anchor')

with open(file_path, 'w', encoding='utf-8', newline='') as f:
    f.write(text)
print('Successfully wired Batch 1 into JournalStickers.tsx')
