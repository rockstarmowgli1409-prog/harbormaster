# Harbormaster

Live desk: https://harbormaster-xi.vercel.app

A working sample of a container-terminal desk. The same frozen facts drive three interview benches: retrieval you can measure, a crew that survives a failed worker, and a browser agent that cannot cite a number it did not read.

This is not a claim that a terminal runs it.

## What is measured

Ranking is local TF–IDF and BM25. On the 12-question gold set in the app:

| Mode | Hit@1 |
| --- | --- |
| Raw body | 58% |
| Section context + reranker | 100% |

The model only writes sentences from passages it is given. It does not choose the ranking. The crew is a planner, parallel workers, and a judge. One worker can time out, retry, and still be checked. The portal is an in-app site, not the public internet. A finish is rejected if the answer uses a number or a yard row the agent did not read.

Do not describe this as LangGraph, neural embeddings, or a browser agent on the live web. Those are not what the code does.

## Run it

```bash
npm install
npm run dev
```

The desk is at `http://127.0.0.1:8080`.

`XAI_API_KEY` is optional and server-only. Without it, the three benches still run. With it, three buttons can ask Grok to write a cited answer, a radio memo, or the next portal click. Never commit the key.

## Stack

TypeScript, React, TanStack Start, Tailwind CSS. Built as a portfolio sample by Mohan Selvarajan.
