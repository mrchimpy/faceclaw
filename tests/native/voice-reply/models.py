"""Use the same pinned files the handset downloads. Never package models with the trial APK."""
import hashlib
from pathlib import Path
import re
import subprocess
import sys

config = Path('app/native/asr-model.ts').read_text()
models = re.findall(r'dirName: "([^"]+)",.*?baseUrl:\s*"(https://huggingface.co/[^"]+)",\s*files: \[(.*?)\]', config, re.S)
assert len(models) == 2
for folder, url, entries in models:
    assert '/' not in folder
    files = re.findall(r'name: "([-\w.]+)",\s*sha256: "([0-9a-f]{64})"', entries)
    assert len(files) == 3
    for name, digest in files:
        target = Path(sys.argv[1], 'faceclaw-voice-asr', folder, name)
        target.parent.mkdir(parents=True, exist_ok=True)
        subprocess.run(['curl', '--retry', '3', '-fsSL', '-o', str(target), url + name], check=True)
        assert hashlib.sha256(target.read_bytes()).hexdigest() == digest, name
        print('Verified', name)
