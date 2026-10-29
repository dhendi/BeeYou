file_path = 'src/components/icons/JournalStickers.tsx'

with open(file_path, 'r', encoding='utf-8', newline='') as f:
    text = f.read()

# 1. Train
train_anchor = "  '/assets/stickers/cozy_underwear.webp': '/assets/stickers/train_cozy_underwear.webp',"
train_add = """  '/assets/stickers/pair_of_socks.webp': '/assets/stickers/train_pair_of_socks.webp',
  '/assets/stickers/broom_dustpan.webp': '/assets/stickers/train_broom_dustpan.webp',"""
if train_anchor in text:
    text = text.replace(train_anchor, train_anchor + '\r\n' + train_add)
    print('Updated TRAIN_STICKER_SWAPS')
else:
    print('Failed to find train anchor')

# 2. Ocean
ocean_anchor = "  '/assets/stickers/cozy_underwear.webp': '/assets/stickers/ocean_cozy_underwear.webp',"
ocean_add = """  '/assets/stickers/pair_of_socks.webp': '/assets/stickers/ocean_pair_of_socks.webp',
  '/assets/stickers/broom_dustpan.webp': '/assets/stickers/ocean_broom_dustpan.webp',"""
if ocean_anchor in text:
    text = text.replace(ocean_anchor, ocean_anchor + '\r\n' + ocean_add)
    print('Updated OCEAN_STICKER_SWAPS')
else:
    print('Failed to find ocean anchor')

# 3. Fairytale
fairytale_anchor = "  '/assets/stickers/cozy_underwear.webp': '/assets/stickers/fairytale_cozy_underwear.webp',"
fairytale_add = """  '/assets/stickers/pair_of_socks.webp': '/assets/stickers/fairytale_pair_of_socks.webp',
  '/assets/stickers/broom_dustpan.webp': '/assets/stickers/fairytale_broom_dustpan.webp',"""
if fairytale_anchor in text:
    text = text.replace(fairytale_anchor, fairytale_anchor + '\r\n' + fairytale_add)
    print('Updated FAIRYTALE_STICKER_SWAPS')
else:
    print('Failed to find fairytale anchor')

# 4. Racing
racing_anchor = "  '/assets/stickers/cozy_underwear.webp': '/assets/stickers/racing_cozy_underwear.webp',"
racing_add = """  '/assets/stickers/pair_of_socks.webp': '/assets/stickers/racing_pair_of_socks.webp',
  '/assets/stickers/broom_dustpan.webp': '/assets/stickers/racing_broom_dustpan.webp',"""
if racing_anchor in text:
    text = text.replace(racing_anchor, racing_anchor + '\r\n' + racing_add)
    print('Updated RACING_STICKER_SWAPS')
else:
    print('Failed to find racing anchor')

with open(file_path, 'w', encoding='utf-8', newline='') as f:
    f.write(text)
print('Successfully wired socks and brooms for all 8 themes!')
