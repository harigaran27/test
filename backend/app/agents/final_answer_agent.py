from app.tools.llm_client import call_llm
from app.utils.logger import logger
from app.utils.conversation import build_conversation_history
from langchain_core.messages import HumanMessage, AIMessage,SystemMessage
from app.utils.process_dataframe import rename_and_reorder

async def final_answer_agent(state):
    logger.info("Running Final Answer Agent")

    messages = state["messages"]

    conversation_history = build_conversation_history(messages)

    user_query = state.get("user_query", None)
    order_source = state.get("order_source", None)
    kdk_raw_results = state['sql_results'].get('kdk_sql', [])
    kdk_raw_results = rename_and_reorder(kdk_raw_results)
    kdk_raw_results = kdk_raw_results.to_dict(orient='records')
    kdk_results = state.get("kdk_results", [])

    prompt_1 = f"""
    You are provided with the following information:

    The user asked the following question:
    "{user_query}"

    Conversation history:
    {conversation_history}

    Here is the agent‑detected order source: {order_source}

    Here are the KODIAK Results (if any):
    {kdk_results}

    **Instructions:**
    1. Analyze the above information.
    2. Include all possbile relevant information in your response, except the order line number.
    3. Answer the user's query strictly based on the the above available/given information. DO NOT use any outside knowledge or assumptions.
    4. Ensure your answer is clear, concise, and addresses the user's question directly.
    5. Format your entire response using valid Markdown syntax only (no HTML). Use appropriate Markdown elements such as headers (#,##, etc.), lists, code blocks, display the response in one or more tables (preferred), bold/italic text as needed.
    6. DO NOT INCLUDE the SQL QUERY, ANY PART OF THE QUERY, any of your own assumptions, internal thinking, or explanatory notes in your response.

    Return: the final formatted output for the end user.
    """

    prompt_2 = f"""
    You are provided with the following information:

    The user asked the following question:
    "{user_query}"

    Conversation history:
    {conversation_history}

    Here is the agent‑detected order source: {order_source}

    Here are the KODIAK Results (if any):
    {kdk_raw_results}

    **Instructions:**
    1. Analyze the above information.
    2. Include all possible relevant information in your response.
    3. Answer the user's query strictly based on the the above available/given information. DO NOT use any outside knowledge or assumptions.
    4. Ensure your answer is clear, concise, and addresses the user's question directly.
    5. Format your entire response using valid Markdown syntax only (no HTML). Use appropriate Markdown elements such as headers (#,##, etc.), lists, code blocks, display the response in one or more tables (preferred), bold/italic text as needed.
    6. DO NOT INCLUDE the SQL QUERY, ANY PART OF THE QUERY, any of your own assumptions, internal thinking, or explanatory notes in your response.

    Return: the final formatted output for the end user.
    """
    # your prompt logic unchanged
    if kdk_results:
        print("kdk found")
        final_text = await call_llm(prompt_1)
    elif kdk_raw_results:
        print("kdk raw found")
        final_text = await call_llm(prompt_2)
    else:
        final_text = (
            "Sorry! The requested information is not available. "
            "Please review your query regarding the sales order information."
        )

    state["final_answer"] = final_text
    state["messages"].append(AIMessage(content=f"{final_text}"))
    return state
