import React, {useEffect, useState, forwardRef, useImperativeHandle} from "react";
import { 
    Typography, Box, List, ListItem, ListItemText, Divider, ListItemButton, Checkbox, Button, DialogContent, DialogActions  }  from "@mui/material";
import SearchIcon from '@mui/icons-material/Search';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import '../components/Sidebar.css';
import DialogComponent from "./DialogComponent";
import { Paper, InputBase } from "@mui/material";
import AlertMessage from "./AlertMessage";
import AddCommentIcon from '@mui/icons-material/AddComment';
import { getAccessToken } from "../getToken";
import { Accordion, AccordionSummary, AccordionDetails} from "@mui/material";
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
const BE_API_URL = import.meta.env.VITE_HGVCOT_BACKEND_API;
const Sidebar = forwardRef(({onSelectChat, startNewChat, showAllConversations }, ref) => {
    useImperativeHandle(ref, () => ({
        fetchChatHistory,
    }))
    
    //Accordian values
    const [expanded, setExpanded]= useState([]);

    const handleChange = (panelId) => (event, isExpanded) => {
        setExpanded((prev) => isExpanded ? [...prev, panelId] : prev.filter((id) => id !== panelId))
    }

    //Alert message values
    const [openAlert, setAlert] = useState(false);
    const [severity, setSeverity] = useState("");
    const [alertMessage, setAlertMessage] = useState("");
    const handleAlertClose = () => {
        setAlert(false);
    };

    //click on all conversations
    const setShowAllConversations = () => {
        showAllConversations(true);
    }

    // to start new chat
    const setNewChat = () => {
        startNewChat(true)
    }

    // ------------------- Search Conversation Code Start ----------------------
    const [open, setOpen] = useState(false);
    const handleOpenSearch = () => setOpen(true);
    const handleSearchClose = () => {
        setSearch("");
        setSearchResult(null);
        setSearchLoading(false);
        setOpen(false);
    }
    const [search, setSearch] = useState("");
    const [searchResult, setSearchResult] = useState(null);
    const [searchLoading, setSearchLoading] = useState(false);
    //debounce delay
    useEffect(() => {
        if (!search){
            setSearchResult(null);
            return;
        }
        const delayDebounce = setTimeout(() => {
            // setSearchResult("Data Found")
            fetchSearchData(search);
        }, 500);
        return () => clearTimeout(delayDebounce);
    }, [search]);

    const fetchSearchData = async (query) => {
        setSearchLoading(true)
        setSearchResult(null)
        try {
            const token = await getAccessToken(); 
            const res = await fetch(BE_API_URL+`/api/v1/conversations/search`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
              },
              body: JSON.stringify({ 
                    "search_query": query,
                    "days": 30
              }),
            });
      
            const data = await res.json();
            setSearchResult(data.conversations); 
          } catch (error) {
            console.error('Search All conversations for Search API call failed:', error);
          }
        
        setSearchLoading(false);
    }

    const showSearchOldChat = (result) => {
        onSelectChat(result)
        setSearch("");
        setSearchResult(null);
        setSearchLoading(false);
        setOpen(false);
    }
// ------------------- Search Conversation Code End----------------------

