from app.utils.logger import logger
from app.tools.llm_client import call_llm
from app.utils.extract_json import extract_json

async def fuzzy_disambiguation_node(state):
    logger.info("Running: disambigution node")
    if state.get('from_resolved', False) and state.get("resolved_values", {}):
        return state
    query = state['user_query']
    fuzzy = state['fuzzy_results']
    
    # Step 1: classify query
    if "customer" in query and "job" in query:
        match_type = "both"
    elif "customer" in query:
        match_type = "customer"
    elif "job" in query:
        match_type = "job"
    else:
        match_type = "none"

    result = {}

    def add_if_multiple(key):
        values = fuzzy.get(key, [])
        if len(values) > 1:
            result[key] = values

    def add_if_key(key):
        values = fuzzy.get(key, [])
        if values:
            result[key] = values

    # Step 2: apply your selection logic
    if match_type == "both":
        add_if_multiple("customer_name")
        add_if_multiple("job_name")
    elif match_type == "customer":
        add_if_multiple("customer_name")
    elif match_type == "job":
        add_if_multiple("job_name")
    else:
        if 'customer_name' in fuzzy and 'job_name' in fuzzy:
            if fuzzy['job_name'] and fuzzy['customer_name']:
                add_if_key('customer_name')
                add_if_key('job_name')
        add_if_multiple("customer_name")
        add_if_multiple("job_name")

    prompt = f"""
    user query: {query}
    data: {result}

    Check whether the user query matches any value in the provided data object.

    Return ONLY this JSON structure:
    {{
    "match": true or false
    }}
    """
    raw_response = await call_llm(prompt)
    mapped = extract_json(raw_response)

    # ✔ NEW BEHAVIOR: Interrupt ONLY when ambiguous (result is NOT empty)
    if result and mapped['match']:
        questions = []

        # Build human-friendly clarification messages
        if "customer_name" in result:
            options = "\\n".join(f"- {v}" for v in result["customer_name"])
            questions.append(
                f"Multiple customers match your request. Please choose desired:\\n{options}"
            )

        if "job_name" in result:
            options = "\\n".join(f"- {v}" for v in result["job_name"])
            questions.append(
                f"Multiple job names match your request. Please choose desired:\\n{options}"
            )

        # Combine into a single question message
        question_text = "\\n\\n".join(questions)
        state['await_user'] = True
        interrupt_payload={
                "name":"disambiguation_required",
                "question": question_text,
                "options": result,
                "note": "Multiple matches found."
            }
        state['interrupt_payload'] = interrupt_payload

        return state

    state['await_user'] = False
    state['interrupt_payload'] = None

    # If no conflict → continue workflow
    state['resolved_values'] = fuzzy
    return state