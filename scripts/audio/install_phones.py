"""Reproduce the exact, verified local pronunciation model on another computer."""
import hashlib,subprocess
from pathlib import Path
rev="1fbf522b4a99cb5798c8a3f86a4d7707cd1ee1c2"
root=Path(__file__).resolve().parents[2]/"private"/"phones"
files={
 "model.int8.onnx":"ca77c146b9cb568ae173d327ef3cf72e7f09a147ab829d572f8eba2ad28b2508",
 "vocab.json":"f5481b0a50d50e024233be364e5518270ccc5447dea9e0fd01525f0478cab458",
 "model_config.json":"d7a7e662b14e96d26802e4153eaa0e900b5bfe2f6c7aa18abc1952bddb9bd3f8",
 "LICENSE":"cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30",
 "NOTICE":"571b1274605a081b37843bfe08a4455ce03b23d647df28b34da1117ed837593e",
 # The optional upstream README is omitted. Its digest differs from the published manifest.
}
def valid(p,digest):
    if not p.exists():return False
    with p.open("rb") as f:return hashlib.file_digest(f,"sha256").hexdigest()==digest
if __name__=="__main__":
    root.mkdir(exist_ok=True,parents=True)
    for name,digest in files.items():
        dest=root/name
        if valid(dest,digest):continue
        tmp=root/(name+".download")
        subprocess.run(["curl.exe","-fsSL","--retry","2","-o",str(tmp),f"https://huggingface.co/vksbhandary/pronunciation-en/resolve/{rev}/{name}"],check=True)
        if not valid(tmp,digest):raise ValueError(f"Checksum mismatch: {name}")
        tmp.replace(dest)
    print("Local phone model verified.")

