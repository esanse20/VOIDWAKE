"""Recalculate the published benchmark statistics locally with Python 3.9+.

Reads only the shipped measurement tables and prints JSON. No Chrome or network.
"""
from pathlib import Path
import math
import statistics
import json

root = Path(__file__).resolve().parent / 'results'
data = root / '4.0' / 'performance'


def read(path):
    return [json.loads(row) for row in path.read_text().splitlines() if row.startswith('{')]


def percentile95(values):
    return sorted(values)[math.ceil(len(values) * .95) - 1]


def aggregate(values):
    return dict(median=statistics.median(values), p95=percentile95(values), maximum=max(values))


def stress(items):
    assert items[-1]['end']
    rows = [r for r in items if 'index' in r]
    assert [r['index'] for r in rows] == list(range(len(rows)))
    def samples(name):
        return [r[name] for r in rows if r.get(name) is not None]
    frames = sum(samples('frames'))
    milliseconds = sum(samples('intervalMs'))
    heap = samples('heapMiB')
    return dict(
        rooms=len(rows), elapsed=items[-1]['elapsed'], intervals=frames,
        measuredSeconds=round(milliseconds / 1000, 3),
        fps=frames * 1000 / milliseconds, frameMs=milliseconds / frames,
        first=aggregate(samples('first')), blockP95=aggregate(samples('p95')),
        minBlockFps=min(samples('fps')), worstMs=max(samples('worst')),
        over25=sum(samples('over25')), over50=sum(samples('over50')),
        contextLosses=sum(samples('lost')),
        blocksWithGpu=len(samples('gpu')),
        blockMeans={k: statistics.mean(samples(k)) if samples(k) else None
                    for k in ('cpu', 'gpu', 'calls', 'tri')},
        peak={k: max(samples(k)) for k in ('fxPool', 'pool', 'geo', 'tex', 'programs', 'heapMiB', 'externalMiB')},
        heapAfterGC=[round(v, 2) for v in heap],
        final={k: items[-1][k] for k in ('nodes', 'listeners', 'heapMiB', 'externalMiB')})


def scene_key(row):
    return tuple(row.get(k) for k in ('key', 'w', 'h', 'dpr', 'seed', 'rendererQuality',
                                      'sector', 'plan', 'tiles', 'layout', 'role', 'weapon', 'room'))


def benchmark():
    result = {}
    groups = {}
    for version in ('3.0', '4.0'):
        def load(label):
            return read(data / (version + '-' + label + '.jsonl'))
        raw = load('rooms')
        rooms = raw[1:]
        fights = load('desktop')[1:] + load('retina')[1:]
        route = load('stress')
        groups[version] = (
            [scene_key(r) for r in fights],
            [(r['index'], r['kind'], r['sector'], r.get('plan'), r['tiles']) for r in rooms],
            [(r['index'], r['kind'], r['sector'], r['role'], r['weapon']) for r in route[1:-1]])
        assert len(fights) == 12 and len(rooms) == 48
        result[version] = dict(
            entry={k: raw[0][k] for k in ('load', 'dom', 'requests', 'kb')},
            idleFps=[r['fps'] for r in load('idle')],
            rooms={key: aggregate([r[key] for r in rooms])
                   for key in ('state', 'build', 'dispose', 'submit', 'first', 'warm', 'next', 'calls', 'tri', 'geo', 'tex')},
            scenes=dict(
                intervals=sum(r['n'] for r in fights),
                worstP95Ms=max(r['rafMs'][2] for r in fights),
                worstMs=max(r['rafMs'][-1] for r in fights),
                wallPeakMs=max(r['wallFrameMs'][-1] for r in fights),
                firstPhasePeakMs=max(r['startupFrameMs'][-1] for r in fights),
                minFps=min(r['fps'][0] for r in fights),
                maxFps=max(r['fps'][0] for r in fights)),
            stress=stress(route))
    assert groups['3.0'] == groups['4.0'], 'Unequal benchmark conditions'
    result['long'] = {'3.0': stress(read(root / '3.0' / 'stress.jsonl'))}
    if (data / 'long.jsonl').is_file():
        result['long']['4.0'] = stress(read(data / 'long.jsonl'))
    path = root / '4.0' / 'summit.json'
    if path.exists():
        live = json.loads(path.read_text())
        route = live['rooms']
        assert len(route) == 40 and all(not room['lost'] for room in route)
        frames = [room['render'] for room in route]
        assert all(r['quality'] == 2 and r['dpr'] == 2 and r['n'] for r in frames)
        counted = sum(r['n'] for r in frames)
        ms = sum(r['ms'] for r in frames)
        result['summit'] = dict(
            seconds=live['seconds'], measuredSeconds=round(ms / 1000, 3),
            intervals=counted, fps=1000 * counted / ms,
            maximumBlockP95=max(r['p95'] for r in frames),
            peakMs=max(r['max'] for r in frames),
            over25=sum(r['over25'] for r in frames),
            over50=sum(r['over50'] for r in frames),
            slowRooms=[i+1 for i, r in enumerate(frames) if r['over50']],
            scaledRooms=[i+1 for i, r in enumerate(frames) if len(r['buffers']) > 1],
            buffers=sorted(set((v[1], v[2]) for r in frames for v in r['buffers'])))
    return result


if __name__ == '__main__':
    print(json.dumps(benchmark(), indent=2, allow_nan=False))

