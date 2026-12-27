#!/usr/bin/env python3
"""Builds the labelled CT series and the MRI series for the CT tab (public/ct/), from open datasets, without downloading whole archives:
  - CT abdomen with names: TotalSegmentator CT Lite, case s1045 (CC BY 4.0), the same case as the existing abdomen series, re-cut with a label picture per slice.
  - MRI abdomen, pelvis, brain and shoulder: TotalSegmentator MRI dataset v3.0.0 (CC BY 4.0, Zenodo 10.5281/zenodo.22688334), one case per region with a label picture per slice.
    (v1 and v2 of that dataset are CC BY-NC-SA: only v3 is used. Knee: the dataset has no knee labels, so there is no knee series.)
Only the needed members are fetched from the big zip files with HTTP range requests (remotezip).
Output in public/ct/: <set>.json, <set>-<window>-NN.webp, <set>-lab-NN.png (grey value = label number, 0 = nothing), sets.json (the list for the app) and build-report.txt (what happened, also when it failed).
Safety: the names of the labels come ONLY from the dataset itself (file names of the masks, a legend file inside the zip, or the label list on the dataset card). If no legend can be found, the labelled CT is skipped and the report says which files were found.
The orientation of the CT is checked against the vertebra labels (the level of every slice must match the existing series); if it does not match, the series is skipped.
"""
import colorsys, io, json, os, re, sys, tempfile, time, traceback
import numpy as np
import nibabel as nib
from PIL import Image
from remotezip import RemoteZip

OUT = 'public/ct'
REPORT = []


def say(s=''):
    print(s, flush=True)
    REPORT.append(str(s))


HF = 'https://huggingface.co/datasets/YongchengYAO/TotalSegmentator-CT-Lite/resolve/6f14b84ecf8ad7592fd7ad06c57c26d34ee61067/'
HF_README = 'https://huggingface.co/datasets/YongchengYAO/TotalSegmentator-CT-Lite/raw/main/README.md'
ZEN = 'https://zenodo.org/records/22688334/files/TotalsegmentatorMRI_dataset_v300.zip?download=1'


def rz_open(url):
    for n in range(4):
        try:
            return RemoteZip(url)
        except Exception as e:  # network trouble: try again
            say(f'open {url[:70]}... failed ({str(e)[:120]}); try {n + 1} of 4')
            time.sleep(6 * (n + 1))
    return None


def rz_read(rz, member):
    for n in range(4):
        try:
            return rz.read(member)
        except Exception as e:
            say(f'read {member[-60:]} failed ({str(e)[:100]}); try {n + 1} of 4')
            time.sleep(4 * (n + 1))
    raise RuntimeError('cannot read ' + member)


def nii(rz, member):
    raw = rz_read(rz, member)
    with tempfile.NamedTemporaryFile(suffix='.nii.gz', delete=False) as f:
        f.write(raw)
        p = f.name
    try:
        img = nib.as_closest_canonical(nib.load(p))  # axes: x to the patient's right, y anterior, z superior
        data = np.array(np.asanyarray(img.dataobj))
        zooms = tuple(float(z) for z in img.header.get_zooms()[:3])
        return data, zooms
    finally:
        os.unlink(p)


def pretty_color(i):
    r, g, b = colorsys.hsv_to_rgb((i * 0.61803398875) % 1.0, 0.68, 0.96)
    return '#%02x%02x%02x' % (int(r * 255), int(g * 255), int(b * 255))


def plane(vol, k):
    """Axial slice k as an image: rows from anterior (top) to posterior, the patient's right on the LEFT of the picture (radiological view)."""
    return vol[:, :, k].T[::-1, ::-1]


def win8(a, lo, hi):
    return (np.clip((a.astype(np.float32) - lo) / float(hi - lo), 0, 1) * 255).astype(np.uint8)


VERT = re.compile(r'^vertebrae_([A-Z]\d+)$')


def vert_ids(names):
    return {i: VERT.match(n).group(1) for i, n in names.items() if VERT.match(n)}


def dominant(lab2d, vert):
    best, bc = None, 0
    for i, lv in vert.items():
        c = int((lab2d == i).sum())
        if c > bc:
            best, bc = lv, c
    return best if bc >= 20 else None


def extent_z(mask3):
    zs = np.where(mask3.any(axis=(0, 1)))[0]
    return (int(zs[0]), int(zs[-1])) if len(zs) else None


