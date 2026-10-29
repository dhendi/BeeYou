import os
from PIL import Image, ImageDraw, ImageFilter

input_path = 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935/.user_uploaded/media_1793241323460_279b3618.png'
artifact_dir = 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935'
output_dir = 'public/assets/stickers'
os.makedirs(output_dir, exist_ok=True)

img = Image.open(input_path).convert('RGBA')

# Accurate detected badge positions: (filename, aliases, cx, cy, radius)
items = [
    # Row 0
    ('coat_on_hook.webp', ['hang_up_jacket.webp'], 128.51, 147.77, 121.5),
    ('shoe_rack_tidy.webp', ['put_shoes_away.webp'], 384.03, 147.80, 121.6),
    ('unpack_backpack.webp', ['backpack_lunchbox.webp'], 638.99, 147.79, 121.6),
    ('weighted_blanket.webp', ['weighted_lap_pad.webp'], 894.82, 147.78, 121.5),
    
    # Row 1
    ('sensory_squeeze_ball.webp', ['stress_squeeze_ball.webp'], 128.50, 428.89, 123.3),
    ('calming_sensory_tent.webp', ['sensory_nook_tent.webp'], 384.50, 428.89, 123.3),
    ('sensory_chew_necklace.webp', ['chewelry_pendant.webp'], 639.50, 428.91, 123.3),
    ('grounding_five_senses.webp', ['five_senses_grounding.webp'], 895.00, 428.90, 123.3),
]

target_size = (256, 256)
extracted_images = []

for filename, aliases, cx, cy, rad in items:
    scale = 4
    crop_size = int((rad + 4) * 2)
    left = int(cx - crop_size / 2)
    top = int(cy - crop_size / 2)
    right = left + crop_size
    bottom = top + crop_size
    
    cropped = img.crop((left, top, right, bottom))
    hi_cropped = cropped.resize((crop_size * scale, crop_size * scale), Image.Resampling.LANCZOS)
    
    hi_mask = Image.new('L', (crop_size * scale, crop_size * scale), 0)
    draw = ImageDraw.Draw(hi_mask)
    hi_center = (crop_size * scale) / 2.0
    hi_rad = rad * scale
    draw.ellipse([
        hi_center - hi_rad,
        hi_center - hi_rad,
        hi_center + hi_rad,
        hi_center + hi_rad
    ], fill=255)
    
    hi_mask = hi_mask.filter(ImageFilter.GaussianBlur(1.0))
    hi_cropped.putalpha(hi_mask)
    
    final_sticker = hi_cropped.resize(target_size, Image.Resampling.LANCZOS)
    
    dest_path = os.path.join(output_dir, filename)
    final_sticker.save(dest_path, 'WEBP', quality=95)
    print(f'Saved {filename} ({target_size[0]}x{target_size[1]})')
    
    for alias in aliases:
        alias_path = os.path.join(output_dir, alias)
        final_sticker.save(alias_path, 'WEBP', quality=95)
        print(f'  -> Alias {alias}')
        
    extracted_images.append((filename, final_sticker))

# Build review grid (4 cols x 2 rows)
review_grid = Image.new('RGBA', (4 * 266 + 10, 2 * 266 + 10), (245, 245, 240, 255))
for idx, (filename, sticker) in enumerate(extracted_images):
    row = idx // 4
    col = idx % 4
    x = 10 + col * 266
    y = 10 + row * 266
    review_grid.paste(sticker, (x, y), sticker)

review_path = os.path.join(artifact_dir, 'extracted_8_habits_coping_review.png')
review_grid.save(review_path, 'PNG')
print(f'Review grid saved to: {review_path}')
