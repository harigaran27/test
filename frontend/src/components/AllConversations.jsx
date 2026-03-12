import React, { useState, useEffect }  from "react";
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemText from '@mui/material/ListItemText';
import IconButton from '@mui/material/IconButton';
import DeleteIcon from '@mui/icons-material/Delete';
import '../components/AllConversations.css'
import AlertMessage from "./AlertMessage";
import { Divider, Typography } from "@mui/material";
import { getAccessToken } from "../getToken";
const BE_API_URL = import.meta.env.VITE_HGVCOT_BACKEND_API;

export default function AllConversations({ startNewChat, onSuccessDelete, showAllConversations }){
    
    // initiallizing chat messages
    const [chat, setChat] = useState({today: [], last_7_days: [], last_30_days: []});
    // chat headers
    const [chatHeaders, setChatHeaders] = useState([{ attribute: "today", header: "Today"},
    { attribute: "last_7_days", header: "Last 7 Days"},
    { attribute: "last_30_days", header: "Last 30 Days"}]);
    //Alert message components values initialized
    const [openAlert, setAlert] = useState(false);
    const [severity, setSeverity] = useState("");
    const [alertMessage, setAlertMessage] = useState("");
    
    // to fetch all the conversation on load of page
    const fetchAllChat = async () => {
        const token = await getAccessToken();
        try {
            const res = await fetch(BE_API_URL+`/api/v1/conversations`, {
              method: 'GET',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
              },
            });
            const data = await res.json();
            setChat(data);
      } catch (error) {
          console.error('Fetch All Chat API call failed:', error);
      }
    }
    // delete selected conversation
    const deleteConversation = async (id) => {
        try {
            const token = await getAccessToken();
            const res = await fetch(BE_API_URL+`/api/v1/conversations` , {
              method: 'DELETE',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
              },
              body: JSON.stringify({ 
                conversation_ids: [id]
              })
            });
            fetchAllChat();
            setAlertMessage("Conversations Deleted successfully.")
            setSeverity("success")
            setAlert(true);
            onSuccessDelete();
          } catch (error) {
            console.error('Delete Conversation API call failed:', error);
          }
    }
    // click on new chat icon
    const hideAllConversation = () => {
        startNewChat(true)
    }
    // on page load fetch all conversations
    useEffect( () => {
        fetchAllChat();
    }, []);

    return (
        <div className="all-conversation-container">
            <AlertMessage openAlert={openAlert} handleAlertClose={() => setAlert(false)} severity={severity} message={alertMessage} /> 
            {chatHeaders.map((header, ind) => (
                <div className="all-conversations-wrapper" key={ind}>
                    {chat[header.attribute].length >0 && <Typography sx={{ mt: 4, mb: 2, fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, 'Fire Sans', 'Droid Sans', 'Helvetica Neue', sans-serif !important;" }} variant="h6" component="div">
                        {header.header}
                    </Typography>}
                    {chat[header.attribute]?.map((msg, index) => (
                        <List className="font-family-css" key={index}>
                            <ListItem secondaryAction={
                                <IconButton edge="end" aria-label="delete" title="Delete Conversation">
                                    <DeleteIcon onClick={() => deleteConversation(msg.conversation_id)}/>
                                </IconButton>}
                            >
                                <ListItemText primary={msg.first_message} />
                            </ListItem>
                            <Divider />
                        </List>
                    ))}
                </div>
            ))}
        {chat.total_conversations === 0 && <p className="no-chat-wrapper" onClick={hideAllConversation}>No Conversations! <span className="start-chat-wrapper">Start a New Chat</span></p>}
        </div>
    )
}