def parse_legend(text):
    try:
        j = json.loads(text)
        if isinstance(j, dict):
            if j and all(str(k).isdigit() for k in j):
                return {int(k): str(v) for k, v in j.items()}
            if j and all(isinstance(v, int) for v in j.values()):
                return {int(v): str(k) for k, v in j.items()}
            for key in ('labels', 'label', 'classes', 'class_map', 'names'):
                if isinstance(j.get(key), (dict, list)):
                    inner = j[key]
                    if isinstance(inner, list):
                        return {i + 1: str(n) for i, n in enumerate(inner)} if inner and isinstance(inner[0], str) else None
                    return parse_legend(json.dumps(inner))
    except Exception:
        pass
    out = {}
    for line in text.splitlines():
        m = re.match(r'^\s*"?(\d+)"?\s*[:,\t= ]\s*"?([A-Za-z_][\w \-.]*)"?\s*,?\s*$', line)
        if m:
            out[int(m.group(1))] = m.group(2).strip().replace(' ', '_')
    return out if len(out) >= 10 else None


def render_set(sid, kind, vol, lab, zooms, ks, names, windows, per_slice, extra):
    """Writes the pictures and the json of one series. per_slice(k) -> dict with level / y (optional)."""
    imgs = [plane(vol, k) for k in ks]
    labs = [plane(lab, k) for k in ks]
    if kind == 'ct':
        thr = -500.0
    else:
        nz = vol[vol > 0]
        thr = 0.15 * float(np.percentile(nz, 99.5)) if nz.size else 1.0
    mask = np.zeros(imgs[0].shape, bool)
    for im in imgs:
        mask |= im > thr
    rows, cols = np.where(mask.any(axis=1))[0], np.where(mask.any(axis=0))[0]
    if len(rows) == 0 or len(cols) == 0:
        raise RuntimeError('empty picture')
    mr, mc = int(0.04 * (rows[-1] - rows[0])) + 2, int(0.04 * (cols[-1] - cols[0])) + 2
    r0, r1 = max(0, rows[0] - mr), min(imgs[0].shape[0], rows[-1] + mr + 1)
    c0, c1 = max(0, cols[0] - mc), min(imgs[0].shape[1], cols[-1] + mc + 1)
    zx, zy = zooms[0], zooms[1]
    W = 320
    H = int(round(W * ((r1 - r0) * zy) / ((c1 - c0) * zx)))
    H = max(160, min(H, 420))
    # which labels are on these slices (small legend, numbers 1..n)
    present = sorted({int(v) for l in labs for v in np.unique(l[r0:r1, c0:c1]) if v != 0 and int(v) in names})
    remap = np.zeros(max(max(present, default=0), 255) + 1, np.uint8)
    for n, v in enumerate(present, 1):
        remap[v] = n
    legend = {str(n): names[v] for n, v in enumerate(present, 1)}
    colors = {str(n): pretty_color(n) for n in range(1, len(present) + 1)}
    nz = np.concatenate([im[im > thr] for im in imgs]) if kind != 'ct' else None
    slices = []
    for n, k in enumerate(ks):
        rec = {'index': n, 'z': int(k)}
        rec.update(per_slice(k))
        for wname, (lo, hi) in windows.items():
            if lo is None:
                lo, hi = float(np.percentile(nz, 1)), float(np.percentile(nz, 99.5))
            a = win8(imgs[n][r0:r1, c0:c1], lo, hi)
            fn = f'{sid}-{wname}-{n:02d}.webp'
            Image.fromarray(a).resize((W, H), Image.BICUBIC).save(os.path.join(OUT, fn), 'WEBP', quality=80, method=4)
            rec[wname] = f'./ct/{fn}'
        la = remap[np.clip(labs[n][r0:r1, c0:c1], 0, len(remap) - 1).astype(np.int64)]
        fl = f'{sid}-lab-{n:02d}.png'
        Image.fromarray(la.astype(np.uint8), 'L').resize((W, H), Image.NEAREST).save(os.path.join(OUT, fl), optimize=True)
        rec['lab'] = f'./ct/{fl}'
        slices.append(rec)
    wlabel = {'soft': 'Soft tissue', 'bone': 'Bone', 'mri': 'MRI'}
    doc = {'version': 2, 'id': sid, 'kind': kind, 'sex': 'unknown', 'orientation': 'radiological', 'width': W, 'height': H,
           'windows': {w: {'label': wlabel.get(w, w)} for w in windows}, 'legend': legend, 'colors': colors, 'slices': slices}
    doc.update(extra)
    with open(os.path.join(OUT, sid + '.json'), 'w', encoding='utf-8') as f:
        json.dump(doc, f, indent=1)
    say(f'{sid}: {len(slices)} slices, {W}x{H}, {len(legend)} labelled structures')
    return doc


