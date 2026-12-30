import math, random, wave, struct
from array import array

SR = 44100
DUR = 90.0
N = int(SR * DUR)
random.seed(7)

L = array('f', [0.0]) * N
R = array('f', [0.0]) * N

def add(t, buf, gain=1.0, pan=0.0):
    i0 = int(t * SR)
    gl = gain * (0.5 - pan * 0.35)
    gr = gain * (0.5 + pan * 0.35)
    for k, v in enumerate(buf):
        i = i0 + k
        if 0 <= i < N:
            L[i] += v * gl
            R[i] += v * gr

def osc(freq, dur, amp=1.0, kind='sin'):
    n = int(dur * SR)
    out = array('f', [0.0]) * n
    ph = 0.0
    inc = 2 * math.pi * freq / SR
    for i in range(n):
        if kind == 'sin':
            s = math.sin(ph)
        elif kind == 'tri':
            s = (2 / math.pi) * math.asin(math.sin(ph))
        else:
            s = 1.0 if math.sin(ph) > 0 else -1.0
        out[i] = s * amp
        ph += inc
    return out

def env_buf(buf, attack=0.01, decay=1.0, curve=3.0):
    n = len(buf)
    a = max(1, int(attack * SR))
    d = max(1, int(decay * SR))
    for i in range(n):
        if i < a:
            e = i / a
        else:
            e = math.exp(-curve * (i - a) / d)
        buf[i] *= e
    return buf

def noise_burst(dur, hp=0.0, lp=1.0, amp=1.0):
    n = int(dur * SR)
    out = array('f', [0.0]) * n
    y = 0.0
    px = 0.0
    for i in range(n):
        x = random.uniform(-1, 1)
        y += lp * (x - y)
        h = y - px
        px = y
        out[i] = (h if hp > 0 else y) * amp
    return out

def glide(f0, f1, dur, amp=1.0, kind='sin'):
    n = int(dur * SR)
    out = array('f', [0.0]) * n
    ph = 0.0
    for i in range(n):
        f = f0 * (f1 / f0) ** (i / n)
        ph += 2 * math.pi * f / SR
        s = math.sin(ph) if kind == 'sin' else (2 / math.pi) * math.asin(math.sin(ph))
        out[i] = s * amp
    return out

def gurgle(dur, base=300, amp=1.0):
    n = int(dur * SR)
    out = array('f', [0.0]) * n
    ph = 0.0
    for i in range(n):
        f = base * (1 + 0.5 * math.sin(2 * math.pi * 5.3 * i / SR)) * (1 + 0.2 * math.sin(2 * math.pi * 11.7 * i / SR))
        ph += 2 * math.pi * f / SR
        out[i] = math.sin(ph) * amp * (0.5 + 0.5 * math.sin(2 * math.pi * 3.1 * i / SR))
    return out

# ---------- harmonic drone bed ----------
# root sequence: temple A, forge F, coin G, theatre A, museum C, final A
roots = [(0, 55.0), (13.8, 55.0), (16, 43.65), (37.8, 49.0), (45.8, 55.0), (58, 43.65), (64.9, 65.41), (82, 55.0)]
for j, (t0, f0) in enumerate(roots):
    t1 = roots[j + 1][0] if j + 1 < len(roots) else DUR
    seg = t1 - t0
    for mult, amp in ((1, 0.05), (2, 0.022), (3, 0.01), (4.02, 0.006)):
        b = osc(f0 * mult, seg + 2.0, amp)
        # slow swell
        n = len(b)
        for i in range(n):
            tt = i / SR
            b[i] *= 0.55 + 0.45 * math.sin(2 * math.pi * (0.055 + 0.01 * mult) * tt + j)
        env_buf(b, 1.8, seg + 0.1, 1.4)
        add(t0, b, 1.0)
# high airy fifth layer over museum/title
for t0, f in ((64.9, 98.0), (82, 110.0), (86, 82.4)):
    b = osc(f, 8.0, 0.006)
    n = len(b)
    for i in range(n):
        b[i] *= 0.5 + 0.5 * math.sin(2 * math.pi * 0.11 * i / SR)
    env_buf(b, 2.0, 7.5, 1.2)
    add(t0, b)

