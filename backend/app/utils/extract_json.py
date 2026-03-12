import re
import json
# ---------------------------
# Helper for extracting JSON
# ---------------------------
def extract_json(response):
    match = re.search(r'{(.*)}', response, re.DOTALL)
    print(response)
    if not match:
        return {}
    json_string = f"{{{match.group(1)}}}"
    return json.loads(json_string)