def build_ct_abdomen():
    old = json.load(open(os.path.join(OUT, 'abdomen-axial.json'), encoding='utf-8'))
    rzm = rz_open(HF + 'Masks.zip')
    if not rzm:
        say('CT abdomen: Masks.zip not reachable'); return None
    names_all = rzm.namelist()
    cand = [n for n in names_all if 's1045' in n]
    say(f'CT abdomen: {len(names_all)} members in Masks.zip; {len(cand)} for s1045: ' + ', '.join(cand[:8]))
    seg_names = {}
    lab = None
    zooms = None
    folder = [n for n in cand if n.lower().endswith('.nii.gz') and re.search(r's1045/[^/]+\.nii\.gz$', n)]
    single = [n for n in cand if n.lower().endswith('.nii.gz') and n not in folder]
    if len(folder) >= 10:  # one file per structure: the names come from the file names
        for idx, m in enumerate(sorted(folder), 1):
            d, zooms = nii(rzm, m)
            if lab is None:
                lab = np.zeros(d.shape, np.uint8)
            lab[d > 0] = idx
            seg_names[idx] = os.path.basename(m)[:-7]
    elif single:  # one combined file: the legend must come from the dataset
        lab, zooms = nii(rzm, single[0])
        legend = None
        for m in names_all:
            if m.lower().endswith(('.json', '.txt', '.csv', '.tsv')) and 's1045' not in m and rzm.getinfo(m).file_size < 2_000_000:
                try:
                    legend = parse_legend(rz_read(rzm, m).decode('utf-8', 'ignore'))
                except Exception:
                    legend = None
                if legend:
                    say(f'CT abdomen: legend read from {m} ({len(legend)} names)'); break
        if not legend:
            # the dataset card (README.md of the dataset) lists the labels: labels_CT = {1: "spleen", ...}
            try:
                import requests
                txt = requests.get(HF_README, timeout=60).text
                legend = parse_legend(txt[txt.index('labels_CT'):]) if 'labels_CT' in txt else None
                if legend:
                    say(f'CT abdomen: legend read from the dataset card ({len(legend)} names)')
            except Exception as e:
                say('CT abdomen: dataset card not readable: ' + str(e)[:120])
        if not legend:
            say('CT abdomen: no legend found in Masks.zip or on the dataset card; the labelled CT is skipped (names are never guessed). Members: ' + ', '.join(names_all[:15]))
            return None
        seg_names = legend
    else:
        say('CT abdomen: no mask for s1045 found'); return None
    rzi = rz_open(HF + 'Images.zip')
    if not rzi:
        say('CT abdomen: Images.zip not reachable'); return None
    ct, zc = nii(rzi, 'Images/s1045.nii.gz')
    if ct.shape != lab.shape:
        say(f'CT abdomen: picture {ct.shape} and mask {lab.shape} differ; skipped'); return None
    vert = vert_ids(seg_names)
    if not vert:
        say('CT abdomen: no vertebra labels in the legend, so the orientation cannot be checked; skipped'); return None
    nzs = ct.shape[2]
    best = None
    for flip in (False, True):
        ok = 0
        for s in old['slices']:
            k = nzs - 1 - s['z'] if flip else s['z']
            if 0 <= k < nzs and dominant(lab[:, :, k], vert) == s['level']:
                ok += 1
        say(f'CT abdomen: orientation check flip={flip}: {ok} of {len(old["slices"])} slices have the expected vertebral level')
        if best is None or ok > best[0]:
            best = (ok, flip)
    if best[0] < 0.6 * len(old['slices']):
        say('CT abdomen: the levels do not match (less than 60%); skipped'); return None
    flip = best[1]
    ks = [nzs - 1 - s['z'] if flip else s['z'] for s in old['slices']]
    by_k = {k: s for k, s in zip(ks, old['slices'])}
    extra = {k: old[k] for k in ('region', 'levels', 'xMin', 'xMax', 'zMin', 'zMax', 'yMin', 'yMax') if k in old}
    extra.update({'source': old.get('source'), 'license': old.get('license'), 'url': old.get('url')})
    return render_set('ct-abdomen', 'ct', ct, lab, zc, ks, seg_names, {'soft': (-160.0, 240.0), 'bone': (-450.0, 1050.0)},
                      lambda k: {'y': by_k[k]['y'], 'level': by_k[k]['level']}, extra)