# ---------- continuous ambience ----------
# wind bed, stronger in early aerial + late museum
wind = noise_burst(DUR, lp=0.02, amp=1.0)
for i in range(N):
    t = i / SR
    e = 0.012
    if 4.0 < t < 12.5: e = 0.05
    if 31.5 < t < 35.5: e = 0.03
    if 66 < t < 90: e = 0.018
    lfo = 0.6 + 0.4 * math.sin(2 * math.pi * 0.07 * t + 1.3)
    wind[i] *= e * lfo
add(0, wind, 1.0, -0.2)

# low fire roar bed with crackle
fire = noise_burst(DUR, lp=0.14, amp=1.0)
crack = array('f', [0.0]) * N
t = 0.0
while t < DUR:
    dens = 0.0
    if t < 32: dens = 0.9
    if 16 < t < 28: dens = 1.0
    if 54 < t < 57: dens = 0.7
    if 58 < t < 65: dens = 1.0
    if 71 < t < 73: dens = 0.6
    if 80 < t < 82.5: dens = 0.5
    if random.random() < dens:
        i0 = int(t * SR)
        ln = int(random.uniform(0.004, 0.035) * SR)
        a = random.uniform(0.15, 0.9)
        for k in range(ln):
            if i0 + k < N:
                crack[i0 + k] += random.uniform(-1, 1) * a * math.exp(-k / (ln * 0.25))
        t += random.uniform(0.025, 0.16)
    else:
        t += random.uniform(0.08, 0.3)
for i in range(N):
    t = i / SR
    e = 0.0
    if t < 32: e = 0.028
    if 16 < t < 28: e = 0.045
    if 54 < t < 57: e = 0.03
    if 58 < t < 65: e = 0.04
    if 71 < t < 73: e = 0.022
    if 80 < t < 82.5: e = 0.02
    fire[i] *= e
    crack[i] *= 0.5
add(0, fire, 1.0, 0.25)
add(0, crack, 1.0, -0.15)

# room tone
room = noise_burst(DUR, lp=0.35, amp=1.0)
for i in range(N):
    room[i] *= 0.0045
add(0, room)

# ---------- one-shot cues ----------
def cue(t, buf, g, pan=0.0):
    add(t, buf, g, pan)

def spark():
    b = noise_burst(0.18, hp=1, lp=1.0, amp=1.0)
    env_buf(b, 0.001, 0.16, 5.0)
    return b

def metal(f, dur=0.25, amp=1.0):
    b = osc(f, dur, amp)
    b2 = osc(f * 1.48, dur, amp * 0.4)
    env_buf(b, 0.001, dur * 0.9, 6.0); env_buf(b2, 0.001, dur * 0.6, 8.0)
    return [b[i] + b2[i] for i in range(len(b))]

def boom(dur=1.6):
    b = glide(72, 38, dur, 0.9)
    n = noise_burst(dur, lp=0.06, amp=0.6)
    env_buf(b, 0.01, dur * 0.9, 2.2); env_buf(n, 0.02, dur * 0.8, 2.5)
    return [b[i] + n[i] for i in range(len(b))]

def whoosh(dur=1.4, up=True):
    b = noise_burst(dur, lp=0.18, amp=1.0)
    n = len(b)
    for i in range(n):
        x = i / n
        e = (x if up else 1 - x) ** 2
        b[i] *= e
    return b

def rustle(dur=0.5):
    b = noise_burst(dur, hp=1, lp=0.6, amp=1.0)
    env_buf(b, 0.01, dur * 0.9, 3.0)
    return b

def groan(f0=90, f1=55, dur=1.0):
    b = glide(f0, f1, dur, 0.8, 'tri')
    n = noise_burst(dur, lp=0.1, amp=0.25)
    env_buf(b, 0.05, dur * 0.9, 1.4); env_buf(n, 0.05, dur * 0.8, 1.8)
    return [b[i] + n[i] for i in range(len(b))]

def hiss(dur=1.3):
    b = noise_burst(dur, hp=1, lp=0.9, amp=0.7)
    env_buf(b, 0.02, dur * 0.5, 2.0)
    return b

def thunder(dur=2.0):
    b = noise_burst(dur, lp=0.03, amp=1.0)
    n = len(b)
    for i in range(n):
        x = i / n
        b[i] *= (1 - x) * (0.6 + 0.4 * math.sin(2 * math.pi * 3.1 * x))
    return b

