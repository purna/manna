#!/bin/zsh
set -u
D="/Users/nigelmorris/Projects/__Mana/v10/playtest/reports/1.0-candidate"
if ! (set -o noclobber; echo started > "$D/soak-postfix-started.flag") 2>/dev/null; then /bin/launchctl remove com.manna.v10.rc-soak.postfix.20261226 2>/dev/null || true; exit 0; fi
cd /Users/nigelmorris/Projects/__Mana
export PLAYWRIGHT_PATH=/Users/nigelmorris/node_modules/playwright
export SOAK_BROWSER=chromium SOAK_SECONDS=1500
export SOAK_REPORT="$D/active-soak-25min-postfix.json"
export DEBUG=pw:browser
/usr/bin/caffeinate -i /usr/local/bin/node v10/tests/active-play-soak.cjs >"$D/active-soak-postfix-process.txt" 2>&1
status=$?
printf '%s exit=%s\n' "$(date -u +%FT%TZ)" "$status" > "$D/soak-postfix-finished.flag"
/bin/launchctl remove com.manna.v10.rc-soak.postfix.20261226 2>/dev/null || true
exit "$status"
