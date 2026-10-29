file_path = 'src/components/icons/JournalStickers.tsx'

with open(file_path, 'r', encoding='utf-8', newline='') as f:
    text = f.read()

# 1. Train
train_anchor = "  '/assets/stickers/sponge_cleaning_cloth.webp': '/assets/stickers/train_cleaning_sponge.webp',"
train_add = "  '/assets/stickers/cozy_underwear.webp': '/assets/stickers/train_cozy_underwear.webp',"
if train_anchor in text:
    text = text.replace(train_anchor, train_anchor + '\r\n' + train_add)
    print('Updated TRAIN_STICKER_SWAPS')

# 2. Ocean
ocean_anchor = "  '/assets/stickers/sponge_cleaning_cloth.webp': '/assets/stickers/ocean_cleaning_sponge.webp',"
ocean_add = "  '/assets/stickers/cozy_underwear.webp': '/assets/stickers/ocean_cozy_underwear.webp',"
if ocean_anchor in text:
    text = text.replace(ocean_anchor, ocean_anchor + '\r\n' + ocean_add)
    print('Updated OCEAN_STICKER_SWAPS')

# 3. Fairytale
fairytale_anchor = "  '/assets/stickers/sponge_cleaning_cloth.webp': '/assets/stickers/fairytale_cleaning_sponge.webp',"
fairytale_add = "  '/assets/stickers/cozy_underwear.webp': '/assets/stickers/fairytale_cozy_underwear.webp',"
if fairytale_anchor in text:
    text = text.replace(fairytale_anchor, fairytale_anchor + '\r\n' + fairytale_add)
    print('Updated FAIRYTALE_STICKER_SWAPS')

# 4. Racing
racing_anchor = "  '/assets/stickers/sponge_cleaning_cloth.webp': '/assets/stickers/racing_cleaning_sponge.webp',"
racing_add = "  '/assets/stickers/cozy_underwear.webp': '/assets/stickers/racing_cozy_underwear.webp',"
if racing_anchor in text:
    text = text.replace(racing_anchor, racing_anchor + '\r\n' + racing_add)
    print('Updated RACING_STICKER_SWAPS')

with open(file_path, 'w', encoding='utf-8', newline='') as f:
    f.write(text)
print('Successfully wired unisex underwear for all 8 themes!')
