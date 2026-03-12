from app.utils.logger import logger
import pandas as pd
import numpy as np
from langchain_core.messages import HumanMessage, AIMessage,SystemMessage
from app.utils.process_dataframe import rename_and_reorder

limit = 50
def serialize_cell(x):
    if hasattr(x, 'isoformat'):
        return x.isoformat()
    elif isinstance(x, np.datetime64):
        return x.astype(str)
    elif isinstance(x, np.ndarray):
        return str(x)
    else:
            return x

async def order_source_resolver(state):
    results = state["sql_results"]

    #r12_found = any("r12" in key and rows for key, rows in results.items())
    r12_found = False
    kdk_found = any("kdk" in key and rows for key, rows in results.items())

    status = None
    r12_results = {}
    kdk_results = {}
    if r12_found:
        status = "R12"
        df = pd.DataFrame(results['r12_sql'])
        r12_results = df.to_dict(orient='records')

    if kdk_found:
        status = "KODIAK"
        df_final = rename_and_reorder(results['kdk_sql'])            
        if len(df_final) > limit:
            df_final = df_final.head(limit)
            state['is_truncated'] = True   
        kdk_results = df_final.to_dict(orient='records')
        state['kdk_results'] = kdk_results
        state['order_source'] = status
        state["messages"].append(AIMessage(content=f"kodiak sql results for the user query: {kdk_results}"))
        state["messages"].append(AIMessage(content=f"order data source : {status}"))


    if r12_found and kdk_found:
        status = "BOTH"
    logger.info(f"Order source resolved: {status}")

    return state
