---
title: "CPU実験 スーパースカラ OoO プロセッサ（テンプレート）"
summary: "CPU実験で設計・実装した独自ISA向けスーパースカラ Out-of-Order プロセッサのまとめ用テンプレートです。"
category: "Hardware"
period: "2026.09 — 2026.12"
sortDate: 2026-12-20
status: "In Progress"
role: "コア係（Frontend, Decode/Rename, ROB）"
tech: ["SystemVerilog", "FPGA", "Vivado", "OoO CPU"]
# アーキテクチャ図やベンチマーク画像を同じフォルダに置いた場合:
# cover: ./processor_architecture.svg
# coverAlt: "プロセッサのアーキテクチャ全体像"
# gallery:
#   - image: ./floorplan.png
#     caption: "FPGA実装時のフロアプラン"
#   - image: ./raytrace_result.png
#     caption: "実機で出力したレイトレーシング結果"
links:
  - label: "関連記事（準備中）"
    url: "/blog/"
featured: true
draft: true
---

## 概要

BOOM をベースに設計・実装した独自 ISA 向けスーパースカラ Full Out-of-Order プロセッサの概要をまとめます。

## 主な仕様

| 項目 | 仕様 |
| --- | --- |
| 発行幅 (Fetch / Decode / Issue) | 例: 2-wide / 4-wide |
| 実行方式 | Full Out-of-Order |
| 分岐予測器 | 例: TAGE / Gshare + BTB + RAS |
| キャッシュ構成 | 例: L1I / L1D |
| 動作周波数 / 対象FPGA | 例: xxx MHz / Nexys / Alveo 等 |

## 担当モジュール

- **Frontend**: 命令フェッチ、分岐予測、フェッチバッファ
- **Decode / Rename**: 命令デコード、レジスタリネーミング、フリーリスト管理
- **ROB (Reorder Buffer)**: インオーダコミット、分岐予測ミス時のリカバリ

## ベンチマーク結果・振り返り

レイトレーシング実行時間、IPC、リソース使用率（LUT / FF / BRAM / DSP）や、設計上のトレードオフを記載できます。数式（KaTeX）やコードブロック、SVGアーキテクチャ図もそのまま利用できます。
