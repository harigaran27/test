from app.utils.logger import logger


R12_TABLE = "`ttc-scm-all-d-a002.order_mgmt_mach.chvac_hgv_customer_order_tracking`"
KDK_TABLE = "`ttc-scm-all-d-a002.order_mgmt_mach.hgv_cskdk_job_status`"

async def fuzzy_sql_builder_agent(state):
    logger.info("Running: fuzzy_sql_builder_agent")
    if state.get('from_resolved', False):
        return state

    mapping = state["column_mapping"]
    sqls = {}


    # Build SQL
    # for item in mapping["r12_columns_values_mapping"]:
    #     col = item["column"]
    #     val = item["value"]

    #     if val:
    #         if col == "sales_order_number":
    #             sqls[f"r12_{col}"] = f"""
    #             SELECT DISTINCT {col}
    #             FROM {R12_TABLE}
    #             WHERE {col} = {val}
    #             """
    #         else:

    #             sqls[f"r12_{col}"] = f"""
    #             SELECT DISTINCT {col}
    #             FROM {R12_TABLE}
    #             WHERE LOWER({col}) LIKE '%{val.lower()}%'
    #             """

    for item in mapping["kdk_columns_values_mapping"]:
        col = item["column"]
        val = item["value"]
        if val:
            sqls[f"{col}"] = f"""
            SELECT DISTINCT {col}
            FROM {KDK_TABLE}
            WHERE LOWER({col}) LIKE '%{val.lower()}%'
            """

    state["fuzzy_sql"] = sqls
    return state