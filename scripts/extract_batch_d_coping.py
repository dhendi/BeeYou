import os
from PIL import Image, ImageDraw, ImageFilter

input_path = 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935/.user_uploaded/media_1793243401135_22adbc12.png'
artifact_dir = 'C:/Users/dhenp/.gemini/antigravity/brain/74eea9cb-9d1e-45ad-af1c-852fac63e935'
output_dir = 'public/assets/stickers'
os.makedirs(output_dir, exist_ok=True)

img = Image.open(input_path).convert('RGBA')

items = [
    # Row 0 - Fairytale Kingdom
    ('fairytale_weighted_blanket.webp', 133.62, 143.78, 119.5),
    ('fairytale_calming_sensory_tent.webp', 385.85, 143.35, 119.2),
    ('fairytale_sensory_chew_necklace.webp', 637.22, 143.47, 119.3),
    ('fairytale_sensory_squeeze_ball.webp', 889.16, 143.89, 119.5),
    
    # Row 1 - Turbo Racing
    ('racing_weighted_blanket.webp', 133.87, 432.06, 120.6),
    ('racing_calming_sensory_tent.webp', 385.96, 431.04, 121.5),
    ('racing_sensory_chew_necklace.webp', 637.47, 431.57, 121.1),
    ('racing_sensory_squeeze_ball.webp', 889.50, 432.00, 120.8),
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

review_path = os.path.join(artifact_dir, 'extracted_8_batch_d_coping_review.png')
review_grid.save(review_path, 'PNG')
print(f'Review grid saved to: {review_path}')
