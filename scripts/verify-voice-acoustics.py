import sys, os, wave, struct

def analyze_file(filepath):
    try:
        with open(filepath, 'rb') as f:
            header = f.read(12)
            if header[:4] != b'RIFF' or header[8:12] != b'WAVE':
                return None, "Not a RIFF WAVE container"
            
        with wave.open(filepath, 'rb') as w:
            sr = w.getframerate()
            n = w.getnframes()
            data = w.readframes(n)
            samples = struct.unpack(f'<{n}h', data)
            
        frame_len = int(sr * 0.04)
        step = int(sr * 0.01)
        pitches = []
        
        for i in range(0, len(samples) - frame_len, step):
            seg = samples[i:i+frame_len]
            energy = sum(s*s for s in seg) / frame_len
            if energy < 1e6:
                continue
            min_lag = int(sr / 450)
            max_lag = int(sr / 70)
            best_c, best_l = -1, min_lag
            for l in range(min_lag, min(max_lag, len(seg)//2)):
                c = sum(seg[j] * seg[j+l] for j in range(len(seg)-l))
                if c > best_c:
                    best_c = c
                    best_l = l
            if best_l:
                pitches.append(sr / best_l)
                
        avg_pitch = sum(pitches) / len(pitches) if pitches else 0
        duration = len(samples) / sr
        return {
            'sr': sr,
            'duration': round(duration, 3),
            'avg_f0': round(avg_pitch, 1),
            'min_f0': round(min(pitches), 1) if pitches else 0,
            'max_f0': round(max(pitches), 1) if pitches else 0,
        }, None
    except Exception as e:
        return None, str(e)

if __name__ == '__main__':
    persona = sys.argv[1] if len(sys.argv) > 1 else 'amy'
    dir_path = os.path.join('public', 'assets', 'audio', 'aac', persona)
    if not os.path.exists(dir_path):
        print(f"Directory {dir_path} does not exist")
        sys.exit(1)
        
    files = sorted([f for f in os.listdir(dir_path) if f.endswith('.mp3')])
    print(f"=== Acoustic Verification for {persona.upper()} ({len(files)} files) ===")
    
    total_pitch = 0
    valid_count = 0
    samples_to_show = ['hello.mp3', 'want.mp3', 'happy.mp3', 'help.mp3', 'eat.mp3', 'water.mp3', 'more.mp3', 'stop.mp3']
    
    for f in files:
        fp = os.path.join(dir_path, f)
        res, err = analyze_file(fp)
        if res and res['avg_f0'] > 0:
            total_pitch += res['avg_f0']
            valid_count += 1
            if f in samples_to_show:
                print(f"  {f:<16}: F0={res['avg_f0']:>5.1f} Hz (range {res['min_f0']}-{res['max_f0']} Hz), dur={res['duration']}s")
        elif err:
            print(f"  {f:<16}: ERROR {err}")
            
    if valid_count > 0:
        overall_avg = round(total_pitch / valid_count, 1)
        print(f"\nOverall Average Pitch across {valid_count} files: {overall_avg} Hz")
        if overall_avg >= 180:
            classification = "FEMALE / HIGH REGISTER (Amy)"
        elif overall_avg >= 125:
            classification = "YOUTH BOY / MID REGISTER (Danny / Bryce)"
        else:
            classification = "DEEP MALE BARITONE (Ryan)"
        print(f"Acoustic Classification: {classification}")
    else:
        print("No valid audio files found to analyze.")
