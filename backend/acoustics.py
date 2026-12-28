"""On-device acoustic evidence for the practice examiner. Never convert ASR confidence to a band."""
from pathlib import Path
from functools import lru_cache
import re, json, hashlib
import numpy as np
from fastapi import HTTPException

ROOT=Path(__file__).resolve().parent.parent/"private"/"phones"
RATE=16000

@lru_cache(maxsize=1)
def network():
    import cmudict, onnxruntime as ort
    file=ROOT/"model.int8.onnx"
    with file.open("rb") as f:
        if hashlib.file_digest(f,"sha256").hexdigest()!="ca77c146b9cb568ae173d327ef3cf72e7f09a147ab829d572f8eba2ad28b2508":
            raise ValueError("Invalid local speech model")
    cfg=ort.SessionOptions()
    cfg.intra_op_num_threads=3
    vocab=json.loads((ROOT/"vocab.json").read_text())
    family={}
    for token,i in vocab.items():
        if re.fullmatch("[A-Z]+[0-2]?",token):
            family.setdefault(token.rstrip("012"),[]).append(i)
    return ort.InferenceSession(str(file),cfg,providers=["CPUExecutionProvider"]),cmudict.dict(),family

def alignment(scores,ids):
    # Viterbi alignment with blank states. Repeated labels need an intervening blank.
    targets=np.zeros(2*len(ids)+1,dtype=int)
    targets[1::2]=ids
    jump=np.zeros(len(targets),bool)
    jump[3::2]=targets[3::2]!=targets[1:-2:2]
    best=np.full(len(targets),-np.inf)
    best[0]=0
    back=[]
    for frame in scores[:,targets]:
        prev=np.r_[-np.inf,best[:-1]]
        options=np.stack((best,prev,np.where(jump,np.r_[-np.inf,prev[:-1]],-np.inf)))
        back.append(options.argmax(0))
        best=options.max(0)+frame
    state=len(best)-2+int(best[-1]>best[-2])
    if not np.isfinite(best[state]):return []
    frames=[[] for _ in ids]
    for t in reversed(range(len(back))):
        if state%2:frames[state//2].append(t)
        state-=back[t][state]
    return frames

def probe(samples,words):
    net,dictionary,family=network()
    target=[]; anchors=[]
    for w in words:
        term=re.sub("[^a-z']","",w.word.lower())
        variants=dictionary.get(term)
        if not variants:continue
        for phone in variants[0]:
            p=phone.rstrip("012")
            if p in family:
                target.append(p)
                anchors.append((term,round(w.start,2)))
    if not target:return []
    x=(samples-samples.mean())/(samples.std()+1e-7)
    logits=net.run(None,{"audio":x[None].astype("float32")})[0][0]
    labels=["_"]+list(family)
    scores=np.stack([logits[:,[0,4,5,123,124]].max(1)]+[logits[:,v].max(1) for v in family.values()],axis=1)
    ids=[labels.index(t) for t in target]
    frames=alignment(scores,ids)
    out=[]
    for indexes,k,(word,t) in zip(frames,ids,anchors):
        # Difference from best alternative, not a probability or a correctness label.
        means=scores[indexes,1:].mean(0)
        margin=means[k-1]-np.delete(means,k-1).max()
        out.append((float(margin),word,t,labels[k]))
    return out

def pause_windows(words):
    """Keep local playback windows separate from model-facing acoustic data."""
    windows=[]
    for i,(before,after) in enumerate(zip(words,words[1:])):
        if after.start-before.end<1.5:
            continue
        left=words[max(0,i-4):i+1]
        right=words[i+1:i+6]
        windows.append(dict(
            at=round(before.end,2),duration=round(after.start-before.end,2),
            start=max(0,round(max(left[0].start-.15,before.end-3),2)),
            end=round(min(right[-1].end+.15,after.start+3),2),
            before=" ".join(w.word.strip() for w in left),
            after=" ".join(w.word.strip() for w in right)))
    return windows

def select_replay(evidence, mode="worst_two", threshold=-4.0):
    """Select up to three distinct >=4-letter words whose aggregated phoneme margin falls below threshold."""
    groups={}
    for margin,word,t,phone in evidence:
        if len(word)<4 or not np.isfinite(margin):
            continue
        key=(word,t)
        groups.setdefault(key,[]).append((float(margin),phone))
    ranked=[]
    for (word,t),items in groups.items():
        items.sort(key=lambda x:x[0])
        margins=[m for m,_ in items]
        if mode=="min":
            score=margins[0]
        elif mode=="worst_two":
            score=sum(margins[:2])/len(margins[:2])
        elif mode=="mean":
            score=sum(margins)/len(margins)
        else:
            raise ValueError(f"Unknown replay mode: {mode}")
        ranked.append((score,t,word,items[0][1]))
    ranked.sort(key=lambda x:(x[0],x[1]))
    chosen={}
    for score,t,word,phone in ranked:
        if score>=threshold or len(chosen)>=3:
            break
        if word not in chosen:
            chosen[word]=dict(word=word,at=t,phone=phone)
    return list(chosen.values())

def analyse(path,whisper):
    from faster_whisper.audio import decode_audio
    import parselmouth
    try:
        if path.stat().st_size>32_000_000:raise ValueError()
        y=decode_audio(str(path),sampling_rate=RATE)
    except Exception:
        raise HTTPException(422,"Could not read recording. Upload a valid audio file.")
    if not RATE*4<=len(y)<=RATE*420 or np.std(y)<.0003:
        raise HTTPException(422,"Record 4 seconds to 7 minutes of audible English per part.")
    segments,_=whisper().transcribe(y,language="en",word_timestamps=True,beam_size=2,vad_filter=True,condition_on_previous_text=False)
    words=[w for seg in segments for w in seg.words if w.end>w.start and w.word.strip()]
    if len(words)<5:raise HTTPException(422,"Too little clear speech. Check your microphone and try again.")
    duration=max(.1,words[-1].end-words[0].start)
    windows=pause_windows(words)
    pitch=parselmouth.Sound(y,sampling_frequency=RATE).to_pitch(time_step=.02,pitch_floor=70,pitch_ceiling=450).selected_array["frequency"]
    voiced=pitch[pitch>0]
    spread=round(float(12*np.log2(np.percentile(voiced,90)/np.percentile(voiced,10))),1) if len(voiced)>30 else None
    samples=[]
    # Sample up to four distinct windows spread over the recording.
    at=0
    while at<len(words):
        start=max(0,words[at].start-.1)
        end=at+1
        while end<len(words) and words[end].end-start<9:end+=1
        samples.append((start,words[at:end]))
        at=end
    evidence=[]
    for i in np.linspace(0,len(samples)-1,min(4,len(samples)),dtype=int):
        start,span=samples[i]
        evidence.extend(probe(y[int(start*RATE):int((span[-1].end+.1)*RATE)],span))
    if len(evidence)<12 or spread is None:raise HTTPException(422,"Insufficient acoustic evidence. Record a longer, clearer sample.")
    pause_ratio=round(sum(w["duration"] for w in windows)/duration,3)
    return dict(transcript="".join(w.word for w in words).strip(),words=len(words),seconds=round(duration,1),
        wpm=round(60*len(words)/duration),pauses=[round(w["at"],1) for w in windows[:18]],
        pause_count=len(windows),pause_ratio=pause_ratio,pause_windows=windows,pitch_span=spread,
        phones_sampled=len(evidence),ambiguous_phones=sum(m<-1.5 for m,*_ in evidence),
        replay=select_replay(evidence)),y

