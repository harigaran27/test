from fastapi import APIRouter,Response
import csv
import io
import pandas as pd
from langchain_core.messages import HumanMessage, AIMessage,SystemMessage
from app.schemas.request_schemas import ChatRequest,UserSelectionRequest
from datetime import datetime
from app.utils.process_dataframe import rename_and_reorder,dataframe_to_pdf_bytes
from langgraph.types import Interrupt
from langgraph.errors import GraphInterrupt

router = APIRouter()

@router.post("/query")
async def chat(req: ChatRequest):
    from app.main import app_graph
    if app_graph is None:
        return {"error": "Graph not initialized"}

    user_msg = HumanMessage(content=req.message)

    result = await app_graph.ainvoke(
        {
            "messages": [user_msg],
            "user_query": req.message
        },
        config={"configurable": {"thread_id": req.thread_id}}
    )
    # Retrieve latest checkpoint for this thread
    checkpointer = getattr(app_graph, "checkpointer", None)
    checkpoint = await checkpointer.aget(config={"configurable": {"thread_id": req.thread_id}})
    checkpoint_id = checkpoint['id'] if checkpoint else None
    if result.get('is_truncated',False):
        truncated_msg = "Response data truncated for performance. Use 'Export' to view everything."
    else:
        truncated_msg = ""

    if "Sorry!" in result["messages"][-1].content:
        csv_link = ""
        pdf_link = ""
    else:
        csv_link = f"/state/{req.thread_id}/{checkpoint_id}/download-csv"
        pdf_link = f"/state/{req.thread_id}/{checkpoint_id}/download-pdf"

    if result.get('await_user',False):
        return {"response":result["interrupt_payload"],"thread_id":req.thread_id,"checkpoint_id":checkpoint_id}
    return {
        "response": result["messages"][-1].content,
        "truncated_msg":truncated_msg,
        "download_csv": csv_link,
        "download_pdf": pdf_link
    }

@router.get("/state/{thread_id}/{checkpoint_id}/download-csv")
async def download_csv(thread_id: str,checkpoint_id: str):
    from app.main import app_graph

    checkpointer = getattr(app_graph, "checkpointer", None)
    if checkpointer is None:
        return {"error": "No checkpointer configured"}

    # ---------------------------------------------------------
    # 1. Load checkpoint
    # ---------------------------------------------------------
    try:
        checkpoint = await checkpointer.aget(
            config={"configurable": {"thread_id": thread_id,"checkpoint_id":checkpoint_id}}
        )
    except Exception as exc:
        return {"error": f"Failed to read checkpoint: {str(exc)}"}

    if not checkpoint:
        return {"error": "No state found for this thread_id"}

    channel_values = checkpoint.get("channel_values", {})

    # ---------------------------------------------------------
    # 2. Extract only KDK SQL results
    # ---------------------------------------------------------
    sql_results = channel_values.get("sql_results", {})
    rows = sql_results.get("kdk_sql", None)

    if rows is None:
        return {"error": "no data found"}

    if not rows:
        return {"error": "no data found"}
    
    if rows:
        rows = rename_and_reorder(rows)
        rows = rows.to_dict(orient='records')
    # ---------------------------------------------------------
    # 3. Convert rows to CSV
    # ---------------------------------------------------------
    output = io.StringIO()
    writer = csv.writer(output)

    header = list(rows[0].keys())
    writer.writerow(header)

    for row in rows:
        writer.writerow([row.get(col, "") for col in header])

    csv_data = output.getvalue()
    output.close()

    # ---------------------------------------------------------
    # 4. Prepare timestamped filename
    # ---------------------------------------------------------
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")

    filename = f"{timestamp}.csv"

    # ---------------------------------------------------------
    # 5. Return downloadable CSV
    # ---------------------------------------------------------
    return Response(
        content=csv_data,
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )


