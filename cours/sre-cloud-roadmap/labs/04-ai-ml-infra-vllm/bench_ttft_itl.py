#!/usr/bin/env python3
"""
Mini benchmark SRE pour mesurer TTFT (Time To First Token) et ITL (Inter-Token Latency)
sur un serveur compatible OpenAI (vLLM).
Usage: python3 bench_ttft_itl.py --url http://localhost:8000/v1/chat/completions --model Qwen/Qwen2.5-7B-Instruct
"""
import argparse
import json
import statistics
import time
import urllib.request


def run_single_request(url: str, model: str, prompt: str) -> tuple[float, list[float]]:
    payload = json.dumps({
        "model": model,
        "messages": [{"role": "user", "content": prompt}],
        "max_tokens": 128,
        "stream": True,
    }).encode("utf-8")

    req = urllib.request.Request(
        url,
        data=payload,
        headers={"Content-Type": "application/json"},
        method="POST",
    )

    t_start = time.perf_counter()
    t_first = None
    t_prev = None
    itls: list[float] = []

    with urllib.request.urlopen(req, timeout=60) as resp:
        for raw_line in resp:
            line = raw_line.decode("utf-8").strip()
            if not line.startswith("data: ") or line == "data: [DONE]":
                continue
            now = time.perf_counter()
            if t_first is None:
                t_first = now - t_start
            elif t_prev is not None:
                itls.append(now - t_prev)
            t_prev = now

    return (t_first or 0.0), itls


def main() -> None:
    parser = argparse.ArgumentParser(description="Benchmark SRE TTFT / ITL pour vLLM")
    parser.add_argument("--url", default="http://localhost:8000/v1/chat/completions")
    parser.add_argument("--model", default="Qwen/Qwen2.5-7B-Instruct")
    parser.add_argument("--runs", type=int, default=5)
    args = parser.parse_args()

    ttfts: list[float] = []
    all_itls: list[float] = []

    for i in range(args.runs):
        ttft, itls = run_single_request(
            args.url,
            args.model,
            "Explique en 5 lignes comment fonctionne PagedAttention dans vLLM.",
        )
        ttfts.append(ttft * 1000)
        all_itls.extend(x * 1000 for x in itls)
        print(f"Run {i+1}: TTFT={ttft*1000:.1f} ms | tokens={len(itls)+1}")

    print("\n--- Résumé SRE ---")
    print(f"TTFT médian : {statistics.median(ttfts):.1f} ms | max : {max(ttfts):.1f} ms")
    if all_itls:
        print(f"ITL médian  : {statistics.median(all_itls):.1f} ms | P95 : {statistics.quantiles(all_itls, n=20)[18]:.1f} ms")


if __name__ == "__main__":
    main()
