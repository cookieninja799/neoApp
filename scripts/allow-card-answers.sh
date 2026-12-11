#!/usr/bin/env bash
# Adds allow rules so coordinator panes may answer approval cards with
# `herdr pane send-keys` (locally, and over ssh to the Mac).
# Usage: scripts/allow-card-answers.sh [--dry-run]
set -euo pipefail
cd "$(dirname "$0")/.."
DRY=0
[ "${1:-}" = "--dry-run" ] && DRY=1
DRY=$DRY node - <<'JS'
const fs = require('fs');
const { execSync } = require('child_process');
const f = '.claude/settings.json';
const old = fs.readFileSync(f, 'utf8');
const j = JSON.parse(old);
const rules = [
  'Bash(herdr pane send-keys *)',
  'Bash(ssh macadmin@100.88.49.9 "zsh -lic \'herdr pane send-keys *\'")',
];
j.permissions.allow = j.permissions.allow || [];
for (const r of rules) if (!j.permissions.allow.includes(r)) j.permissions.allow.push(r);
const next = JSON.stringify(j, null, 2) + '\n';
if (next === old) { console.log('already present, nothing to do'); process.exit(0); }
const tmp = '/tmp/settings.new.' + process.pid;
fs.writeFileSync(tmp, next);
try { execSync(`diff -u ${f} ${tmp}`, { stdio: 'inherit' }); } catch (e) {}
fs.unlinkSync(tmp);
if (process.env.DRY === '1') { console.log('dry run: nothing written'); process.exit(0); }
fs.writeFileSync(f, next);
console.log('written ' + f);
JS