@router.get("/state/{threadid}/{checkpointid}/download-pdf")
async def download_pdf(threadid: str, checkpointid: str):

    from app.main import app_graph

    checkpointer = getattr(app_graph, "checkpointer", None)
    if checkpointer is None:
        return {"error": "No checkpointer configured"}

    # ---------------------------------------------------------
    # 1. Load checkpoint
    # ---------------------------------------------------------
    try:
        checkpoint = await checkpointer.aget(
            config={"configurable": {"thread_id": threadid, "checkpoint_id": checkpointid}}
        )
    except Exception as exc:
        return {"error": f"Failed to read checkpoint: {str(exc)}"}

    if not checkpoint:
        return {"error": "No state found for this thread_id"}

    channel_values = checkpoint.get("channel_values", {})

    # ---------------------------------------------------------
    # 2. Extract only KDK SQL results
    # ---------------------------------------------------------
    sql_results = channel_values.get("sql_results", {})
    user_query = channel_values.get("user_query", "kodiak result")
    rows = sql_results.get("kdk_sql", None)

    if rows is None or not rows:
        return {"error": "no data found"}

    # Your transformation
    rows = rename_and_reorder(rows)
    df = rows  # This is a Pandas DataFrame per your original code

    if not isinstance(df, pd.DataFrame):
        df = pd.DataFrame(df)

    # ---------------------------------------------------------
    # 3. Convert DataFrame → PDF bytes using your styling logic
    # ---------------------------------------------------------
    pdf_bytes = dataframe_to_pdf_bytes(user_query,df)

    # ---------------------------------------------------------
    # 4. Prepare timestamped filename
    # ---------------------------------------------------------
    timestamp = datetime.now().strftime("%Y%m%d_%HM%S")
    filename = f"{timestamp}.pdf"

    # ---------------------------------------------------------
    # 5. Return PDF download
    # ---------------------------------------------------------
    return Response(
        content=pdf_bytes.read(),
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )


# -----------------------------
# Resolve + Restart Endpoint
# -----------------------------

@router.post("/resolve-and-resume")
async def resolve_and_resume(req: UserSelectionRequest):
    from app.main import app_graph

    user_selection = req.user_selection
    resolved = {}

    checkpointer = getattr(app_graph, "checkpointer", None)
    if checkpointer is None:
        return {"error": "No checkpointer configured"}

    # ---------------------------------------------------------
    # 1. Load checkpoint
    # ---------------------------------------------------------
    try:
        checkpoint = await checkpointer.aget(
            config={"configurable": {"thread_id": req.thread_id}}
        )
    except Exception as exc:
        return {"error": f"Failed to read checkpoint: {str(exc)}"}

    if not checkpoint:
        return {"error": "No state found for this thread_id"}

    state = checkpoint.get("channel_values", {})

    fuzzy = state.get("fuzzy_results", {})

    # ---------------------------------
    # Step 1 — Resolve user selections
    # ---------------------------------
    for key, fuzzy_values in fuzzy.items():
        if key in user_selection:
            selected = user_selection[key]
            # Normalize to list
            resolved[key] = selected if isinstance(selected, list) else [selected]
        else:
            resolved[key] = fuzzy_values
    
    state['from_resolved'] = True

    # Extract user selection flags once
    has_customer = 'customer_name' in user_selection
    has_job = 'job_name' in user_selection

    # Apply cleanup rules
    if not has_customer and has_job:
        resolved.pop('customer_name', None)

    if not has_job and has_customer:
        resolved.pop('job_name', None)



    # Update state
    state["resolved_values"] = resolved
    state["interrupt_payload"] = None
    state["await_user"] = False

    # ---------------------------------
    # Step 2 — Resume the graph
    # ---------------------------------
    result = await app_graph.ainvoke(state,config={"configurable": {"thread_id": req.thread_id}}    
    )

    checkpointer = getattr(app_graph, "checkpointer", None)
    checkpoint = await checkpointer.aget(config={"configurable": {"thread_id": req.thread_id}})
    checkpoint_id = checkpoint['id'] if checkpoint else None

    if result.get('is_truncated',False):
        truncated_msg = "Response data truncated for performance. Use 'Export' to view everything."
    else:
        truncated_msg = ""

    if "Sorry!" in result["messages"][-1].content:
        csv_link = ""
        pdf_link = ""
    else:
        csv_link = f"/state/{req.thread_id}/{checkpoint_id}/download-csv"
        pdf_link = f"/state/{req.thread_id}/{checkpoint_id}/download-pdf"
    return {
        "response": result["messages"][-1].content,
        "truncated_msg":truncated_msg,
        "download_csv": csv_link,
        "download_pdf": pdf_link
    }
