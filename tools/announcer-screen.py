from pathlib import Path
import json

import numpy as np
import parselmouth as pm
import soundfile as sf

work = Path("out/audio")
minimum = dict(fight=300, round_one=500, round_two=500, final_round=600,
               ko=350, perfect=350, hana_wins=650, kaiden_wins=650)
retained = {"round_one": "Round ONE!", "perfect": "PERFECT!", "hana_wins": "Hahna WINS!",
            "ko3": "K.O.!", "final_round": "FINAL ROUND!"}


def vowel(samples, rate):
    sound = pm.Sound(samples, sampling_frequency=rate)
    burg = sound.to_formant_burg(maximum_formant=5000)
    power = np.mean(samples[:rate//2].reshape(100, -1)**2, axis=1)
    smooth = np.convolve(power, np.ones(5)/5, "same")
    peak = np.argmax(smooth[:40])
    end = next((i for i in range(max(25, peak+4), 80)
                if smooth[i] < smooth[peak]*0.12), 40)
    mid = end * 2.5
    values = [burg.get_value_at_time(2, (mid+t)/1000) for t in range(-15, 16, 5)]
    return round(np.nanmedian(values)) if np.isfinite(values).any() else 0


def screen(name, text, seed, exaggeration, cfg):
    call = "ko" if name == "ko3" else name.split("-")[0]
    x, rate = sf.read(work / f"chatter-{name}.wav")
    w = rate//200
    x = x[:rate*5//2]

    def active():
        frames = x[:len(x)//w*w].reshape(-1, w)
        return np.flatnonzero(np.mean(frames**2, axis=1) > 1e-4)

    a = active()
    if len(a) < 2:
        return dict(name=name, call=call, reject="silent")
    if name in retained:
        i = np.argmax(np.diff(a))
        left, right = (a[i]+1)*w, a[i+1]*w
        if right-left >= 12*w:
            keep = 0 if name == "ko3" else 5*w
            fade = np.linspace(0, 1, w)
            left += keep
            right -= keep
            x = np.r_[x[:left-w], x[left-w:left]*(1-fade)+x[right:right+w]*fade, x[right+w:]]
            a = active()
    gap = int(np.diff(a).max()-1)*5
    speech = x[a[0]*w:(a[-1]+1)*w]
    ms = round(len(speech)*1000/rate)
    tail = speech[-8*w:]
    db = round(10*np.log10(np.mean(tail**2)+1e-12), 1)
    spectrum = abs(np.fft.rfft(tail))**2
    treble = np.fft.rfftfreq(len(tail), 1/rate) >= 2500
    high = round(10*np.log10(spectrum[treble].sum()/spectrum.sum()+1e-12), 1)
    f2 = vowel(speech, rate) if call == "kaiden_wins" and ms >= minimum[call] else None
    reject = None
    if ms < minimum[call]:
        reject = "short"
    elif gap > 60:
        reject = "gap"
    elif call in ("fight", "perfect", "final_round") and db < -36:
        reject = "weak ending"
    elif call == "fight" and high < -15:
        reject = "no treble burst"
    elif f2 == 0:
        reject = "no formant"
    if not reject:
        sf.write(work / f"screen-{name}.wav", x[max(0,a[0]-3)*w:(a[-1]+4)*w], rate)
    return dict(name=name, call=call, text=text, seed=seed, exaggeration=exaggeration,
                cfg=cfg, ms=ms, gap=gap, tail=db, high=high, f2=f2, reject=reject)


def rank(row):
    return (row["name"] not in retained, abs((row["f2"] or 2100)-2100),
            abs(row["exaggeration"]-0.75), row["gap"], abs(row["ms"]-minimum[row["call"]]*1.5))


jobs = json.loads((work / "jobs.json").read_text())
jobs += [(name, text, 37, 0.95, 0.3) for name, text in retained.items()]
rows = [screen(*job) for job in jobs]
(work / "screen.json").write_text(json.dumps(rows, indent=2))
choices = {}
for call in minimum:
    passed = [r for r in rows if r["call"] == call and not r["reject"]]
    choices[call] = sorted(passed, key=rank)[:4]
    print(call, len(passed), [r["name"] for r in choices[call]])
    if len(passed) < (1 if call in ("round_one", "perfect", "hana_wins") else 3):
        raise ValueError(f"Render more takes for {call}")
(work / "takes.json").write_text(json.dumps(choices, indent=2))
