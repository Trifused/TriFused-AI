# Vibe2A GitHub Action

Automatically grade your live preview or production URL on every pull request or deployment using [Vibe2A by TriFused](https://vibe2a.com).

## Features

- Grades SEO, Security, Performance, Structure, and AI Readiness via `POST /api/v1/grade`
- Posts a concise Markdown scorecard comment on pull requests and **updates the existing comment** on re-runs (no PR spam)
- Writes full scorecard output to GitHub Actions Step Summary
- Optional `fail-under` threshold to gate merges or deployments when a score drops

## Quick Start

Copy `example-workflow.yml` to `.github/workflows/vibe2a.yml`:

```yaml
name: Vibe2A Website Grade

on:
  pull_request:
  workflow_dispatch:

permissions:
  contents: read
  pull-requests: write

jobs:
  vibe2a-grade:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - name: Grade live URL with Vibe2A
        uses: ./.github/actions/vibe2a
        with:
          url: "https://yourdomain.com"
          fail-under: "80"
          api-key: ${{ secrets.VIBE2A_API_KEY }}
```

## Inputs

| Input | Required | Default | Description |
| --- | --- | --- | --- |
| `url` | Yes | — | Public HTTP/HTTPS URL to grade |
| `fail-under` | No | `""` | Minimum overall score (0–100) to pass |
| `api-key` | No | `""` | Optional Vibe2A/TriFused API key for higher limits |
| `api-url` | No | `https://vibe2a.com` | Override Vibe2A API base URL |
| `refresh` | No | `false` | Bypass the 10-minute result cache |
| `comment-on-pr` | No | `true` | Post or update PR scorecard comment |
| `github-token` | No | `${{ github.token }}` | Token used for PR commenting |

## Outputs

- `score` — Overall score (`0–100`)
- `grade` — Letter grade (`A`–`F`)
- `report-url` — Shareable Vibe2A report URL
- `passed` — `true` or `false`
