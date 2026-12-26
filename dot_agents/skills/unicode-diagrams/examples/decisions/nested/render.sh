#!/bin/sh
# Reproduce this example's checked-in diagram using PHART.
set -eu
cd "$(dirname "$0")"
exec phart diagram.dot --labels --bboxes --charset unicode --edge-arrow-style unicode --colors none --whitespace ascii-space --layout layered --edge-anchors ports --shared-ports none --layer-spacing 5 --node-spacing 10
