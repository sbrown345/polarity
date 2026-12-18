from pathlib import Path
import json
import random
import subprocess
import sys

import numpy as np
import soundfile as sf
import torch
from chatterbox.tts import ChatterboxTTS

revision = "5bb1f6ee58e50c3b8d408bc82a6d3740c2db6e18"
model = Path("out/chatter")
model.mkdir(parents=True, exist_ok=True)
Path("out/audio").mkdir(exist_ok=True)
for name in ["conds.pt", "tokenizer.json", "ve.safetensors", "t3_cfg.safetensors", "s3gen.safetensors"]:
    path = model / name
    if not path.exists():
        url = f"https://huggingface.co/ResembleAI/chatterbox/resolve/{revision}/{name}"
        if "--takes" in sys.argv:
            raise FileNotFoundError(url)
        temp = path.with_suffix(".tmp")
        subprocess.run(["curl", "-fsSL", "--retry", "3", "-o", temp, url], check=True)
        temp.rename(path)


def variants():
    prompts = {
        "fight": ["Fight!", "Fight."],
        "round_two": ["Round two!"],
        "ko": ["K.O.!", "Kay-oh!"],
        "kaiden_wins": ["Kay-den wins!", "Kaidan wins!", "Cayden wins!"],
        "final_round": ["Final round!"],
    }
    for i in range(12):
        yield (f"fight-{10+i}", prompts["fight"][i%2], [7, 19, 63, 101][i//3],
               [0.6, 0.75, 0.9][i%3], [0.5, 0.3, 0.4][i%3])
    for i in range(9):
        for call, texts in prompts.items():
            yield (f"{call}-{i+1}", texts[(i + i//3) % len(texts)], [23, 51, 83][i//3],
                   [0.6, 0.75, 0.9][i%3], [0.3, 0.4, 0.5][(i+i//3)%3])


tts = ChatterboxTTS.from_local(model, "cpu")
torch.set_num_threads(5)
original = {
    "fight": "FIGHT!", "round_one": "Round ONE!", "round_two": "Round TWO!",
    "final_round": "FINAL ROUND!", "ko": "Kay oh!", "perfect": "PERFECT!",
    "hana_wins": "Hahna WINS!", "kaiden_wins": "Kay-den WINS!",
    "ko2": "KAY-OH!", "ko3": "K.O.!",
}
jobs = [(name, text, 14 if name == "ko" else 37, 0.95, 0.3) for name, text in original.items()]
if "--takes" in sys.argv:
    jobs = list(variants())
    Path("out/audio/jobs.json").write_text(json.dumps(jobs))
for name, text, seed, exaggeration, guidance in jobs:
    path = Path(f"out/audio/chatter-{name}.wav")
    if "--takes" in sys.argv and path.exists():
        continue
    print(name, flush=True)
    random.seed(seed)
    np.random.seed(seed)
    torch.manual_seed(seed)
    wave = tts.generate(text, exaggeration=exaggeration, cfg_weight=guidance, temperature=0.75)
    sf.write(path, wave.squeeze().numpy(), tts.sr)
