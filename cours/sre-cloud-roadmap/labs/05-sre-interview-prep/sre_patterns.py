#!/usr/bin/env python3
"""
Patterns SRE classiques d'entretien :
1. Streaming log parser (mémoire O(1) pour fichiers multi-Go)
2. Client HTTP avec Exponential Backoff + Full Jitter + Timeout
3. Worker pool à concurrence bornée
"""
from collections import Counter
from concurrent.futures import ThreadPoolExecutor, as_completed
import random
import time
from typing import Callable, Iterable, TypeVar

T = TypeVar("T")


def top_error_ips(log_path: str, top_n: int = 5) -> list[tuple[str, int]]:
    """Lit un gros fichier de logs ligne par ligne sans le charger en RAM."""
    counts: Counter[str] = Counter()
    with open(log_path, "r", encoding="utf-8", errors="replace") as fh:
        for line in fh:
            parts = line.split()
            if len(parts) >= 9 and parts[8].startswith("5"):
                counts[parts[0]] += 1
    return counts.most_common(top_n)


def retry_with_full_jitter(
    fn: Callable[[], T],
    max_attempts: int = 5,
    base_delay_s: float = 0.2,
    cap_delay_s: float = 5.0,
) -> T:
    """Exponential Backoff + Full Jitter (AWS Builders' Library pattern)."""
    last_exc: Exception | None = None
    for attempt in range(max_attempts):
        try:
            return fn()
        except Exception as exc:
            last_exc = exc
            if attempt == max_attempts - 1:
                break
            max_sleep = min(cap_delay_s, base_delay_s * (2 ** attempt))
            time.sleep(random.uniform(0.0, max_sleep))
    assert last_exc is not None
    raise last_exc


def check_hosts_bounded(hosts: Iterable[str], probe_fn: Callable[[str], bool], max_workers: int = 20) -> dict[str, bool]:
    """Interroge N hôtes avec concurrence bornée pour ne pas saturer les FD locaux."""
    results: dict[str, bool] = {}
    with ThreadPoolExecutor(max_workers=max_workers) as pool:
        future_map = {pool.submit(probe_fn, h): h for h in hosts}
        for fut in as_completed(future_map):
            host = future_map[fut]
            try:
                results[host] = fut.result()
            except Exception:
                results[host] = False
    return results


if __name__ == "__main__":
    # Démo rapide du worker pool + retry
    sample_hosts = [f"node-{i:02d}.internal" for i in range(1, 11)]
    out = check_hosts_bounded(sample_hosts, lambda h: not h.endswith("07.internal"), max_workers=4)
    print("Health check results:", out)