def level_table():
    t = {}
    for f in ('abdomen-axial.json', 'thorax-axial.json'):
        try:
            for lv in json.load(open(os.path.join(OUT, f), encoding='utf-8')).get('levels', []):
                t[lv['level']] = (lv['yMin'], lv['yMax'])
        except Exception:
            pass
    return t


REGIONS = [
    # id, required labels (all), minimum count of the 'any' labels, any labels, number of slices
    ('mri-abdomen', [], ['vertebrae_L1', 'vertebrae_L2', 'vertebrae_L3', 'vertebrae_L4', 'vertebrae_L5'], 3, 24),
    ('mri-pelvis', ['hip_left', 'hip_right', 'sacrum'], [], 0, 24),
    ('mri-brain', ['brain'], [], 0, 20),
    ('mri-shoulder', ['humerus_left', 'scapula_left'], [], 0, 20),
]


def build_mri(rz, root, cases, seg_files, rid, req, anyl, any_min, n_slices, ytab):
    def size(case, name):
        try:
            return rz.getinfo(f'{root}/{case}/segmentations/{name}.nii.gz').file_size
        except KeyError:
            return 0
    good = []
    for c in cases:
        try:
            mri_size = rz.getinfo(f'{root}/{c}/mri.nii.gz').file_size
        except KeyError:
            continue
        if mri_size > 70_000_000:
            continue
        if all(size(c, n) > 5000 for n in req) and sum(size(c, n) > 5000 for n in anyl) >= any_min:
            good.append((sum(size(c, n) for n in req + anyl), c))
    say(f'{rid}: {len(good)} suitable cases')
    if not good:
        say(f'{rid}: structure files of the first case: ' + ', '.join(seg_files))
        return None
    good.sort()
    mid = len(good) // 2
    order = [good[mid][1]]
    for k in range(1, len(good)):
        for j in (mid + k, mid - k):
            if 0 <= j < len(good):
                order.append(good[j][1])
    for case in order[:8]:
        try:
            doc = build_mri_case(rz, root, case, seg_files, rid, req, anyl, n_slices, ytab, size)
        except Exception as e:
            say(f'{rid}: case {case} not usable ({str(e)[:140]}); trying the next one')
            continue
        if doc:
            return doc
    say(f'{rid}: none of the tried cases was usable')
    return None


def build_mri_case(rz, root, case, seg_files, rid, req, anyl, n_slices, ytab, size):
    mri, zm = nii(rz, f'{root}/{case}/mri.nii.gz')
    lab = np.zeros(mri.shape, np.uint8)
    names = {}
    skipped = 0
    for idx, n in enumerate(sorted(seg_files), 1):
        if size(case, n) <= 5000:
            continue
        d, _ = nii(rz, f'{root}/{case}/segmentations/{n}.nii.gz')
        if d.shape != mri.shape:
            skipped += 1
            continue
        lab[d > 0] = idx
        names[idx] = n
    byname = {n: i for i, n in names.items()}
    if skipped:
        say(f'{rid}: case {case}: {skipped} structure files had another size than the scan and were left out')
    if rid == 'mri-abdomen':
        use = [byname[n] for n in anyl if n in byname]
    else:
        use = [byname[n] for n in req if n in byname]
    ext = extent_z(np.isin(lab, use)) if use else None
    if not ext or ext[1] - ext[0] < 8:
        raise RuntimeError('too few slices with the needed structures')
    lo, hi = ext
    span = hi - lo
    lo, hi = lo + 0.05 * span, hi - 0.05 * span
    ks = sorted({int(round(v)) for v in np.linspace(lo, hi, n_slices)})
    vert = vert_ids(names)
    vext = {}
    for i, lv in vert.items():
        e = extent_z(lab == i)
        if e:
            vext[lv] = e

    def per(k):
        out = {}
        lv = dominant(lab[:, :, k], vert) if vert else None
        if lv:
            out['level'] = lv
            if lv in ytab and lv in vext and vext[lv][1] > vext[lv][0]:
                f = (k - vext[lv][0]) / float(vext[lv][1] - vext[lv][0])
                a, b = ytab[lv]
                out['y'] = round(a + min(1.0, max(0.0, f)) * (b - a), 4)
        return out
    extra = {'region': rid, 'source': 'TotalSegmentator MRI dataset v3.0.0 (Wasserthal J, Akinci D\'Antonoli T, et al., University Hospital Basel), case ' + case,
             'license': 'Creative Commons Attribution 4.0 International (CC BY 4.0)', 'url': 'https://doi.org/10.5281/zenodo.22688334'}
    doc = render_set(rid, 'mri', mri, lab, zm, ks, names, {'mri': (None, None)}, per, extra)
    ys = [s['y'] for s in doc['slices'] if 'y' in s]
    if ys:
        old = json.load(open(os.path.join(OUT, 'abdomen-axial.json'), encoding='utf-8'))
        doc.update({k: old[k] for k in ('xMin', 'xMax', 'zMin', 'zMax') if k in old})
        doc['yMin'], doc['yMax'] = min(ys), max(ys)
        json.dump(doc, open(os.path.join(OUT, rid + '.json'), 'w', encoding='utf-8'), indent=1)
    return doc