def chord(t, dur=4.2, f=82.4):
    for m, a in ((1, 0.5), (1.25, 0.3), (1.5, 0.28), (2, 0.16)):
        b = osc(f * m, dur, a)
        env_buf(b, 1.2, dur * 0.85, 1.1)
        cue(t, b, 0.22)

cue(0.0, spark(), 0.5, -0.4)
cue(0.2, spark(), 0.4, 0.3)
cue(0.9, whoosh(1.2, False), 0.5)
cue(1.5, groan(70, 40, 1.6), 0.55)
cue(1.55, noise_burst(0.5, hp=1, lp=0.4, amp=0.5), 0.12)
cue(3.0, whoosh(1.4), 0.45)
cue(6.2, metal(2400, 0.2), 0.10, 0.2)
cue(8.0, rustle(0.5), 0.25)
cue(13.8, rustle(0.35), 0.2, 0.2)
cue(16.0, boom(1.8), 0.55)
cue(19.4, whoosh(0.9), 0.3)
cue(20.9, whoosh(1.0), 0.35)
cue(22.6, noise_burst(3.0, hp=1, lp=0.7, amp=0.6), 0.16, 0.2)
cue(24.1, gurgle(1.6, 340), 0.12, -0.2)
cue(25.7, metal(1800, 0.12), 0.08)
cue(27.3, groan(110, 62, 1.4), 0.4)
cue(28.9, whoosh(1.2, False), 0.3)
cue(30.4, groan(70, 42, 1.5), 0.45)
cue(32.0, whoosh(1.6, False), 0.3)
cue(34.0, rustle(0.4), 0.22)
cue(35.8, metal(3000, 0.18), 0.12, 0.3)
cue(37.8, metal(2200, 0.1), 0.06)
cue(41.4, metal(3100, 0.35, 0.7), 0.22, -0.2)
cue(41.5, metal(2600, 0.45, 0.5), 0.14, 0.1)
cue(42.8, metal(1200, 0.16, 0.4), 0.10)
cue(44.3, gurgle(1.5, 520), 0.10, 0.2)
cue(44.3, noise_burst(1.5, hp=1, lp=0.7, amp=0.5), 0.12)
cue(45.8, groan(120, 70, 0.9), 0.25)
cue(47.6, hiss(0.9), 0.12)
cue(47.6, metal(1500, 0.2), 0.06)
cue(50.8, thunder(2.2), 0.55)
cue(52.4, whoosh(1.6, False), 0.25)
cue(54.2, hiss(1.8), 0.22, 0.3)
cue(56.0, metal(2600, 0.2), 0.10)
cue(58.0, boom(1.9), 0.45)
cue(59.8, whoosh(1.0), 0.3)
cue(61.5, groan(100, 58, 1.2), 0.35)
cue(63.2, whoosh(1.5), 0.32)
cue(64.9, noise_burst(3.2, lp=0.25, amp=0.4), 0.05)
cue(68.3, whoosh(1.5, False), 0.28)
cue(70.1, metal(1700, 0.14), 0.07)
cue(71.8, metal(2500, 0.12), 0.05)
cue(75.0, metal(3400, 0.4, 0.5), 0.12, 0.2)
cue(80.0, whoosh(1.8, False), 0.25)
chord(82.0, 4.6, 82.4)
chord(86.0, 4.0, 55.0)

# gentle master fade
for i in range(N):
    t = i / SR
    g = 1.0
    if t < 1.2: g = t / 1.2
    if t > 88.2: g = max(0.0, (90 - t) / 1.8)
    L[i] *= g
    R[i] *= g

# normalize
peak = max(max(abs(x) for x in L), max(abs(x) for x in R)) or 1.0
g = 0.72 / peak
for i in range(N):
    L[i] *= g
    R[i] *= g

with wave.open('out/audio/film-raw.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    frames = bytearray()
    for i in range(N):
        frames += struct.pack('<hh', int(max(-1, min(1, L[i])) * 32767), int(max(-1, min(1, R[i])) * 32767))
    w.writeframes(bytes(frames))
print('wrote out/audio/film-raw.wav')
