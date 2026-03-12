from langchain_core.messages import HumanMessage, AIMessage,SystemMessage
from app.tools.llm_client import call_llm
from app.utils.extract_json import extract_json
from app.schemas.table_schemas import r12_table_schema, kdk_table_schema
from app.utils.logger import logger

async def query_column_mapper(state):
    if state.get('from_resolved', False) and state.get("resolved_values", {}):
      return state
    parsed = state["parsed"]
    query = state["user_query"]
    logger.info("Extracting column-value mappings")

    prompt = f"""
    user query: {query}
    extracted filters : {parsed}
    Using schemas:
    KDK: {kdk_table_schema}

    1. Map user query against the extracted filters to valid column names.
    2. Always include credit job,sales order column in the mapping

    Return ONLY this JSON structure:
    {{
      "kdk_columns_values_mapping": [{{"column":"mapped column name","value":"mapped value"}}]
    }}
    """
    raw_response = await call_llm(prompt)
    mapping = extract_json(raw_response)
    state["column_mapping"] = mapping
    state["messages"].append(AIMessage(content=f"Column mapping: {mapping}"))
    return state