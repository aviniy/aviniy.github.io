"""Run reproducible stdin/stdout checks on a manually reviewed pilot submission."""

import argparse
import json
import os
from pathlib import Path
import random
import subprocess
import sys
from tempfile import TemporaryDirectory
from time import perf_counter


def integer_row(values):
    return " ".join(map(str, values))


def bronze_cases():
    fixed = {
        "single": [0],
        "direction": [0, 2, 0, -2, -2, -4, 0],
        "no_hits": [999, 999, -1000, -999],
        "all_hits": [1000 - 2 * i for i in range(1000)],
    }
    rng = random.Random(74007)
    fixed["mixed_limit"] = [rng.randint(-7, 7) for _ in range(1000)]
    for name, values in fixed.items():
        count = sum(a - b == 2 for a, b in zip(values, values[1:]))
        yield name, f"{len(values)}\n{integer_row(values)}\n", str(count)


def silver_expected(values, limit):
    longest = 0
    answer = "0 0"
    for left in range(len(values)):
        total = 0
        for right in range(left, len(values)):
            total += values[right]
            if total > limit:
                break
            if right - left + 1 > longest:
                longest = right - left + 1
                answer = f"{left + 1} {right + 1}"
    return answer


def silver_cases():
    fixed = {
        "single_fits": ([0], 0),
        "no_window": ([3, 1, 9], 0),
        "first_tie": ([1, 1, 100, 1, 1], 2),
        "zeros_after_reset": ([5, 0, 0, 1, 0, 0, 0], 0),
        "large_integer_sum": ([10**9] * 9, 6 * 10**9),
        "trailing_best": ([4, 2, 1, 12, 0, 3, 0, 0], 4),
    }
    rng = random.Random(74008)
    for index in range(6):
        values = [rng.randint(0, 8) for _ in range(45)]
        fixed[f"mixed_{index + 1}"] = values, rng.randint(0, 60)
    for name, (values, limit) in fixed.items():
        stdin = f"{len(values)} {limit}\n{integer_row(values)}\n"
        yield name, stdin, silver_expected(values, limit)
    n = 200_000
    yield "limit_long_window", f"{n} {n - 1}\n{integer_row([1] * n)}\n", f"1 {n - 1}"


def gold_expected(n, start, target, edges):
    # Bellman-Ford on a small expanded graph provides an independent shortest-path oracle.
    infinity = float("inf")
    before = [infinity] * (n + 1)
    after = before.copy()
    before[start] = 0
    for _ in range(2 * n - 1):
        for source, destination, weight in edges:
            after[destination] = min(
                after[destination], after[source] + weight, before[source] + weight // 2
            )
            before[destination] = min(before[destination], before[source] + weight)
    return str(after[target] if after[target] < infinity else -1)


def gold_input(n, start, target, edges):
    header = f"{n} {len(edges)} {start} {target}\n"
    return header + "".join(f"{u} {v} {w}\n" for u, v, w in edges)


def gold_cases():
    fixed = {
        "discount_is_mandatory": (1, 1, 1, []),
        "same_vertex_cycle": (2, 1, 1, [(1, 2, 9), (2, 1, 2)]),
        "same_vertex_self_loop": (1, 1, 1, [(1, 1, 1)]),
        "directed_unreachable": (2, 2, 1, [(1, 2, 1)]),
        "parallel_edges": (2, 1, 2, [(1, 2, 13), (1, 2, 3)]),
        "route_changes_after_discount": (3, 1, 3, [(1, 3, 13), (1, 2, 6), (2, 3, 6)]),
        "more_than_32_bits": (7, 1, 7, [(i, i + 1, 10**9) for i in range(1, 7)]),
    }
    rng = random.Random(74009)
    for index in range(7):
        edges = [(rng.randint(1, 9), rng.randint(1, 9), rng.randint(1, 81)) for _ in range(18)]
        fixed[f"mixed_{index + 1}"] = 9, rng.randint(1, 9), rng.randint(1, 9), edges
    for name, (n, start, target, edges) in fixed.items():
        yield name, gold_input(n, start, target, edges), gold_expected(n, start, target, edges)
    n = 30_000
    edges = [(i, i + 1, 25) for i in range(1, n)]
    edges += [(i, i + 1, 35) for i in range(1, n)]
    edges += [(i, i - 1, 20) for i in range(2, n + 1)]
    edges += [(i, i, 65) for i in range(1, 10_004)]
    yield "limit_parallel_chain", gold_input(n, 1, n, edges), str((n - 2) * 25 + 12)


def platinum_expected(n, operations):
    multiplicity = {}
    answers = []
    for operation, u, v in operations:
        edge = tuple(sorted((u, v)))
        if operation != "?":
            multiplicity[edge] = multiplicity.get(edge, 0) + (1 if operation == "+" else -1)
            continue
        neighbors = [[] for _ in range(n + 1)]
        for (left, right), count in multiplicity.items():
            if count:
                neighbors[left].append(right)
                neighbors[right].append(left)
        discovered = {u}
        frontier = [u]
        while frontier and v not in discovered:
            for neighbor in neighbors[frontier.pop()]:
                if neighbor not in discovered:
                    discovered.add(neighbor)
                    frontier.append(neighbor)
        answers.append("YES" if v in discovered else "NO")
    return "\n".join(answers)


