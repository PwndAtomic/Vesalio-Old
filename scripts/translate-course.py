# Puts Dutch text under every English part of the course (public/data-course/en.json) in public/data-course/nl.json.
# The Dutch overlay that people wrote by hand (titles, the first blocks and their reading sections) is NEVER overwritten: only what is missing is filled in.
# Machine translation runs on the runner itself with the open model Helsinki-NLP/opus-mt-en-nl (no service, no key, nothing is sent anywhere).
# What is translated: summary, region, objectives, the title, text, cue and clinical note of every step, the prompt, recall prompt, explanation, answer and options of every question,
# and for the blocks the title, summary, systems and reading sections. Source titles stay as they are (names of books and sites).
# A typed answer is stored as "Dutch / English" so that either spelling is accepted by the check in the app.
# Every lab that gets machine text is marked translated: true (so the English notice goes away) and machine: true, and its summary ends with a short remark that the text is machine translated and not yet reviewed.
import json
import os
import pathlib
import re
import sys
import time

import torch
from transformers import MarianMTModel, MarianTokenizer

EN = pathlib.Path('public/data-course/en.json')
NL = pathlib.Path('public/data-course/nl.json')
MODEL = 'Helsinki-NLP/opus-mt-en-nl'
REMARK = ' (Automatisch vertaald, nog niet nagekeken.)'

en = json.loads(EN.read_text(encoding='utf-8'))
nl = json.loads(NL.read_text(encoding='utf-8')) if NL.exists() else {}
nl.setdefault('blocks', {})
nl.setdefault('labs', {})

# a sentence ends at . ! ? followed by a capital, but not after a short abbreviation such as "m." or "n."
SPLIT = re.compile(r'(?<=[A-Za-z0-9\)\]\u201d"]{3}[.!?])\s+(?=[A-Z\u201c"(\[])')


def sents(text):
    return [p for p in SPLIT.split(str(text).strip()) if p]


def norm(s):
    return re.sub(r'[^a-z0-9]+', ' ', str(s).lower()).strip()


needed = {}


def need(text):
    if isinstance(text, str) and text.strip():
        for s in sents(text):
            needed.setdefault(s, None)


def empty(v):
    return v is None or v == '' or v == [] or v == {}


# ---------------------------------------------------------------- pass 1: collect every sentence that is missing in Dutch
def lab_fields(lab, dst):
    for key in ('summary', 'region'):
        if lab.get(key) and empty(dst.get(key)):
            need(lab[key])
    objs = lab.get('objectives') or []
    if objs and (empty(dst.get('objectives')) or len(dst['objectives']) != len(objs)):
        for o in objs:
            need(o)
    dsteps = dst.get('steps') or []
    for i, st in enumerate(lab.get('steps') or []):
        d = dsteps[i] if i < len(dsteps) and isinstance(dsteps[i], dict) else {}
        for key in ('title', 'text', 'cue', 'clinical'):
            if st.get(key) and empty(d.get(key)):
                need(st[key])
    dq = dst.get('questions') or []
    for i, q in enumerate(lab.get('questions') or []):
        d = dq[i] if i < len(dq) and isinstance(dq[i], dict) else {}
        for key in ('prompt', 'recallPrompt', 'explanation', 'answer'):
            if q.get(key) and empty(d.get(key)):
                need(q[key])
        opts = q.get('options') or []
        if opts and (empty(d.get('options')) or len(d['options']) != len(opts)):
            for o in opts:
                need(o)


for lab in en.get('labs', []):
    lab_fields(lab, nl['labs'].get(lab['id'], {}))
for b in en.get('blocks', []):
    d = nl['blocks'].get(b['id'], {})
    for key in ('title', 'summary'):
        if b.get(key) and empty(d.get(key)):
            need(b[key])
    if b.get('systems') and empty(d.get('systems')):
        for s in b['systems']:
            need(s)
    if b.get('sections') and empty(d.get('sections')):
        for s in b['sections']:
            need(s.get('title')); need(s.get('text'))

print(f'{len(needed)} sentences to translate', flush=True)

