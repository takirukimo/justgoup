#!/usr/bin/env python3
"""Writes models/ibex.json: models/ibex.glb as base64. Some hosts only hand out .glb as a download, so the page loads this copy."""
import base64
import json
from pathlib import Path

models = Path(__file__).resolve().parent.parent / 'models'
(models / 'ibex.json').write_text(json.dumps({'data': base64.b64encode((models / 'ibex.glb').read_bytes()).decode()}))
