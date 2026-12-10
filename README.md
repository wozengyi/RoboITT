<div align="center">

# RoboITT · It Takes Two

**Learning from Replayed Robot Failures via Proactive and Reactive Takeovers**

Zengyi Wo · Yukang Cao · Shiyu Zhang · Zeyu Lou · Chengjing Yuan · ZY Cui · Jingkang Yang · Liang Wang · Chenyang Si

[**Project page ↗**](https://wozengyi.github.io/RoboITT/)　·　[**Watch the film**](https://wozengyi.github.io/RoboITT/#film)　·　[**Read the paper**](https://wozengyi.github.io/RoboITT/assets/paper.pdf)

</div>

## One failed rollout, two opportunities to intervene

When a gripper misses a peg, the same trial can teach two skills. Taking over **before the grasp** teaches the robot how to avoid the miss. Taking over **after the miss becomes visible** teaches it how to recover and seat the peg. The figure follows both interventions from the wrist camera through release.

[![Wrist-camera sequence showing the missed grasp, proactive and reactive takeovers, and segments retained for training.](assets/annotated-rollout.webp)](https://wozengyi.github.io/RoboITT/assets/annotated-rollout.pdf)

[Explore the real-robot replays →](https://wozengyi.github.io/RoboITT/#real-robot)

## How RoboITT learns

1. **Locate the error.** Review a failed rollout to identify the first visible sign of failure and an earlier state where a different action could prevent it.
2. **Replay both takeovers.** From each selected state, sample a continuation with the frozen policy or replan from the current robot and object configurations.
3. **Train on the correction.** Mask the replayed prefix, filter ineffective actions, and combine retained corrections with original demonstrations and earlier corrections for the next round.

[View the method diagram →](https://wozengyi.github.io/RoboITT/assets/method-overview.pdf)

## Success across training rounds

| Evaluation | Base policy | Round 1 | Round 2 |
|---|---:|---:|---:|
| RoboTwin 2.0 · Clean | 70.68% | 80.16% | **83.28%** |
| RoboTwin 2.0 · Random | 43.74% | 53.08% | **57.14%** |
| Real-robot peg insertion | 1/20 (5%) | 11/20 (55%) | **17/20 (85%)** |

Simulation scores are equal-weight means across 50 tasks, with 100 trials per task and setting. Each real-robot policy was evaluated on 20 physical trials.

[Full results](https://wozengyi.github.io/RoboITT/#results) · [Citation and BibTeX](https://wozengyi.github.io/RoboITT/#paper)