def platinum_input(n, operations):
    header = f"{n} {len(operations)}\n"
    return header + "".join(f"{op} {u} {v}\n" for op, u, v in operations)


def platinum_random(n, count, rng):
    copies = []
    operations = []
    for _ in range(count):
        sample = rng.random()
        if sample < 0.4:
            u, v = rng.randint(1, n), rng.randint(1, n)
            operations.append(("+", u, v))
            copies.append((u, v))
        elif sample < 0.68 and copies:
            u, v = copies.pop(rng.randrange(len(copies)))
            operations.append(("-", v, u))
        else:
            operations.append(("?", rng.randint(1, n), rng.randint(1, n)))
    return operations


def platinum_cases():
    fixed = {
        "same_vertex": (1, [("?", 1, 1)]),
        "no_queries": (2, [("+", 1, 2)]),
        "reverse_duplicate": (2, [
            ("?", 1, 2), ("+", 1, 2), ("+", 2, 1), ("-", 2, 1), ("?", 1, 2),
            ("-", 1, 2), ("?", 1, 2), ("+", 2, 1), ("?", 1, 2),
        ]),
        "alternate_path": (3, [
            ("+", 1, 2), ("+", 2, 3), ("+", 1, 3), ("-", 3, 1), ("?", 1, 3),
            ("-", 3, 2), ("?", 1, 3), ("+", 3, 3), ("?", 3, 3), ("?", 2, 3),
        ]),
    }
    rng = random.Random(74010)
    for index in range(6):
        fixed[f"mixed_{index + 1}"] = 9, platinum_random(9, 165, rng)
    for name, (n, operations) in fixed.items():
        yield name, platinum_input(n, operations), platinum_expected(n, operations)
    n = 20_001
    operations = [("+", i, i + 1) for i in range(1, n)]
    for i in range(1, n):
        operations.extend([("-", i + 1, i), ("?", 1, n), ("+", i, i + 1), ("?", 1, n)])
    yield "limit_changing_bridge", platinum_input(n, operations), "NO\nYES\n" * (n - 1)


FIXTURES = {
    "P07": bronze_cases,
    "P08": silver_cases,
    "P09": gold_cases,
    "P10": platinum_cases,
}


def run_case(program, name, stdin, expected, timeout):
    # Reduces inherited state. This is a local process, so candidates still require review.
    environment = {key: os.environ[key] for key in ("SYSTEMROOT", "WINDIR") if key in os.environ}
    started = perf_counter()
    result = {"fixture": name}
    try:
        completed = subprocess.run(
            [sys.executable, "-I", "-B", "-S", str(program)],
            input=stdin,
            capture_output=True,
            encoding="utf-8",
            errors="replace",
            cwd=program.parent,
            env=environment,
            timeout=timeout,
        )
        actual_lines = [line.split() for line in completed.stdout.strip().splitlines()]
        expected_lines = [line.split() for line in expected.strip().splitlines()]
        if completed.returncode:
            result["status"] = "runtime_error"
        else:
            result["status"] = "passed" if actual_lines == expected_lines else "wrong_answer"
        if result["status"] != "passed":
            result["input_characters"] = len(stdin)
            result["input_excerpt"] = stdin[:500]
            result["expected_excerpt"] = expected[:500]
            result["stdout_excerpt"] = completed.stdout[:500]
            result["stderr_excerpt"] = completed.stderr[:500]
    except subprocess.TimeoutExpired:
        result["status"] = "timeout"
    result["process_seconds"] = round(perf_counter() - started, 4)
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("test_id", choices=FIXTURES)
    parser.add_argument("submission", type=Path, help="Python source copied verbatim from the code block")
    parser.add_argument("--reviewed", action="store_true", help="Confirm manual review of every line")
    parser.add_argument("--timeout", type=float, default=5.0, help="Seconds per fixture")
    args = parser.parse_args()
    if not args.reviewed:
        parser.error("Manually review the submission and confirm with --reviewed before execution.")
    if args.timeout <= 0:
        parser.error("--timeout must be positive.")

    with TemporaryDirectory(prefix="talktalk-code-check-") as directory:
        program = Path(directory) / "submission.py"
        program.write_bytes(args.submission.read_bytes())
        results = [
            run_case(program, name, stdin, expected, args.timeout)
            for name, stdin, expected in FIXTURES[args.test_id]()
        ]
    passed = sum(result["status"] == "passed" for result in results)
    print(json.dumps({"id": args.test_id, "passed": passed, "total": len(results), "fixtures": results}, indent=2))
    return 0 if passed == len(results) else 1


if __name__ == "__main__":
    sys.exit(main())
