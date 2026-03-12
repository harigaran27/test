from langchain_core.messages import HumanMessage, AIMessage

def build_conversation_history(messages):
    history = []
    for m in messages:
        if isinstance(m, HumanMessage):
            history.append(f"Human: {m.content}")
        elif isinstance(m, AIMessage):
            history.append(f"Assistant: {m.content}")
    return "\\n".join(history)