from app.utils.retry import retryable
from app.utils.logger import logger
from google.cloud import bigquery
from google.oauth2.service_account import Credentials
from langchain_core.messages import  AIMessage
import os,json
import pandas as pd
import asyncio
from dotenv import load_dotenv
load_dotenv()

creds_json = os.getenv("GOOGLE_APPLICATION_CREDENTIALS")
credentials = Credentials.from_service_account_info(json.loads(creds_json))
client = bigquery.Client(credentials=credentials,project="ttc-scm-all-d-a002")


# @retryable()
# async def bigquery_fuzzy_execute(state):
#     results = {}
#     for key, sql in state["fuzzy_sql"].items():
#         logger.info(f"Running fuzzy SQL: {sql}")
#         if 'kdk' in key:
#             try:
#                 rows = list(client.query(sql).result())
#                 results[key] = [row[0] for row in rows]
#             except:
#                 results[key] = []
#     state["fuzzy_results"] = results
#     state["messages"].append(AIMessage(content=f"fuzzy sql results to collect the exact filter values for column: {results}"))
#     return state

@retryable()
async def bigquery_fuzzy_execute(state):
    logger.info("Running: fuzzy_sql_builder_agent")
    if state.get('from_resolved',False):
        return state
    sql_items = [
        (key, sql) for key, sql in state["fuzzy_sql"].items()
    ]
        # if 'kdk' in key]

    async def run_query(key, sql):
        logger.info(f"Running fuzzy SQL concurrently: {sql}")
        try:
            # Run BigQuery synchronous client call in a thread
            rows = await asyncio.to_thread(lambda: list(client.query(sql).result()))
            return key, [row[0] for row in rows]
        except Exception as e:
            logger.error(f"Error running SQL for {key}: {e}")
            return key, []

    # Schedule all queries concurrently
    tasks = [run_query(key, sql) for key, sql in sql_items]

    # Wait for all to complete
    results_list = await asyncio.gather(*tasks)

    # Convert list of tuples into a dictionary
    results = {key: result for key, result in results_list}

    # Store results back in state
    state["fuzzy_results"] = results
    state["messages"].append(
        AIMessage(content=f"fuzzy sql results to collect the exact filter values for column: {results}")
    )
    return state

@retryable()
async def bigquery_exact_execute(state):
    sqls = state["exact_sql"]
    results = {}

    for name, sql in sqls.items():
        logger.info(f"Running exact SQL: {sql}")
        if 'kdk' in name:
            try:
                rows = list(client.query(sql).result())
                results[name] = [dict(row) for row in rows]
            except:
                results[name] = []            
    state["sql_results"] = results
    return state
