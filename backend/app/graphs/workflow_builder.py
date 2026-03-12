from langgraph.graph import StateGraph, START,END
from app.graphs.state import CustomState
from app.agents.query_parser import query_parser
from app.agents.column_mapper import query_column_mapper
from app.agents.fuzzy_sql_builder import fuzzy_sql_builder_agent
from app.agents.exact_sql_builder import exact_sql_builder_agent
from app.agents.final_answer_agent import final_answer_agent
from app.tools.bigquery_executor import bigquery_fuzzy_execute
from app.tools.bigquery_executor import bigquery_exact_execute
from app.agents.source_resolver import order_source_resolver
from app.agents.disambiguation import fuzzy_disambiguation_node


def build_workflow():
    workflow = StateGraph(state_schema=CustomState)
    workflow.add_node("query_parser",query_parser)
    workflow.add_node("query_column_mapper", query_column_mapper)
    workflow.add_node("fuzzy_sql_builder", fuzzy_sql_builder_agent)
    workflow.add_node("bigquery_fuzzy_execute", bigquery_fuzzy_execute)
    workflow.add_node("fuzzy_disambiguation_node",fuzzy_disambiguation_node)
    workflow.add_node("exact_sql_builder", exact_sql_builder_agent)
    workflow.add_node("bigquery_exact_execute",bigquery_exact_execute)
    workflow.add_node("order_source_resolver",order_source_resolver)
    workflow.add_node("final_answer", final_answer_agent)

    workflow.add_edge(START, "query_parser")
    workflow.add_edge("query_parser", "query_column_mapper")
    workflow.add_edge("query_column_mapper", "fuzzy_sql_builder")
    workflow.add_edge("fuzzy_sql_builder", "bigquery_fuzzy_execute")
    workflow.add_edge("bigquery_fuzzy_execute", "fuzzy_disambiguation_node")
    workflow.add_conditional_edges(
    "fuzzy_disambiguation_node",
    lambda state: "WAIT" if state["await_user"] else "CONTINUE",
    {"WAIT": END, "CONTINUE": "exact_sql_builder"})
    workflow.add_edge("exact_sql_builder", "bigquery_exact_execute")
    workflow.add_edge("bigquery_exact_execute","order_source_resolver")
    workflow.add_edge("order_source_resolver", "final_answer")
    workflow.add_edge("final_answer",END)

    return workflow
