from langgraph.graph import MessagesState
from typing import List, Optional, Dict, Any
from pydantic import BaseModel


class ColumnValuePair(BaseModel):
    column: str
    value: str


class ColumnMapping(BaseModel):
    r12_columns_values_mapping: List[ColumnValuePair]
    kdk_columns_values_mapping: List[ColumnValuePair]


class CustomState(MessagesState):
    user_query: Optional[str] = None
    parsed: Optional[Dict[str, List[Dict[str, Any]]]] = None
    column_mapping: Optional[ColumnMapping] = None
    fuzzy_sql: Optional[Dict[str, str]] = None
    fuzzy_results: Optional[Dict[str, Any]] = None
    resolved_values: Optional[Dict[str, Any]] = None
    await_user: bool = False
    from_resolved: bool = False
    interrupt_payload: Optional[Dict[str, str]] = None
    user_disambiguation: Optional[Dict[str, Any]] = None
    exact_sql: Optional[Dict[str, str]] = None
    sql_results: Optional[Dict[str, List[Dict[str, Any]]]] = None
    r12_results: Optional[List[Dict[str, Any]]] = None
    kdk_results: Optional[List[Dict[str, Any]]] = None
    order_source: Optional[str] = None
    is_truncated: bool = False
    final_answer: Optional[str] = None