# ---------------------------------------------------------------- translate them in batches (short ones first)
if needed:
    torch.set_num_threads(max(1, os.cpu_count() or 2))
    tok = MarianTokenizer.from_pretrained(MODEL)
    model = MarianMTModel.from_pretrained(MODEL).eval()
    todo = sorted(needed, key=len)
    t0 = time.time()
    B = 16
    for i in range(0, len(todo), B):
        batch = todo[i:i + B]
        enc = tok(batch, return_tensors='pt', padding=True, truncation=True, max_length=256)
        with torch.no_grad():
            out = model.generate(**enc, num_beams=4, max_new_tokens=320)
        for src, dst in zip(batch, tok.batch_decode(out, skip_special_tokens=True)):
            dst = dst.strip()
            # a failed or runaway translation is not used: the English sentence stays
            needed[src] = dst if dst and len(dst) < 3 * len(src) + 20 else src
        if (i // B) % 20 == 0:
            print(f'{min(i + B, len(todo))}/{len(todo)} sentences, {int(time.time() - t0)} s', flush=True)


def tr(text):
    if not isinstance(text, str) or not text.strip():
        return text
    return ' '.join(needed.get(s) or s for s in sents(text))


# ---------------------------------------------------------------- pass 2: write the Dutch overlay (nothing that already exists is changed)
filled_labs = 0
for lab in en.get('labs', []):
    dst = nl['labs'].setdefault(lab['id'], {})
    before = json.dumps(dst, sort_keys=True)
    if lab.get('summary') and empty(dst.get('summary')):
        dst['summary'] = tr(lab['summary']) + REMARK
    if lab.get('region') and empty(dst.get('region')):
        dst['region'] = tr(lab['region'])
    objs = lab.get('objectives') or []
    if objs and (empty(dst.get('objectives')) or len(dst['objectives']) != len(objs)):
        dst['objectives'] = [tr(o) for o in objs]
    steps = lab.get('steps') or []
    dsteps = dst.get('steps') if isinstance(dst.get('steps'), list) else []
    while len(dsteps) < len(steps):
        dsteps.append({})
    for i, st in enumerate(steps):
        d = dsteps[i] if isinstance(dsteps[i], dict) else {}
        for key in ('title', 'text', 'cue', 'clinical'):
            if st.get(key) and empty(d.get(key)):
                d[key] = tr(st[key])
        dsteps[i] = d
    if steps:
        dst['steps'] = dsteps
    qs = lab.get('questions') or []
    dq = dst.get('questions') if isinstance(dst.get('questions'), list) else []
    while len(dq) < len(qs):
        dq.append({})
    for i, q in enumerate(qs):
        d = dq[i] if isinstance(dq[i], dict) else {}
        for key in ('prompt', 'recallPrompt', 'explanation'):
            if q.get(key) and empty(d.get(key)):
                d[key] = tr(q[key])
        if q.get('answer') and empty(d.get('answer')):
            t = tr(q['answer'])
            d['answer'] = t if norm(t) == norm(q['answer']) else f"{t} / {q['answer']}"
        opts = q.get('options') or []
        if opts and (empty(d.get('options')) or len(d['options']) != len(opts)):
            d['options'] = [tr(o) for o in opts]
        dq[i] = d
    if qs:
        dst['questions'] = dq
    if json.dumps(dst, sort_keys=True) != before:
        dst['translated'] = True
        dst['machine'] = True
        filled_labs += 1

filled_blocks = 0
for b in en.get('blocks', []):
    d = nl['blocks'].setdefault(b['id'], {})
    before = json.dumps(d, sort_keys=True)
    for key in ('title', 'summary'):
        if b.get(key) and empty(d.get(key)):
            d[key] = tr(b[key])
    if b.get('systems') and empty(d.get('systems')):
        d['systems'] = [tr(s) for s in b['systems']]
    if b.get('sections') and empty(d.get('sections')):
        d['sections'] = [{'title': tr(s.get('title')), 'text': tr(s.get('text'))} for s in b['sections']]
    if json.dumps(d, sort_keys=True) != before:
        filled_blocks += 1

NL.write_text(json.dumps(nl, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
print(f'done: {filled_labs} labs and {filled_blocks} blocks got Dutch text; nl.json is {NL.stat().st_size // 1024} KB', flush=True)
if filled_labs == 0 and filled_blocks == 0:
    print('nothing was missing')
sys.exit(0)
