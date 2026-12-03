# Atom2Jev: Causal Scenario Retrieval via Decision-Model Reranking over Probabilistic Temporal Grounding

[Project Page](https://juyeonghwang.github.io/WorldModelsinPhysicalAI_Nvidia_Neurips26/)

Code for our 1st-place submission to the [AV Causal Scenario Retrieval Challenge](https://huggingface.co/spaces/nvidia/AV-Causal-Scenario-Retrieval-Challenge) (team Alpha Omega, R-Precision 0.445 on the official test leaderboard).

[Yongjun Cho](https://yongjuncho.com/) (Kakao Mobility), Juyeong Hwang (Korea University)

This folder holds exactly the files that went into the submitted Docker image, in the same layout, with the original
comments kept (the submitted copy had them stripped). Model checkpoints are not included.

## Pipeline

```
queries.jsonl ─┐
               ├─ Stage 1  predict.py --skip-videojev          every clip, ~2.5 h
videos  ───────┘   query → formula of atoms (nl2dsl.py)
                   SigLIP2 + optical flow + Cosmos-Embed1 → atom scorer (6 seeds) → P[atom, t]
                   formula evaluated over P → ranking of all clips   ──► /output/predictions.jsonl (written first)
                         │
                         ▼ top 100 per query
                   Stage 2  rerank_sentences.py                remaining time − 40 min
                   VideoJev-4B scores each (query, clip) per 1 s cell, s2 = max over cells
                   top 100 reordered by s2                     ──► replaces the file only if every query finished
```

Entry point: `submission/run_two_stage.py` (set in `submission/submission.yaml`).

## Layout

| Path | What |
|:--|:--|
| `submission/run_two_stage.py` | Entry point. Runs Stage 1, copies its ranking to the output, then runs Stage 2 within the remaining budget |
| `submission/predict.py` | Stage 1 driver: query parsing, feature extraction, atom scorer ensemble, formula ranking, fallbacks |
| `submission/rerank_sentences.py` | Stage 2: VideoJev-4B reranking of each query's top K |
| `submission/siglip_worker.py`, `cosmos_worker.py` | SigLIP2 and Cosmos-Embed1 feature workers, each in its own Python environment |
| `submission/Dockerfile`, `requirements*.txt`, `check_image.py` | Image build and build-time checks |
| `submission/weights/` | Configs and atom lists only; checkpoints (`*.safetensors`, `swa.pt`, `norm.npz`) are not included |
| `src/scene_retrieval/nl2dsl.py` | Rule-based parser: natural-language query → formula |
| `src/scene_retrieval/learned/dsl.py` | Formula parsing and the temporal operators |
| `src/scene_retrieval/learned/train.py`, `ensemble.py` | Atom scorer training and seed ensembling |
| `src/scene_retrieval/learned/features.py`, `flow.py`, `cosmos.py` | Feature extraction |
| `src/scene_retrieval/learned/videojev_*.py` | VideoJev-4B batch scoring |
| `src/scene_retrieval/metrics.py` | R-Precision, MAP, Recall@10 |
| `vendor/VideoJev/` | VideoJev runtime shim (Apache-2.0, see `NOTICE`) |

## Runtime contract

Input: `/input/queries.jsonl` (`{query_id, text}`), `/input/videos.jsonl` (`{video_id, path}`), videos under
`/input/videos/`. Output: `/output/predictions.jsonl` (`{query_id, video_ids}`, up to 100 ids per query).
Runs offline on one A100 80 GB within 6 hours.

Main environment variables (`submission.yaml`): `TOTAL_HOURS` (6), `STAGE1_HOURS` (2.5), `MARGIN_MIN` (40),
`RERANK_K` (100), `MODELS_DIR` (`/opt/models`).

## Note on `submission/README.md`

`submission/README.md` documents `predict.py` on its own, including a fused VideoJev stage. In the final submission
`run_two_stage.py` calls `predict.py` with `--skip-videojev`, so that fused stage does not run. VideoJev is used only
in Stage 2 (`rerank_sentences.py`).

## Citation

```bibtex
@techreport{cho2026atom2jev,
  title       = {Atom2Jev: Causal Scenario Retrieval via Decision-Model Reranking
                 over Probabilistic Temporal Grounding},
  author      = {Cho, Yongjun and Hwang, Juyeong},
  institution = {Kakao Mobility and Korea University},
  note        = {1st place, AV Causal Scenario Retrieval Challenge},
  year        = {2026}
}
```
