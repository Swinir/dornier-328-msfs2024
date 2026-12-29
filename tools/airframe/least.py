"""Least squares: the values that make a list of misses as small as they get."""
import math
from operator import mul


def solve(rows, right):
    """The x of rows * x = right, for a symmetric positive table (Cholesky)."""
    low = []
    for i, row in enumerate(rows):
        line = []
        for j in range(i + 1):
            left = row[j] - sum(map(mul, line, low[j] if j < i else line))
            line.append(math.sqrt(left) if i == j else left / low[j][j])
        low.append(line)
    half = []
    for i, line in enumerate(low):
        half.append((right[i] - sum(map(mul, line, half))) / line[i])
    for i in reversed(range(len(low))):
        half[i] = (half[i] - sum(low[k][i] * half[k] for k in range(i + 1, len(low)))) / low[i][i]
    return half


def least(misses, start, step=1e-5, turns=15):
    """The values with the least sum of squared misses near the start (Levenberg and Marquardt's way)."""
    values, now, damp = list(start), misses(start), 1e-3
    for _ in range(turns):
        columns = []
        for i in range(len(values)):
            moved = misses(values[:i] + [values[i] + step] + values[i + 1:])
            columns.append({k: (b - a) / step for k, (a, b) in enumerate(zip(now, moved)) if a != b})
        table = [[sum(v * other[k] for k, v in one.items() if k in other) for other in columns] for one in columns]
        down = [-sum(v * now[k] for k, v in one.items()) for one in columns]
        before = sum(map(mul, now, now))
        while damp < 1e6:
            damped = [[v + (damp * v + 1e-9) * (i == j) for j, v in enumerate(row)] for i, row in enumerate(table)]
            tried = [a + b for a, b in zip(values, solve(damped, down))]
            then = misses(tried)
            if sum(map(mul, then, then)) < before:
                break
            damp *= 5
        else:
            return values
        values, now, damp = tried, then, max(damp / 5, 1e-9)
        if before - sum(map(mul, now, now)) < 1e-4 * before:
            break
    return values


def soft(miss, most):
    """A miss that counts less when it is far off: one bad mark must not pull the rest along."""
    return miss * min(1.0, math.sqrt(most / max(abs(miss), 1e-9)))
