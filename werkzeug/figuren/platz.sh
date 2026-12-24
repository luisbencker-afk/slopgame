#!/bin/bash
# Lässt höchstens zwei schwere Rechnungen gleichzeitig laufen: ./platz.sh <Befehl …>
while :; do for i in 1 2; do exec 9>"/tmp/figuren-platz-$i"; if flock -n 9; then "$@"; exit $?; fi; done; sleep 2; done
