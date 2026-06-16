#!/usr/bin/env bash
# =============================================================================
# MUTFAK — Raspberry Pi kiosk-launcher
# Start Chromium fullscreen op het wandscherm, verbergt de cursor en herstart
# bij een crash. Pas URL aan naar waar je de app serveert.
# =============================================================================
set -euo pipefail

URL="${MUTFAK_URL:-http://localhost:4173}"

# Energiebeheer uit: scherm mag niet in slaap.
export DISPLAY=:0
xset s off || true
xset -dpms || true
xset s noblank || true

# Verberg de muiscursor na 0,5s inactiviteit.
unclutter -idle 0.5 -root &

# Wis vorige Chromium-staat zodat "herstel sessie?" nooit verschijnt.
CHROME_PROFILE="$HOME/.config/chromium"
sed -i 's/"exited_cleanly":false/"exited_cleanly":true/' \
  "$CHROME_PROFILE/Default/Preferences" 2>/dev/null || true
sed -i 's/"exit_type":"Crashed"/"exit_type":"Normal"/' \
  "$CHROME_PROFILE/Default/Preferences" 2>/dev/null || true

# Herstart-lus: valt Chromium weg, dan opnieuw starten.
while true; do
  chromium-browser \
    --kiosk "$URL" \
    --noerrdialogs \
    --disable-infobars \
    --disable-session-crashed-bubble \
    --disable-pinch \
    --overscroll-history-navigation=0 \
    --check-for-update-interval=31536000 \
    --autoplay-policy=no-user-gesture-required \
    --touch-events=enabled \
    --start-fullscreen || true
  sleep 3
done