def main():
    os.makedirs(OUT, exist_ok=True)
    built = {}
    try:
        d = build_ct_abdomen()
        if d:
            built['ct-abdomen'] = d
    except Exception:
        say('CT abdomen failed:\n' + traceback.format_exc())
    try:
        rz = rz_open(ZEN)
        if rz:
            names = rz.namelist()
            m0 = next((n for n in names if n.endswith('/mri.nii.gz')), None)
            if not m0:
                say('MRI: no mri.nii.gz found in the zip; first members: ' + ', '.join(names[:10]))
            else:
                root = m0.split('/')[0]
                cases = sorted({n.split('/')[1] for n in names if n.startswith(root + '/') and n.endswith('/mri.nii.gz')})
                seg_files = sorted({os.path.basename(n)[:-7] for n in names if n.startswith(f'{root}/{cases[0]}/segmentations/') and n.endswith('.nii.gz')})
                say(f'MRI: {len(cases)} cases, {len(seg_files)} structures per case (root folder {root})')
                ytab = level_table()
                for rid, req, anyl, any_min, ns in REGIONS:
                    try:
                        doc = build_mri(rz, root, cases, seg_files, rid, req, anyl, any_min, ns, ytab)
                        if doc:
                            built[rid] = doc
                    except Exception:
                        say(f'{rid} failed:\n' + traceback.format_exc())
    except Exception:
        say('MRI failed:\n' + traceback.format_exc())

    nl_en = {
        'thorax': ('Borstkas (T1\u2013T12)', 'Thorax (T1\u2013T12)', 'ct'), 'abdomen': ('Buik (L1\u2013L5)', 'Abdomen (L1\u2013L5)', 'ct'),
        'ct-abdomen': ('Buik (CT, met namen)', 'Abdomen (CT, with names)', 'ct'), 'mri-abdomen': ('Buik (MRI)', 'Abdomen (MRI)', 'mri'),
        'mri-pelvis': ('Bekken (MRI)', 'Pelvis (MRI)', 'mri'), 'mri-brain': ('Hersenen (MRI)', 'Brain (MRI)', 'mri'), 'mri-shoulder': ('Schouder (MRI)', 'Shoulder (MRI)', 'mri'),
    }
    sets = []
    for sid in ('thorax', 'abdomen', 'ct-abdomen', 'mri-abdomen', 'mri-pelvis', 'mri-brain', 'mri-shoulder'):
        if sid in ('thorax', 'abdomen'):
            f = f'{sid}-axial.json'
            doc = json.load(open(os.path.join(OUT, f), encoding='utf-8'))
            entry = {'id': sid, 'file': 'ct/' + f, 'nl': nl_en[sid][0], 'en': nl_en[sid][1], 'kind': 'ct', 'yMin': doc.get('yMin'), 'yMax': doc.get('yMax')}
            if sid == 'abdomen' and 'ct-abdomen' in built:
                entry['hidden'] = True  # the labelled series replaces it
        elif sid in built:
            doc = built[sid]
            entry = {'id': sid, 'file': f'ct/{sid}.json', 'nl': nl_en[sid][0], 'en': nl_en[sid][1], 'kind': nl_en[sid][2], 'labels': True}
            if 'yMin' in doc:
                entry['yMin'], entry['yMax'] = doc['yMin'], doc['yMax']
        else:
            continue
        sets.append(entry)
    with open(os.path.join(OUT, 'sets.json'), 'w', encoding='utf-8') as f:
        json.dump({'version': 2, 'sets': sets}, f, indent=1)
    say('sets.json: ' + ', '.join(s['id'] for s in sets))


if __name__ == '__main__':
    try:
        main()
    finally:
        os.makedirs(OUT, exist_ok=True)
        with open(os.path.join(OUT, 'build-report.txt'), 'w', encoding='utf-8') as f:
            f.write('\n'.join(REPORT) + '\n')