// ------------------- Fetch Conversation Code Start ----------------------
    const [chatHistory, setChatHistory] = useState({last_7_days: [], last_30_days: [], today: [],total_conversations: 0});
    const [chatHistoryHeader, setChatHistoryHeaders] = useState([{attribute: "today", title: "Today"}, {attribute: "last_7_days", title: "Last 7 Days"}])
    const fetchChatHistory = async() => {
        try {
            const token = await getAccessToken(); 
            const res = await fetch(BE_API_URL+`/api/v1/conversations?days=7`, {
                // const res = await fetch('/chatHistory.json', {
                method: 'GET',
                headers: {
                  'Content-Type': 'application/json',
                  'Authorization': `Bearer ${token}`
                },
              });
              const data = await res.json();
              setChatHistory(data);
        } catch (error) {
            console.error('Chat History conversation API call failed:', error);
        }
    };
    useEffect(() => {
        fetchChatHistory();
    }, []);
    
    // ------------------- Fetch Conversation Code End ----------------------
    return (
        <div className="sidebar-content">  
            <AlertMessage openAlert={openAlert} handleAlertClose={handleAlertClose} severity={severity} message={alertMessage} /> 
            <Box sx={{
                backgroundColor: "#f5f5f5",
                flexShrink: 0,
                flexDirection: "column",
                display: "flex",
            }}>
                <Typography sx= {{ fontSize: "15px", fontFamily: " -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, 'Fire Sans', 'Droid Sans', 'Helvetica Neue', sans-serif !important;"}} variant="h6" gutterBottom>
                    Conversations
                    <div className="icons">
                        <span className='sidebar-icons search-icon'  onClick={handleOpenSearch} title="Search Chat">
                            <SearchIcon fontSize="small"/>
                        </span>
                        <DialogComponent open={open} title="" onClose={handleSearchClose} resultSection={searchLoading ?<p>Loading...</p> : searchResult && 
                            <List className="search-chat-wrapper font-family-css">
                                {searchResult.map((result, index) => (
                                    <ListItemButton key={index} onClick={() => showSearchOldChat(result.conversation_id)}>
                                        <ListItem>
                                            <ListItemText primary={result.messages[0].content}  secondary=
                                                        {new Date(result.created_on).toDateString()} classes={{
                                            primary: "search-text float-primary",
                                            secondary: "search-text float-secondary"
                                            }} />
                                        </ListItem>
                                        <Divider />
                                    </ListItemButton>
                                ))}
                            </List>
                        }>
                            <Paper sx={{display: "flex", alignItems: "center", p:"2px 8px", mb: 2}}>
                                <SearchIcon sx={{opacity: 0.6, mr: 1}} />
                                <InputBase placeholder="Search Chat" fullWidth autoFocus value={search} onChange={(e)=> setSearch(e.target.value)} className="color-search" />
                            </Paper>
                        </DialogComponent>
                        <span className='sidebar-icons' onClick={setNewChat} title="New Chat">
                            <AddCommentIcon  fontSize="small"/>
                        </span>
                    </div>
                </Typography>
                {chatHistory.total_conversations === 0 ? (
                    <div className="no-chat-wrapper">
                        No Chat
                    </div>
                ) : (
                    <div className="chat-history-wrapper">
                        <div className="chat-history custom-scrollbar">
                            {/* {chatHistory.today ? ( */}
                                {chatHistoryHeader.map((header, index) => (
                                    <div key={index}>
                                        {chatHistory[header.attribute].length > 0  && 
                                        <Accordion elevation={0} defaultExpanded key={index} sx={{ backgroundColor: "#f4f4f4", "padding": "0px", borderRadius: "15px !important", marginBottom: "10px !important", "position": "unset"}}>
                                            <AccordionSummary expandIcon={<ExpandMoreIcon />} aria-controls={`panel${index}-content`} id={`panel${index}-header`}>
                                                <p className="font-family-css">
                                                    {header.title}
                                                </p>
                                            </AccordionSummary>
                                            {chatHistory[header.attribute]?.map((conversation, ind) => ( 
                                                <div className="conversation-box" key={ind}>
                                                    <AccordionDetails key = {ind}>
                                                        <div title={conversation.first_message} key={ind} className="conversation-wrapper">
                                                            <Typography onClick={() => onSelectChat(conversation.conversation_id)}>
                                                                {ind + 1}. {conversation.first_message}
                                                            </Typography>
                                                        </div>
                                                    </AccordionDetails>
                                                    </div>
                                            ))}
                                        </Accordion>
                                    }
                                    </div>
                                ))}
                            
                        </div>
                        
                    </div>
                )}
                {/* <div className="all-conversation-wrapper" onClick={setShowAllConversations}> */}
                    <div className="all-conversation-wrapper">
                    All Conversations
                </div>
            </Box>
        </div>
    )
});
export default Sidebar;