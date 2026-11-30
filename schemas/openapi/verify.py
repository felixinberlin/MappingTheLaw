# SPDX-License-Identifier: Apache-2.0
# /// script
# requires-python = ">=3.11"
# dependencies = ["openapi-spec-validator==0.7.2"]
# ///
"""Validate the built JSON OpenAPI contract with an independent validator."""
import json
from pathlib import Path
import sys

from openapi_spec_validator import validate

contract = Path(sys.argv[1]) if len(sys.argv) > 1 else Path("apps/demo/dist/openapi.json")
validate(json.loads(contract.read_text()))
print(f"Independent OpenAPI validator accepted {contract}.")
