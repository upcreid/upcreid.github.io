+++
title = "Gemini 4 Neon: Google showed up late, and it is rock solid"
description = "They were late, but they're here now—and it's rock solid. A look at Google's Gemini 4 Neon across Artificial Analysis, LiveBench, Vals AI, ARC Prize, and agent benchmarks."
slug = "gemini-4-neon"
date = 2026-12-17T18:00:00+01:00
updated = 2026-12-17T18:00:00+01:00
draft = false
aliases = ["/blog/2026/12/17/gemini-4-neon/", "/fr/blog/gemini-4-neon/", "/fr/blog/2026/12/17/gemini-4-neon/"]

[extra]
image = "images/blog/gemini-4-neon-benchmarks.svg"
image_alt = "Benchmark overview of Google Gemini 4 Neon across Artificial Analysis, LiveBench, Vals AI, ARC Prize, and Agent Index."
lead = "They were late, but they're here now—and it's rock solid. Google's Gemini 4 Neon is the mid-tier model that quietly crashed the flagship party."
authors = ["UpCreid"]
[[extra.gallery]]
src = "images/blog/gemini-4-neon-benchmarks.svg"
alt = "Benchmark overview of Google Gemini 4 Neon across Artificial Analysis, LiveBench, Vals AI, ARC Prize, and Agent Index."
caption = "Gemini 4 Neon scores across independent benchmark sites (Artificial Analysis, LiveBench, Vals AI, ARC Prize, LLM Leaderboard)."
+++

They were late, but they're here now—and it's rock solid.

For a long time, the narrative around Google in the coding and agent race was easy to sum up: massive research lab, impressive demos, great long context, yet somehow always half a step behind Anthropic and OpenAI when it came to day-to-day engineering work. With **Gemini 4 Neon** (shipped on November 18, 2026, right in the middle of the Gemini 4 element lineup between the lightweight *Hydrogen* and the heavy-duty *Carbon*), that narrative just fell apart.

Neon isn't even Google's biggest model. It is supposed to be the **mid-tier workhorse**—priced at **$3 per million input tokens** ($0.15 cached) and **$15 per million output tokens**, with a **1-million-token context window** and four configurable thinking levels (*Low*, *Medium*, *High*, *Extra High*). Yet when you look at independent leaderboards across the web, it keeps beating models that cost more and run slower.

## What the independent benchmarks actually say

Anyone can cherry-pick a chart for a launch blog post. What makes Neon hard to ignore is that the numbers hold up across **different independent evaluation sites**—not just Google's own slides.

| Benchmark Site | Evaluation / Index | Gemini 4 Neon Score | Standing / Context |
| --- | --- | --- | --- |
| **Artificial Analysis** (`artificialanalysis.ai`) | Intelligence Index (`xhigh`) | **61** (59.6 at default `high`) | **#3 overall**; edges out Gemini 4 Carbon (60), Claude Opus 5.5 (59), and GPT-6.2 Sol (57) |
| **Artificial Analysis** (`artificialanalysis.ai`) | Coding Agent Index | **58.6** | **#1 overall** for agentic coding workflows |
| **LiveBench v2.0** (`livebench.ai`) | Overall / Data Analysis | **85.3** | Top tier globally (95.6 Browser Use, 94.5 Research, 89.6 Reasoning) |
| **Vals AI** (`vals.ai`) | Vals Index | **69.8% – 70.8%** | **#2–#3 overall**; leads specialized tracks like Vals Legal (~78.4%) and Vals Finance (~68.3%) |
| **ARC Prize** (`arcprize.org`) | ARC-AGI-1 / ARC-AGI-2 | **98.5%** / **93.8%** (`xhigh`) | Frontier-grade abstract reasoning at mid-tier pricing |
| **LLM Leaderboard** (`llmleaderboard.com`) | Agent Index v1.4 Preview | **94.4 / 100** | **#2 out of 34** evaluated models for overall agent capability |
| **Zapier / AA** | AutomationBench-AA | **79.3%** (56.3 strict private) | **#1 overall** for real-world task execution and work automation |
| **LLM Benchmarks** (`llmbenchmarks.io`) | GPQA Diamond | **96.3%** | Doctoral-level STEM reasoning |

That spread is the whole story. You aren't looking at a model that overfitted to one coding harness or one math dataset. It scores at the top on contamination-free reasoning (**LiveBench v2.0**), abstract pattern generalization (**ARC-AGI-2**), real-world enterprise domains (**Vals AI**), and multi-step tool execution (**Artificial Analysis Coding Agent Index**, **Agent Index**, **Zapier AutomationBench**).

## Built for real agent loops, not just one-shot prompts

The most interesting thing about Neon isn't a single trivia score—it's how it behaves inside an actual agent loop.

On **Artificial Analysis's Coding Agent Index**, Neon sits at **#1 (58.6)**, and on **Terminal-Bench (4.0/4.1)** it clocks in around **61.6% – 65.2%**. Even more telling is how well it scales with good tooling: on Google DeepMind's *SWE-sweep* evaluation, Neon goes from 12.8% on a barebones mini-SWE loop up to **39.0%** when paired with multi-agent tooling. It follows long instructions, stays coherent across a 1M-token window, and doesn't fall apart five tool calls deep into a refactor.

For day-to-day work, the **four thinking tiers** (*Low*, *Medium*, *High*, *Extra High*) are a genuine quality-of-life feature. You don't need to burn deep-reasoning latency on a quick shell script or a config diff, and you can crank it up to `xhigh` when you're debugging a gnarly race condition or designing a migration.

## The economics make it dangerous

Performance alone is nice. Performance on the Pareto frontier is what changes habits.

At **$3 / $15 per million tokens**—with a 95% cache discount down to **$0.15 / 1M** for cached inputs—Google reports Neon runs roughly **32% cheaper per task** than Gemini 4 Carbon while matching or beating it on several benchmarks. That puts real pressure on flagship models that charge significantly more for marginal gains.

When your mid-tier model hits **61** on the Artificial Analysis Intelligence Index, **93.8%** on ARC-AGI-2, and **#1** on the Coding Agent Index, "mid-tier" stops being a polite word for "worse". It becomes the default model you leave turned on all day.

## Keep your feet on the ground

No model is magic, and Neon has real quirks worth knowing before you switch everything over:

- **It can be verbose.** Independent evaluators like Artificial Analysis have noted that Neon likes to spend output tokens, especially at higher thinking tiers. Keep an eye on token budgets and don't leave `xhigh` on for trivial prompts.
- **It's still a closed API.** Unlike open-weight options such as DeepSeek Flash 4.1, you can't self-host Neon on your own hardware. Your data still goes to Google's API, and you live with their pricing and terms.
- **Harness quality matters.** Like most modern agentic models, Neon's software engineering performance varies a lot depending on the harness, tools, and prompt discipline around it.

## Verdict

Google took its time finding the right balance between raw intelligence, agentic reliability, and price. For a while it looked like they might stay stuck in third place behind Anthropic and OpenAI for serious developer workflows.

Gemini 4 Neon ends that debate. They were late, they showed up, and what they shipped is seriously solid. If you haven't put Neon in your daily rotation yet—especially for coding agents, long-context analysis, or automation pipelines—it has earned a spot.
