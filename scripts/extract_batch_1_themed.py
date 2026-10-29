import os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

input_path = 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935/.user_uploaded/media_1793238491166_86f49959.png'
artifact_dir = 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935'
output_dir = 'public/assets/stickers'
os.makedirs(output_dir, exist_ok=True)

img = Image.open(input_path).convert('RGBA')

# 12 icons: 4 rows x 3 columns
# Row 0: Turtle (Underwear, Socks, Broom)
# Row 1: Dino (Underwear, Socks, Broom)
# Row 2: Frog (Underwear, Socks, Broom)
# Row 3: Space (Underwear, Socks, Broom)

items = [
    # Row 0 - Turtle
    ('turtle_cozy_underwear.webp', 128, 130, 107.5),
    ('turtle_pair_of_socks.webp', 382, 129, 107.5),
    ('turtle_broom_dustpan.webp', 632, 125, 107.5),
    
    # Row 1 - Dino
    ('dino_cozy_underwear.webp', 128, 370, 107.0),
    ('dino_pair_of_socks.webp', 379, 369, 107.0),
    ('dino_broom_dustpan.webp', 630, 366, 107.0),
    
    # Row 2 - Frog
    ('frog_cozy_underwear.webp', 128, 614, 107.0),
    ('frog_pair_of_socks.webp', 378, 614, 107.0),
    ('frog_broom_dustpan.webp', 633, 615, 107.0),
    
    # Row 3 - Space
    ('space_cozy_underwear.webp', 127, 878, 107.0),
    ('space_pair_of_socks.webp', 378, 879, 107.0),
    ('space_broom_dustpan.webp', 632, 874, 107.0),
]

target_size = (256, 256)
extracted_images = []

for filename, cx, cy, rad in items:
    # 4x supersampled extraction for pristine anti-aliasing
    scale = 4
    crop_size = int((rad + 4) * 2)
    left = int(cx - crop_size / 2)
    top = int(cy - crop_size / 2)
    right = left + crop_size
    bottom = top + crop_size
    
    cropped = img.crop((left, top, right, bottom))
    hi_cropped = cropped.resize((crop_size * scale, crop_size * scale), Image.Resampling.LANCZOS)
    
    # Create smooth circular mask at 4x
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
    
    # Apply 1px gaussian blur to mask at 4x for subtle feathering
    hi_mask = hi_mask.filter(ImageFilter.GaussianBlur(1.0))
    
    # Apply alpha mask
    hi_cropped.putalpha(hi_mask)
    
    # Resize down to target 256x256
    final_sticker = hi_cropped.resize(target_size, Image.Resampling.LANCZOS)
    
    # Save webp
    dest_path = os.path.join(output_dir, filename)
    final_sticker.save(dest_path, 'WEBP', quality=95)
    print(f'Saved {filename} ({target_size[0]}x{target_size[1]})')
    extracted_images.append((filename, final_sticker))

# Build review grid image (3 cols x 4 rows)
review_grid = Image.new('RGBA', (3 * 266 + 10, 4 * 266 + 10), (245, 245, 240, 255))
for idx, (filename, sticker) in enumerate(extracted_images):
    row = idx // 3
    col = idx % 3
    x = 10 + col * 266
    y = 10 + row * 266
    review_grid.paste(sticker, (x, y), sticker)

review_path = os.path.join(artifact_dir, 'extracted_12_theme_batch1_review.png')
review_grid.save(review_path, 'PNG')
print(f'Review grid saved to: {review_path}')
