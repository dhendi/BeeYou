import os
import shutil
import soundfile as sf
import numpy as np

BACKUP_DIR = 'public/sounds_backup'
SOUNDS_DIR = 'public/sounds'

if not os.path.exists(BACKUP_DIR):
    shutil.copytree(SOUNDS_DIR, BACKUP_DIR)
    print(f"Created backup in {BACKUP_DIR}")
else:
    print(f"Using existing backup in {BACKUP_DIR}")

files = [f for f in os.listdir(SOUNDS_DIR) if f.endswith('.mp3')]
files.sort()

target_duration_sec = 75.0
standard_crossfade_sec = 3.5

report = []
total_orig_bytes = 0
total_new_bytes = 0

def resample_if_needed(data, sr, target_sr=44100):
    if sr in [44100, 48000]:
        return data, sr
    num_orig = len(data)
    num_target = int(num_orig * target_sr / sr)
    orig_times = np.linspace(0, num_orig / sr, num_orig, endpoint=False)
    target_times = np.linspace(0, num_orig / sr, num_target, endpoint=False)
    if len(data.shape) == 1:
        resampled = np.interp(target_times, orig_times, data)
    else:
        channels = [np.interp(target_times, orig_times, data[:, c]) for c in range(data.shape[1])]
        resampled = np.stack(channels, axis=-1)
    return resampled, target_sr

for idx, fname in enumerate(files, 1):
    src_path = os.path.join(BACKUP_DIR, fname)
    dst_path = os.path.join(SOUNDS_DIR, fname)
    
    orig_size = os.path.getsize(src_path)
    total_orig_bytes += orig_size
    
    try:
        raw_data, raw_sr = sf.read(src_path)
        data, sr = resample_if_needed(raw_data, raw_sr, target_sr=44100)
        total_samples = len(data)
        orig_dur = total_samples / sr
        
        if orig_dur > 80.0:
            # File is longer than 80s: extract a rich 75s loop with 3.5s seamless crossfade
            crossfade_samples = int(standard_crossfade_sec * sr)
            target_samples = int(target_duration_sec * sr)
            
            # Skip first 1.5s to avoid any initial click/intro artifact
            start_offset = min(int(1.5 * sr), total_samples // 10)
            needed = target_samples + crossfade_samples
            if start_offset + needed > total_samples:
                start_offset = max(0, total_samples - needed)
            
            segment = data[start_offset:start_offset + needed].copy()
            N = len(segment) - crossfade_samples
            
            t = np.linspace(0, np.pi / 2, crossfade_samples)
            fade_out = np.cos(t)
            fade_in = np.sin(t)
            if len(segment.shape) > 1:
                fade_out = fade_out[:, np.newaxis]
                fade_in = fade_in[:, np.newaxis]
                
            tail = segment[N:N+crossfade_samples]
            head = segment[:crossfade_samples]
            blended_head = tail * fade_out + head * fade_in
            
            output = segment[:N].copy()
            output[:crossfade_samples] = blended_head
        elif orig_dur > 15.0:
            # Medium files (15s to 80s): keep full duration minus loop crossfade
            crossfade_sec = min(2.5, orig_dur * 0.08)
            crossfade_samples = int(crossfade_sec * sr)
            N = total_samples - crossfade_samples
            
            t = np.linspace(0, np.pi / 2, crossfade_samples)
            fade_out = np.cos(t)
            fade_in = np.sin(t)
            if len(data.shape) > 1:
                fade_out = fade_out[:, np.newaxis]
                fade_in = fade_in[:, np.newaxis]
                
            tail = data[N:N+crossfade_samples]
            head = data[:crossfade_samples]
            blended_head = tail * fade_out + head * fade_in
            
            output = data[:N].copy()
            output[:crossfade_samples] = blended_head
        else:
            # Very short loops (<15s) already formatted for seamless looping
            output = data.copy()
        
        # Peak normalization to -1.0 dBFS (0.891) to guarantee zero clipping
        peak = np.max(np.abs(output))
        if peak > 0.001:
            target_peak = 0.891
            if peak > target_peak:
                output = output * (target_peak / peak)
            elif peak < 0.35: # If track was too quiet, gently boost to comfortable listening level
                output = output * (0.65 / peak)

        # Write calibrated MP3 file
        sf.write(dst_path, output, sr, format='MP3')
        new_size = os.path.getsize(dst_path)
        total_new_bytes += new_size
        
        new_dur = len(output) / sr
        seam_diff = float(np.max(np.abs(output[-1] - output[0])))
        
        report.append({
            'name': fname,
            'orig_size': orig_size,
            'new_size': new_size,
            'orig_dur': orig_dur,
            'new_dur': new_dur,
            'sr': sr,
            'peak': float(np.max(np.abs(output))),
            'seam_diff': seam_diff,
            'status': 'OK'
        })
        print(f"[{idx:02d}/45] {fname:<28} {orig_size/(1024*1024):5.2f}MB -> {new_size/(1024*1024):5.2f}MB  ({orig_dur:5.1f}s -> {new_dur:5.1f}s @ {sr}Hz)  peak={np.max(np.abs(output)):.2f}  seam={seam_diff:.4f}")
    except Exception as e:
        report.append({
            'name': fname,
            'orig_size': orig_size,
            'new_size': orig_size,
            'orig_dur': 0,
            'new_dur': 0,
            'sr': 0,
            'peak': 0,
            'seam_diff': 0,
            'status': f'ERR: {e}'
        })
        print(f"[{idx:02d}/45] {fname:<28} ERROR: {e}")

saved_mb = (total_orig_bytes - total_new_bytes) / (1024 * 1024)
print("\n" + "=" * 80)
print(f"CALIBRATION COMPLETE!")
print(f"Original total size: {total_orig_bytes / (1024*1024):.2f} MB")
print(f"New calibrated size: {total_new_bytes / (1024*1024):.2f} MB")
print(f"Total space saved:   {saved_mb:.2f} MB ({(saved_mb / (total_orig_bytes/(1024*1024))) * 100:.1f}% reduction)")
print("=" * 80)
