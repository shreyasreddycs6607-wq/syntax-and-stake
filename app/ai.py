"""Local rule-based "AI": classification + embeddings. No API key needed.
ponytail: keyword rules and hashed bag-of-words vectors; swap the two functions for an LLM/embedding
API (e.g. Gemini) when real accuracy matters, keeping the same return shapes."""
import math
import re
import zlib

WORDS = {
    "pothole": "pothole", "potholes": "pothole", "road": "pothole", "roads": "pothole", "crater": "pothole",
    "streetlight": "streetlight", "streetlights": "streetlight", "lamp": "streetlight", "light": "streetlight",
    "lights": "streetlight", "dark": "streetlight",
    "garbage": "garbage", "trash": "garbage", "bin": "garbage", "bins": "garbage", "waste": "garbage",
    "litter": "garbage", "overflowing": "garbage",
    "drain": "drainage", "drains": "drainage", "drainage": "drainage", "sewage": "drainage",
    "sewer": "drainage", "flood": "drainage", "flooded": "drainage", "flooding": "drainage",
    "water": "water_supply", "pipe": "water_supply", "pipeline": "water_supply", "leak": "water_supply",
    "leaking": "water_supply", "tap": "water_supply",
}
HIGH = {"urgent", "danger", "dangerous", "accident", "emergency", "flood", "flooding", "sparking", "injury",
        "injured", "collapse", "exposed", "live"}
LOW = {"small", "minor", "slight", "tiny"}
STOP = {"a", "an", "the", "on", "at", "near", "in", "is", "are", "of", "and", "to", "for", "with", "by", "it",
        "this", "that", "there", "has", "have", "been", "very", "big", "huge", "large"}
LOCATION = re.compile(r"\b(?:near|at|on|in|around)\s+([A-Z][\w'-]*(?:\s+[A-Z][\w'-]*){0,4})")


def tokens(text: str):
    return re.findall(r"[a-z]+", (text or "").lower())


def classify(text: str) -> dict:
    toks = tokens(text)
    hits = [WORDS[t] for t in toks if t in WORDS]
    typ = max(set(hits), key=hits.count) if hits else "other"
    s = set(toks)
    severity = "high" if s & HIGH else "low" if s & LOW else "medium"
    m = LOCATION.search(text or "")
    return {
        "type": typ, "severity": severity,
        "confidence": 0.85 if hits else 0.4,  # no keyword match -> officer should review
        "location_text": m.group(1) if m else None,
        "summary": text.strip()[:140],
    }


def embed(text: str):
    """768-dim L2-normalised hashed bag-of-words; similar wording -> similar vectors. None if no words."""
    vec = [0.0] * 768
    for t in tokens(text):
        if t not in STOP:
            vec[zlib.crc32(t.encode()) % 768] += 1.0
    norm = math.sqrt(sum(x * x for x in vec))
    return [x / norm for x in vec] if norm else None


def cosine_distance(a, b) -> float:
    return 1.0 - sum(x * y for x, y in zip(a, b))  # both unit length
