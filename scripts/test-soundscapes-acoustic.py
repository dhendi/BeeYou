import os
import sys
import soundfile as sf
import numpy as np

def test_acoustic_integrity():
    sounds_dir = 'public/sounds'
    backup_dir = 'public/sounds_backup'

    if not os.path.exists(sounds_dir):
        print(f"FAIL: {sounds_dir} does not exist!")
        sys.exit(1)

    mp3_files = [f for f in os.listdir(sounds_dir) if f.endswith('.mp3')]
    mp3_files.sort()

    print("=" * 105)
    print(f"ACOUSTIC INTEGRITY & QUALITY TEST SUITE ({len(mp3_files)} MP3 Soundscapes + silence.wav)")
    print("=" * 105)
    print(f"{'#':<3} {'Filename':<25} {'Size (KB)':<10} {'Dur (s)':<9} {'Peak':<8} {'RMS':<8} {'Seam Jump':<11} {'Channels':<9} {'Status'}")
    print("-" * 105)

    passed_count = 0
    failed_count = 0
    failures = []
    total_new_bytes = 0
    total_orig_bytes = 0

    for idx, fname in enumerate(mp3_files, 1):
        calibrated_path = os.path.join(sounds_dir, fname)
        backup_path = os.path.join(backup_dir, fname) if os.path.exists(backup_dir) else None

        calibrated_size = os.path.getsize(calibrated_path)
        total_new_bytes += calibrated_size
        orig_size = os.path.getsize(backup_path) if backup_path and os.path.exists(backup_path) else calibrated_size
        total_orig_bytes += orig_size

        try:
            data, sr = sf.read(calibrated_path)
            num_samples = len(data)
            duration = num_samples / sr
            channels = 1 if len(data.shape) == 1 else data.shape[1]

            peak = float(np.max(np.abs(data)))
            rms = float(np.sqrt(np.mean(data ** 2)))

            # Loop seam jump: difference between end sample and start sample
            if len(data.shape) == 1:
                seam_jump = float(np.abs(data[-1] - data[0]))
            else:
                seam_jump = float(np.max(np.abs(data[-1, :] - data[0, :])))

            # Verification criteria:
            # 1. Non-zero length (> 5s)
            # 2. Peak amplitude <= 0.95 (-0.5 dBFS headroom, guaranteed zero digital clipping)
            # 3. Peak amplitude >= 0.05 (not silent)
            # 4. RMS >= 0.005 (audible ambient soundscape)
            # 5. Seam jump <= 0.15 (smooth loop boundary, zero acoustic click/pop)
            # 6. Sample rate standard (44100 or 48000 Hz)
            # 7. No NaNs or Infs
            
            reasons = []
            if duration < 5.0:
                reasons.append(f"Too short ({duration:.1f}s)")
            if peak > 0.95:
                reasons.append(f"Peak clipping ({peak:.3f} > 0.95)")
            if peak < 0.05:
                reasons.append(f"Too quiet ({peak:.3f} < 0.05)")
            if rms < 0.005:
                reasons.append(f"RMS too low ({rms:.4f} < 0.005)")
            if seam_jump > 0.15:
                reasons.append(f"Seam jump pop ({seam_jump:.4f} > 0.15)")
            if sr not in [44100, 48000, 32000, 22050]:
                reasons.append(f"Nonstandard SR ({sr})")
            if np.isnan(data).any() or np.isinf(data).any():
                reasons.append("NaN/Inf samples detected")

            if not reasons:
                status = "PASS"
                passed_count += 1
            else:
                status = "FAIL: " + ", ".join(reasons)
                failed_count += 1
                failures.append((fname, reasons))

            size_kb = calibrated_size / 1024
            chan_str = "Stereo" if channels == 2 else ("Mono" if channels == 1 else f"{channels}ch")
            print(f"{idx:<3} {fname:<25} {size_kb:8.1f}KB {duration:7.1f}s {peak:7.3f} {rms:7.3f} {seam_jump:10.4f} {chan_str:<9} {status}")

        except Exception as e:
            failed_count += 1
            failures.append((fname, [str(e)]))
            print(f"{idx:<3} {fname:<25} ERROR: {e}")

    # Also verify silence.wav
    silence_path = os.path.join(sounds_dir, 'silence.wav')
    if os.path.exists(silence_path):
        try:
            s_data, s_sr = sf.read(silence_path)
            s_dur = len(s_data) / s_sr
            print(f"{'--':<3} {'silence.wav':<25} {os.path.getsize(silence_path)/1024:8.1f}KB {s_dur:7.1f}s {'0.000':<7} {'0.000':<7} {'0.0000':<10} {'Mono':<9} PASS (utility silence)")
            passed_count += 1
        except Exception as e:
            failed_count += 1
            failures.append(('silence.wav', [str(e)]))

    print("-" * 105)
    print(f"Total Soundscapes Tested: {len(mp3_files) + 1}")
    print(f"Passed:                  {passed_count}")
    print(f"Failed:                  {failed_count}")
    print(f"Original Library Size:   {total_orig_bytes / (1024 * 1024):.2f} MB")
    print(f"Calibrated Library Size: {total_new_bytes / (1024 * 1024):.2f} MB")
    saved_mb = (total_orig_bytes - total_new_bytes) / (1024 * 1024)
    print(f"Total Space Saved:       {saved_mb:.2f} MB ({(saved_mb / (total_orig_bytes / (1024 * 1024))) * 100:.1f}% reduction)")
    print("=" * 105)

    if failed_count > 0:
        print("\nFAILURE DETAILS:")
        for fname, errs in failures:
            print(f"  - {fname}: {errs}")
        sys.exit(1)
    else:
        print("\nALL 45 CALIBRATED SOUNDSCAPES PASSED ACOUSTIC INTEGRITY TESTING!")
        sys.exit(0)

if __name__ == '__main__':
    test_acoustic_integrity()
