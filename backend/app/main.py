from fastapi import FastAPI, Depends
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager

import asyncio
from langgraph.checkpoint.sqlite.aio import AsyncSqliteSaver
from langgraph_checkpoint_cosmosdb import CosmosDBSaver
import os
from app.api.v1.chat_router import router as chat_router
from app.api.v1.health_router import router as health_router
from app.graphs.workflow_builder import build_workflow
from dotenv import load_dotenv
load_dotenv()

COSMOS_DB = os.getenv("COSMOS_DB")
COSMOS_CONTAINER = os.getenv("COSMOS_CONTAINER")
COSMOS_KEY = os.getenv("COSMOS_KEY")
COSMOS_ENDPOINT = os.getenv("COSMOS_ENDPOINT")


# Global references
app_graph = None
saver = None


@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Application lifespan manager
    Handles:
    - Creating AsyncSqliteSaver
    - Initializing LangGraph workflow with checkpointing
    - Clean shutdown behavior (leaving saver open intentionally)
    """

    global saver, app_graph

    print("⏳ Initializing application...")

    # Setup Sqlite Saver
    _saver = AsyncSqliteSaver.from_conn_string("conversations.db")
    saver = await _saver.__aenter__()

    # setup cosmos checkpoint saver
    # _saver = CosmosDBSaver(
    # database_name=COSMOS_DB,
    # container_name=COSMOS_CONTAINER
    # )

    # Build and compile workflow with checkpointer
    workflow = build_workflow()
    app_graph = workflow.compile(checkpointer=saver)

    print("✔ Startup complete — graph initialized")

    # --- Enter Lifespan ---
    yield

    # --- Exit Lifespan ---
    # NOTE: We intentionally DO NOT call saver.__aexit__()
    print("Shutting down app — saver left open deliberately.")


# FastAPI App Initialization
app = FastAPI(
    title="customer order tracking agent api",
    version="1.0.0",
    lifespan=lifespan  
)

app.add_middleware(
    CORSMiddleware, allow_origins=["*"], allow_credentials=True,
    allow_methods=["*"], allow_headers=["*"],
)
# Expose global app_graph for agents/endpoints
__all__ = ["app", "app_graph"]
# Routers
app.include_router(chat_router, prefix="/api/v1")
app.include_router(health_router, prefix="/api/v1")


