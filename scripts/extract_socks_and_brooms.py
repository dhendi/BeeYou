import os
from PIL import Image, ImageDraw, ImageFilter

input_path = 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935/.user_uploaded/media_1793239243301_e2098c00.png'
artifact_dir = 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935'
output_dir = 'public/assets/stickers'
os.makedirs(output_dir, exist_ok=True)

img = Image.open(input_path).convert('RGBA')

items = [
    # Row 0 - Socks
    ('train_pair_of_socks.webp', 125, 129, 111.5),
    ('ocean_pair_of_socks.webp', 381, 129, 111.5),
    ('fairytale_pair_of_socks.webp', 637, 129, 111.5),
    ('racing_pair_of_socks.webp', 893, 129, 111.5),
    
    # Row 1 - Brooms & Dustpans
    ('train_broom_dustpan.webp', 122, 366, 112.0),
    ('ocean_broom_dustpan.webp', 387, 372, 112.0),
    ('fairytale_broom_dustpan.webp', 636, 369, 112.0),
    ('racing_broom_dustpan.webp', 892, 369, 112.0),
]

target_size = (256, 256)
extracted_images = []

for filename, cx, cy, rad in items:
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
    extracted_images.append((filename, final_sticker))

# Build review grid (4 cols x 2 rows)
review_grid = Image.new('RGBA', (4 * 266 + 10, 2 * 266 + 10), (245, 245, 240, 255))
for idx, (filename, sticker) in enumerate(extracted_images):
    row = idx // 4
    col = idx % 4
    x = 10 + col * 266
    y = 10 + row * 266
    review_grid.paste(sticker, (x, y), sticker)

review_path = os.path.join(artifact_dir, 'extracted_8_socks_brooms_review.png')
review_grid.save(review_path, 'PNG')
print(f'Review grid saved to: {review_path}')
