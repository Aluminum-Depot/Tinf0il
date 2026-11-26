#!/bin/bash
set -euo pipefail

APP_ORIGIN='https://tinf0il-111676177226.herokuapp.com'
WORK_DIR="$HOME/Downloads/tinf0il-fire-tv"
mkdir -p "$WORK_DIR"
cd "$WORK_DIR"

echo 'Connect this Mac and the Firestick to the same Wi-Fi.'
echo 'On Firestick: Settings > My Fire TV > Developer Options > ADB Debugging: On.'
echo 'Find its IP under My Fire TV > About > Network.'
read -r -p 'Firestick IP address: ' FIRE_TV_IP
if [[ ! "$FIRE_TV_IP" =~ ^[0-9]{1,3}(\.[0-9]{1,3}){3}$ ]]; then
  echo 'Enter an IPv4 address, for example 192.168.1.50.' >&2
  exit 1
fi

if command -v adb >/dev/null 2>&1; then
  ADB="$(command -v adb)"
else
  if [[ ! -x "$WORK_DIR/platform-tools/adb" ]]; then
    echo 'Downloading Android Platform Tools from Google...'
    curl --fail --location --retry 2 --output platform-tools.zip \
      'https://dl.google.com/android/repository/platform-tools-latest-darwin.zip'
    ditto -x -k platform-tools.zip "$WORK_DIR"
  fi
  ADB="$WORK_DIR/platform-tools/adb"
fi

curl --fail --location --retry 2 --output tinf0il-tv.apk "$APP_ORIGIN/downloads/tinf0il-tv.apk"
"$ADB" connect "$FIRE_TV_IP:5555"
echo 'Accept the debugging prompt on the Firestick, then press Return here.'
read -r
"$ADB" -s "$FIRE_TV_IP:5555" get-state
"$ADB" -s "$FIRE_TV_IP:5555" install -r tinf0il-tv.apk
"$ADB" -s "$FIRE_TV_IP:5555" shell am force-stop tv.tinf0il.app
"$ADB" -s "$FIRE_TV_IP:5555" shell am start -n tv.tinf0il.app/.MainActivity
echo 'tinf0il TV is installed and open. Select Sports and your event.'
