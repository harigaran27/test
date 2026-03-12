from pydantic import BaseModel
from typing import Dict, List, Any,Optional

class ChatRequest(BaseModel):
    message: str
    thread_id: str

class UserSelectionRequest(BaseModel):
    thread_id: str
    #checkpoint_id: str
    user_selection: Optional[Dict[str, Any]]
