#!/bin/sh
cd "$(dirname "$0")" && exec ./node_modules/.bin/ts-node-dev --respawn --transpile-only src/index.ts
