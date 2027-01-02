# Lab 04 — Infra IA / ML : vLLM, MIG, Prometheus & KEDA

Correspond au **Chapitre 4** du cours.

## Contenu
- `vllm-k8s-keda.yaml` : Déploiement Kubernetes `vLLM` (avec `--enable-prefix-caching`, `--gpu-memory-utilization 0.85`, `/dev/shm`), `ServiceMonitor` Prometheus et `ScaledObject` **KEDA** basé sur `vllm:num_requests_waiting`.
- `bench_ttft_itl.py` : Script Python zéro dépendance externe mesurant **TTFT** et **ITL** en streaming SSE.

## Test rapide sur 1 GPU (~1 $/h à détruire après 1h)
```bash
# Sur une instance GPU (ex. AWS g5.xlarge avec Docker + NVIDIA Container Toolkit) :
docker run --gpus all -p 8000:8000 vllm/vllm-openai:latest \
  --model Qwen/Qwen2.5-7B-Instruct \
  --gpu-memory-utilization 0.85 \
  --enable-prefix-caching

# Dans un autre terminal :
python3 bench_ttft_itl.py --url http://localhost:8000/v1/chat/completions --model Qwen/Qwen2.5-7B-Instruct

# Inspecter les métriques Prometheus natives :
curl -s http://localhost:8000/metrics | grep -E "time_to_first_token|inter_token_latency|kv_cache_usage|num_requests_waiting"
```
