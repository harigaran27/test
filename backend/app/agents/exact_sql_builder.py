from app.utils.logger import logger
from app.schemas.table_schemas import r12_table_name, kdk_table_name
from app.tools.llm_client import call_llm
from app.schemas.table_schemas import r12_table_schema, kdk_table_schema
from app.utils.extract_json import extract_json
from app.utils.conversation import  build_conversation_history
from langchain_core.messages import HumanMessage, AIMessage,SystemMessage

async def exact_sql_builder_agent(state):
   logger.info("Building final EXACT SQL")
   messages = state['messages']
   if state.get('from_resolved', False) and state.get("resolved_values", {}):

      kdk_filter = state.get("resolved_values")
      state['from_resolved'] = False
      state['resolved_values'] = {}
   else:
      kdk_filter = state.get("fuzzy_results", {})

   print(state.get("resolved_values"))
   print(state.get("fuzzy_results"))

   user_query = state.get("user_query", "")
   
    
   kdk_filters = {
        key: value for key, value in kdk_filter.items()
      #   if key.startswith('kdk') and value
   }

   logger.info(f"Final resolved map: {kdk_filters}")

   # split r12/kdk
   # r12_info, kdk_info = {}, {}
   # for key, value in filtered_data.items():
   #  (r12_info if key.startswith("r12") else kdk_info)[key] = value

   conversation_history = build_conversation_history(messages)

   kdk_prompt = f"""
   You are an expert SQL generator. Build the final EXACT BigQuery SQL queries
   using:

   1. User query:
      "{user_query}"

   2. Conversation History:
      {conversation_history}

   3. exact filter values for kdk columns:
      {kdk_filters}

   4. KDK table name is `{kdk_table_name}` and KDK table schema:
      {kdk_table_schema}

   ------------------------------
   RULES FOR SQL GENERATION
   ------------------------------
1.  Always you must include all columns information from the table schema in the sql query.
2. **Generate a BIG QUERY SQL:** Create a syntactically correct BIG QUERY SQL statement for the above table, strictly using only columns from the given schema.
   - YOU MUST INCLUDE ALL Column Information in the generated BIG QUERY SQL. e.g if query asks for count, do not just count, instead include all other column informations as well
   - If it is not possible to generate a correct SQL statement based on the user query,conversation history,filter values and the schema then return null.
   - DO NOT USE 'OR' Operator for multiple column filters. Use only 'AND' Operator for multiple column filters in where clause.
   - If SQL generation is possible, provide only the generated SQL in your response.
   - Handle aggregates, grouping, and sorting as implied by the query.
   - avoid duplicate columns while selection and grouping
   - For date-related shipment/order filter use this column like DATE(entered_date) for filtering the most recent order, for year filter use like EXTRACT(YEAR FROM entered_date).
   - STRING, DATE, TIMESTAMP values MUST be wrapped in single quotes.
   - FLOAT and numeric values MUST NOT be wrapped in quotes.
   - If no columns apply to a table, return null for that SQL.
   - DO NOT GENERATE A SQL STATEMENT THAT READS ENTIRE TABLE.

   ------------------------------
   OUTPUT FORMAT (STRICT JSON)
   ------------------------------

   {{
       "kdk_sql": "... or null"
   }}

   Return ONLY valid JSON.
   """
   # ---------- Build SQL ----------
   kdk_output = {}

   kdk_raw = await call_llm(f"{kdk_prompt}")
   kdk_output = extract_json(kdk_raw)
   state['exact_sql'] = kdk_output
   state["messages"].append(AIMessage(content=f"exact sql for user query: {kdk_output}"))

   return state