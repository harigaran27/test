from app.tools.llm_client import call_llm
from app.schemas.table_schemas import r12_table_schema, kdk_table_schema
from app.utils.logger import logger
from app.utils.extract_json import extract_json
from app.utils.conversation import build_conversation_history
from langchain_core.messages import HumanMessage, AIMessage,SystemMessage

async def query_parser(state):
    if state.get('from_resolved', False) and state.get("resolved_values", {}):
        return state
    messages= state['messages']
    conversation_history = build_conversation_history(messages)
    query = state["user_query"]
    logger.info(f"Parsing query: {query}")


    prompt = f"""
    user query: "{query}"
    Conversation History: {conversation_history}
    schema of kdk table: {kdk_table_schema}
    Instructions:
    1. Extract filters from the user query using user query,conversation history and schemas.
    2. When generating filters, always include all of the following columns: customer_name,credit_job,job_name,sales_order.
    3. If the column reference is not mentioned in the query then attempt to match the extracted filter value against these columns:customer_name,credit_job,job_name,sales_order.
    4. Do not match against these columns when the filter value is a date, timestamp.
    5. NOTE: project name is another name for job name.
    Return JSON with structure:
    {{
        "filters": [
            {{"column": "...", "value": "..."}}
        ]
    }}
    """

    raw_response = await call_llm(prompt)
    parsed = extract_json(raw_response)
    state['parsed'] = parsed
    # Add agent result to history

    return state
