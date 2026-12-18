import numpy as np
import parselmouth as pm

# Approximate transitions into /oʊ/ and /d/ from the dry takes' F2 and energy traces.
boundaries_ms = {"original": (160, 160), "joe": (130, 150), "ryan": (210, 210), "chatter": (400, 200)}

for voice, ends in boundaries_ms.items():
    for call, end in zip(["ko", "kaiden_wins"], ends):
        sound = pm.Sound(f"out/audio/{voice}-{call}-dry.wav")
        samples = sound.values[0]
        window = round(sound.sampling_frequency * 0.005)
        frames = samples[:len(samples) // window * window].reshape(-1, window)
        active = np.flatnonzero(np.mean(frames ** 2, axis=1) > 1e-4)
        gap = (np.diff(active).max() - 1) * 5
        burg = sound.to_formant_burg(maximum_formant=5000)
        times = range(end // 2 - 15, end // 2 + 16, 5)
        f1, f2 = [round(np.median([burg.get_value_at_time(i, t / 1000) for t in times])) for i in [1, 2]]
        print(f"{voice} {call}: {end} ms, F1 {f1} Hz, F2 {f2} Hz, longest internal silence {gap} ms")
        if call == "ko" and gap > 40:
            raise ValueError(f"{voice} K.O. has a {gap} ms break")
