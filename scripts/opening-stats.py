"""Regenerate the opening snapshot from 16-MiB prefixes of Lichess PGN archives."""
import argparse
from collections import Counter, defaultdict
import json
from pathlib import Path
import re
import subprocess

SAMPLE_BYTES = 16 * 1024 * 1024
MIN_GAMES = 50
CANDIDATES = {
    'w': {
        'italian': 'e4 e5 Nf3 Nc6 Bc4',
        'spanish': 'e4 e5 Nf3 Nc6 Bb5',
        'scotch': 'e4 e5 Nf3 Nc6 d4',
        'vienna': 'e4 e5 Nc3',
        'bishops-opening': 'e4 e5 Bc4',
        'kings-gambit': 'e4 e5 f4',
        'four-knights': 'e4 e5 Nf3 Nc6 Nc3 Nf6',
        'alapin': 'e4 c5 c3',
        'open-sicilian': 'e4 c5 Nf3 d6 d4',
        'french-advance': 'e4 e6 d4 d5 e5',
        'french-exchange': 'e4 e6 d4 d5 exd5',
        'caro-advance': 'e4 c6 d4 d5 e5',
        'caro-exchange': 'e4 c6 d4 d5 exd5',
        'london': 'd4 d5 Bf4',
        'queens-gambit-white': 'd4 d5 c4',
        'colle': 'd4 d5 Nf3 Nf6 e3',
        'english': 'c4',
        'reti': 'Nf3',
        'nimzo-larsen': 'b3',
    },
    'b': {
        'open-game': 'e4 e5',
        'sicilian': 'e4 c5',
        'french': 'e4 e6',
        'caro-kann': 'e4 c6',
        'scandinavian': 'e4 d5',
        'alekhine': 'e4 Nf6',
        'pirc': 'e4 d6',
        'modern': 'e4 g6',
        'queens-gambit': 'd4 d5 c4 e6',
        'queens-gambit-accepted': 'd4 d5 c4 dxc4',
        'slav': 'd4 d5 c4 c6',
        'kings-indian': 'd4 Nf6 c4 g6',
        'dutch': 'd4 f5',
        'modern-against-d4': 'd4 g6',
    },
}
RESULTS = {'1-0': 'w', '0-1': 'b', '1/2-1/2': 'draw'}
TAG = re.compile(r'^\[(\w+) "(.*)"\]$')
COMMENT = re.compile(r'\{[^}]*\}')
MOVE_NUMBER = re.compile(r'\b\d+\.(?:\.\.)?\s*')


def sample_games(path):
    if path.stat().st_size != SAMPLE_BYTES:
        raise ValueError(f'{path} must contain exactly {SAMPLE_BYTES} bytes')
    # A range stops mid-frame. zstd emits the complete prefix before reporting EOF.
    with subprocess.Popen(
        ['zstd', '-dc', str(path)],
        stdout=subprocess.PIPE,
        stderr=subprocess.DEVNULL,
        text=True,
        encoding='utf-8',
        errors='replace',
    ) as process:
        tags = {}
        for line in process.stdout:
            if line.startswith('[Event '):
                tags = {}
            if match := TAG.match(line):
                tags[match[1]] = match[2]
            if not line.startswith('1.') or not line.endswith('\n'):
                continue
            if tags.get('TimeControl') != '600+0' or 'FEN' in tags:
                continue
            if not tags.get('Event', '').startswith('Rated Rapid'):
                continue
            result = tags.get('Result')
            if result not in RESULTS or line.rstrip().split()[-1] != result:
                continue
            ratings = [tags.get(name, '') for name in ('WhiteElo', 'BlackElo')]
            if not all(rating.isdecimal() and 400 <= int(rating) <= 1199 for rating in ratings):
                continue
            moves = MOVE_NUMBER.sub('', COMMENT.sub('', line)).split()[:-1]
            yield moves, RESULTS[result]


def wilson_lower_bound(wins, total):
    proportion = wins / total
    z = 1.96
    variance = proportion * (1 - proportion) / total + z**2 / (4 * total**2)
    return (proportion + z**2 / (2 * total) - z * variance**0.5) / (1 + z**2 / total)


def snapshot(paths):
    counts = defaultdict(Counter)
    lengths = {len(line.split()) for group in CANDIDATES.values() for line in group.values()}
    games_by_month = {}
    for path in sorted(paths):
        month = re.search(r'\d{4}-\d{2}', path.name).group()
        if month in games_by_month:
            raise ValueError(f'Duplicate month: {month}')
        games_by_month[month] = 0
        for moves, result in sample_games(path):
            games_by_month[month] += 1
            for length in lengths:
                if len(moves) >= length:
                    counts[' '.join(moves[:length])][result] += 1
        if not games_by_month[month]:
            raise ValueError(f'No eligible games in {path}')

    entries = {}
    for side, candidates in CANDIDATES.items():
        for lesson_id, sequence in candidates.items():
            tally = counts[sequence]
            total = sum(tally.values())
            entries[lesson_id] = {
                'side': side, 'sequence': sequence.split(), 'wins': tally[side],
                'draws': tally['draw'], 'losses': total - tally[side] - tally['draw'],
                'games': total,
                'wilsonLower': round(wilson_lower_bound(tally[side], total), 8) if total else 0,
            }

    def rank(side, first_move=None):
        options = [
            (lesson_id, entry) for lesson_id, entry in entries.items()
            if entry['side'] == side and entry['games'] >= MIN_GAMES
            and (first_move is None or entry['sequence'][0] == first_move)
        ]
        return [lesson_id for lesson_id, _ in sorted(
            options, key=lambda pair: (-pair[1]['wilsonLower'], pair[0]),
        )]

    return {
        'gamesByMonth': games_by_month,
        'games': sum(games_by_month.values()),
        'minimumGames': MIN_GAMES,
        'recommended': {'w': rank('w')[:5], 'b': rank('b', 'e4')[:4] + rank('b', 'd4')[:1]},
        'entries': entries,
    }


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('paths', nargs='+', type=Path, help='16-MiB PGN.zst prefixes with YYYY-MM in the filenames')
    args = parser.parse_args()
    print(json.dumps(snapshot(args.paths), indent=2))
