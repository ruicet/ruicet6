#!/usr/bin/env python3
"""
Izhevsk Educational Institutions Map
Minimalist SaaS-style map of universities and colleges in Izhevsk.
Ready for Render deployment.
"""

import json
import os
from pathlib import Path
from typing import Any, Dict, List, Optional

from flask import Flask, jsonify, render_template, request, abort

app = Flask(__name__)

# ---------------------------------------------------------------------------
# Data loading
# ---------------------------------------------------------------------------

DATA_PATH = Path(__file__).parent / "data" / "institutions.json"


def load_institutions() -> List[Dict[str, Any]]:
    """Load institutions from JSON. Returns empty list on any error."""
    try:
        with open(DATA_PATH, encoding="utf-8") as f:
            data = json.load(f)
        if not isinstance(data, list):
            return []
        return data
    except (OSError, json.JSONDecodeError, TypeError):
        return []


INSTITUTIONS: List[Dict[str, Any]] = load_institutions()


# ---------------------------------------------------------------------------
# Validation helpers
# ---------------------------------------------------------------------------

def validate_id(raw: Any) -> Optional[int]:
    """Validate institution id. Returns int or None."""
    if raw is None:
        return None
    try:
        value = int(raw)
        if value < 1:
            return None
        return value
    except (TypeError, ValueError):
        return None


def find_by_id(inst_id: int) -> Optional[Dict[str, Any]]:
    for inst in INSTITUTIONS:
        if inst.get("id") == inst_id:
            return inst
    return None


# ---------------------------------------------------------------------------
# Routes – pages
# ---------------------------------------------------------------------------

@app.route("/")
def index():
    """Main map page."""
    return render_template("index.html", institutions=INSTITUTIONS)


# ---------------------------------------------------------------------------
# Routes – API
# ---------------------------------------------------------------------------

@app.route("/api/institutions", methods=["GET"])
def api_list():
    """
    Return all institutions.
    Query params:
      - type: optional filter (university|college)
      - q: optional search string (name or specialty)
    """
    type_filter = request.args.get("type")
    query = request.args.get("q", "").strip().lower()

    if type_filter is not None and type_filter not in ("university", "college"):
        return jsonify({
            "error": "Invalid type. Allowed values: university, college"
        }), 400

    result = INSTITUTIONS

    if type_filter:
        result = [i for i in result if i.get("type") == type_filter]

    if query:
        filtered = []
        for inst in result:
            name_match = query in (inst.get("name") or "").lower()
            specs = inst.get("specialties") or []
            spec_match = any(query in s.lower() for s in specs)
            if name_match or spec_match:
                filtered.append(inst)
        result = filtered

    return jsonify({
        "count": len(result),
        "items": result
    })


@app.route("/api/institutions/<inst_id>", methods=["GET"])
def api_detail(inst_id: str):
    """Return one institution by id."""
    parsed = validate_id(inst_id)
    if parsed is None:
        return jsonify({
            "error": "Invalid id. Must be a positive integer."
        }), 400

    inst = find_by_id(parsed)
    if inst is None:
        return jsonify({
            "error": f"Institution with id={parsed} not found."
        }), 404

    return jsonify(inst)


@app.route("/api/health", methods=["GET"])
def health():
    """Health-check endpoint for Render."""
    return jsonify({
        "status": "ok",
        "institutions_loaded": len(INSTITUTIONS)
    })


@app.route("/healthz", methods=["GET"])
def healthz():
    """Render internal health check."""
    return "ok", 200


# ---------------------------------------------------------------------------
# Error handlers
# ---------------------------------------------------------------------------

@app.errorhandler(404)
def not_found(e):
    if request.path.startswith("/api/"):
        return jsonify({"error": "Not found"}), 404
    return render_template("index.html", institutions=INSTITUTIONS), 404


@app.errorhandler(405)
def method_not_allowed(e):
    return jsonify({"error": "Method not allowed"}), 405


@app.errorhandler(500)
def internal_error(e):
    return jsonify({"error": "Internal server error"}), 500


# ---------------------------------------------------------------------------
# Entry point
# ---------------------------------------------------------------------------

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    app.run(host="0.0.0.0", port=port, debug=False)
