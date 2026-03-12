import React, { useState, useEffect, useRef } from "react";
import { Box, Tabs, Tab, Typography, TextField, Button, Stack, CircularProgress, Grid,FormControlLabel ,Checkbox} from "@mui/material";
import SupportAgentIcon from '@mui/icons-material/SupportAgent';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import '../components/ChatPanel.css';
import LocalLibraryIcon from '@mui/icons-material/LocalLibrary';
import SettingsEthernetIcon from '@mui/icons-material/SettingsEthernet';
import SendIcon from '@mui/icons-material/Send';
import { styled } from '@mui/material/styles';
import { purple, red } from '@mui/material/colors';
import CardActionArea from "@mui/material/CardActionArea";
import Modal from '@mui/material/Modal';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import DotTyping from "../components/DotTyping";
import AddCommentIcon from '@mui/icons-material/AddComment';
import AlertMessage from "./AlertMessage";
import LinearProgress from "@mui/material/LinearProgress";
import { getAccessToken } from "../getToken";
import Favourites from "./Favourites";
import { Paper, InputBase } from "@mui/material";
import SearchIcon from '@mui/icons-material/Search';
import Switch from '@mui/material/Switch';
import { v4 as uuidv4 } from 'uuid';
const BE_API_URL = import.meta.env.VITE_HGVCOT_BACKEND_API;
const style = {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: 'translate(-50%, -50%)',
    width: 650,
    bgcolor: 'background.paper',
    boxShadow: 24,
    p: 4,
    height: "90%",
  };
export default function ChatPanel({selectedChat, newChat, resetSelectedChat}) {
    
    // loading bar boolean value for fetchSelectedChat
    const [loadingOldChat, setLoadingOldChat] = useState(false);
    // to fetch conversation selected from sidebar
    const fetchSelectedChat = async() => {
        try {
            setLoadingOldChat(true);
            const token = await getAccessToken();
              const res = await fetch('#' , {
                method: 'GET',
                headers: {
                  'Content-Type': 'application/json',
                },
              });
              const data = await res.json();
              setLoadingOldChat(false);
              setChat(data.messages); 
        }  catch (error) {
            console.error('Chat History conversation API call failed:', error);
        }
    };
    // initailizing chat that is to be shown chat panel
    const [chat, setChat] = useState([]);
    // --- Session states ---
    const [sessionId, setSessionId] = useState(uuidv4());
    const [newConv, setNewConv] = useState(true);
    // to call functions according to values updated
    useEffect(() => {
        if (newChat) {
            setChat([]);
            setSessionId(uuidv4());
            setNewConv(true);
            return;
        }
        if(selectedChat){
            fetchSelectedChat();
        }
    }, [newChat, selectedChat]);

    // values used for prompt library icon click(prompt dialog box)
    const [open, setOpen] = useState(false);
    const handleOpen = () => setOpen(true);
    const handleClose = () => setOpen(false);
    const [tabValue, setTabValue] = useState(0);
    const [promptTabValue, setPromptTabValue] = useState(0);
    // input for message that user type
    const [message, setMessage] = useState("");
    // ref for chat panel on where scroll to be shown
    const messagesEndRef = useRef(null);
    const messagesStartRef = useRef(null);
    // on click of enter button to send message loading screen value
    const [loading, setLoading]= useState(false);
    //Prompt dialog box values
    // value for opening/closing prompt dialog box
    const [dialogDataLoading, setDialogDataLoading] = useState(false);
    const [dialogData, setDialogData] = useState([]);
    // to set prompt data for three tiles on chat panel
    const [promptData, setPromptData] = useState([]);
    // Alert message values
    const [openAlert, setAlert] = useState(false);
    const [severity, setSeverity] = useState("");
    const [alertMessage, setAlertMessage] = useState("");
    // to set favourites prompt
    const [favourites, setFavourites] = useState([]);


    const handleAlertClose = () => {
        setAlert(false);
    };
    // --- Disambiguation state ---
    const [selectedOptions, setSelectedOptions] = useState({});
    const [disambSubmitLoading, setDisambSubmitLoading] = useState(false);
    const [hideDisambiguation, setHideDisambiguation] = useState(false);

// Toggle card selection
const toggleSelection = (key, value) => {
    setSelectedOptions(prev => {
        const current = prev[key] || [];
        const updated = current.includes(value)
            ? current.filter(v => v !== value)
            : [...current, value];

        return {
            ...prev,
            [key]: updated
        };
    });
};


// Submit selected values
const submitAllSelections = async (options) => {
    setDisambSubmitLoading(true);

    try {
        // confirm only selected keys present in current disambiguation
        const payloadSelections = {};
        Object.keys(options).forEach((key) => {
            payloadSelections[key] = selectedOptions[key] || [];
        });

        const payload = {
            user_selection: payloadSelections,
            thread_id: sessionId        };

        const res = await fetch(BE_API_URL + "/resolve-and-resume", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });

        const data = await res.json();

        const botResponse = {
            role: "assistant",
            content: data.response,
            truncated_msg: data.truncated_msg,
            download_csv_link: data.download_csv,
            download_pdf_link: data.download_pdf
        };

        // 1️⃣ Add new assistant message
        setChat(prev => [...prev, botResponse]);

        // 2️⃣ Remove the old disambiguation message completely
        setChat(prev =>
            prev.filter(m => m.content?.name !== "disambiguation_required")
        );
        // 3️⃣ Hide UI for this round
        setHideDisambiguation(true);

        // 4️⃣ Reset selections for next disambiguation
        setSelectedOptions({});
    } catch (err) {
        console.error("Error resolving disambiguation:", err);
    } finally {
        setDisambSubmitLoading(false);
    }
};


    // prompt library dialog box on click
    const openDialogBox = async() => {
        setDialogDataLoading(true)
        handleOpen();
        const token = await getAccessToken()
        try {
            const res = await fetch('#', {
                method: 'POST',
                headers: {
                'Content-Type': 'application/json',
                },
            });
    
          const data = await res.json();
          setDialogData(data)
          setDialogDataLoading(false)
        } catch (error) {
          console.error('API call failed:', error);
        }
    }
    // onclick of prompt tile on library dialog box
    const handleDialogCardClick = (msg) => {
        setOpen(false);
        setMessage(msg);
    }
    // onclick of prompt tile on chat panel
    const handleCardClick = (msg) => {
        setOpen(false);
        setMessage(msg);
    };
    // enter button onclick 
const handleSend = async (message) => {
    if (!message.trim()) return;
    const greetings = ["hi", "hello", "hey", "greetings", "good morning", "good afternoon"];
    const messageLower = message.toLowerCase().trim();

    const isGreeting = greetings.some(greet =>
        messageLower === greet || messageLower.startsWith(greet + " ") || messageLower.endsWith(" " + greet) || messageLower.includes(" " + greet + " ")
    );

    if (isGreeting) {
        const userMessage = { role: "user", content: message };
        setMessage("");
        setChat(prev => [...prev, userMessage]);
        const botResponse = {
            role: "assistant",
            content: "Hi, Welcome to Customer Order Tracking Agent"
        };
        setChat(prev => [...prev, botResponse]);
        setNewConv(false); // After first message, reset newConv
        return;
    }

    const userMessage = { role: "user", content: message };
    setChat(prev => [...prev, userMessage]);
    setMessage("");

    setLoading(true); // Move this outside try for consistency
    try {
        // --- THE REQUIRED PAYLOAD ---
        const payload = {
            message: message,
            thread_id: sessionId,
            newConv: newConv
        };

        const res = await fetch(BE_API_URL + "/query", {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(payload),
        });

        if (res.status === 200) {
            const data = await res.json();
            const botResponse = {
                role: "assistant",
                content: data.response,
                truncated_msg:data.truncated_msg,
                download_csv_link:data.download_csv,
                download_pdf_link:data.download_pdf
            }
            // If backend returns another disambiguation_required, show UI again
            if (data.response?.name === "disambiguation_required") {
                setHideDisambiguation(false);
                setSelectedOptions({});
            }
            setChat(prev => [...prev, botResponse]);
            setNewConv(false); // After sending the first message in a new session
        } else {
            setSeverity("error")
            setAlertMessage("Something went wrong.")
            setAlert(true);
            setNewConv(false);
        }
    } catch (error) {
        setSeverity("error")
        setAlertMessage("Something went wrong.")
        setAlert(true);
        setNewConv(false);
        console.error('API call failed:', error);
    } finally {
        setNewConv(false);
        setLoading(false);  // <<< Always turn off loader, regardless of outcome
    }
};
    // to load prompt tile values
    useEffect(  () => {
        const fetchTabPromptData = async() => {
            const token = await getAccessToken()
            try{
                const res = await fetch('#', {
                    method: 'POST',
                    headers: {
                    'Content-Type': 'application/json',
                    },
                });
                setPromptData((await res.json()).slice(0, 3));
            }
            catch {(err => console.log("Error: ", err))}
        }
        fetchTabPromptData();
    }, []);
    // scroll adjustment according to message
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({
            behaviour: "smooth"});
        messagesStartRef.current?.scrollIntoView({
            behaviour: "smooth"});
    }, [chat]);
    // to show tabs on chat panel section
    const TabPanel = ({children, value, index }) => (
        <div hidden={value !== index}>
            {value === index && <Box sx={{p: 3}}>{children}</Box>}
        </div>
    )
    // enter button styling
    const ColorButton = styled(Button)(({ theme }) => ({
        color: theme.palette.getContrastText(purple[500]),
        backgroundColor: "#AECBFA",
        '&:hover': {
          backgroundColor: "#AECBFA",
        },
      }));
    // new chat button click
    const startNewChat = () => {
        setChat([]);
        setSessionId(uuidv4());
        setNewConv(true);
    }

    //search prompts
    const [searchPrompt, setSearchPrompt] = useState(null);
    const [checkedFavourite, setCheckedFavourite] = useState(false);
    //debounce delay for search prompts
    useEffect(() => {
        const delayDebounce = setTimeout(() => {
            searchPromptFilter();
        }, 500);
        return () => clearTimeout(delayDebounce);
    }, [searchPrompt]);
    //debounce delay for favourites
    useEffect(() => {
        checkedFavourite === false ? setCheckedFavourite(null) : setCheckedFavourite(checkedFavourite);
        const delayDebounceFavourite = setTimeout(() => {
            searchPromptFilter();
        }, 500);
        return () => clearTimeout(delayDebounceFavourite);
    }, [checkedFavourite]);
    
    const searchPromptFilter = async() => {
            setDialogData(null)
           setDialogDataLoading(true)
            try {
                const token = await getAccessToken(); 
                const res = await fetch(BE_API_URL+`/api/v1/prompts`, {
                  method: 'POST',
                  headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                  },
                  body: JSON.stringify({ 
                        "query": searchPrompt,
                        "is_favorite": checkedFavourite,
                        "category": "text"
                  }),
                });
                const data = await res.json();
                setDialogData(data);
                setDialogDataLoading(false);
            } catch (error) {
            console.error('Search Prompts API call failed:', error);
            }
    };
    
    return (
        <div className="chat-panel">
            {/* linear progress bar for selected chat */}
            <div className="loading-chat-bar">
                {loadingOldChat && <LinearProgress />}
            </div>
            {/* alert message */}
            <AlertMessage openAlert={openAlert} handleAlertClose={handleAlertClose} severity={severity} message={alertMessage} /> 
                {/* div if chat messages are not present */}
                {chat.length === 0 ? (
                <div className="message-header">
                    {/* <Tabs value={tabValue} onChange={(e, newValue) => setTabValue(newValue)} aria-label="chat tabs">
                        <Tab sx={{color: "#000" }} label="Customer Order Tracking Agent" />
                    </Tabs> */}
                    <TabPanel value={tabValue} index={0}>
                        <Stack direction="column" alignItems="center" justifyContent="center" sx={{height: "180px"}}>
                            <SupportAgentIcon sx={{fontSize: 48, mb: 1}} />
                            <Typography variant="body1" sx={{fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, 'Fire Sans', 'Droid Sans', 'Helvetica Neue', sans-serif !important;"}}>Hello, I'm Customer Order Tracking Agent</Typography>
                        </Stack>
                    </TabPanel>
                    <div className="prompt-messages">
                        {promptData.map((msg, index) => (
                            <Card sx={{ width: 310, height:65}} key={index}>
                                <CardActionArea onClick={() => handleCardClick(msg.Prompts)}>
                                    <CardContent sx={{
                                        "fontSize": "10px",
                                        display: "-webkit-box",
                                        WebkitLineClamp: 3,
                                        WebkitBoxOrient: "vertical",
                                        overflow: "hidden",
                                        textOverflow: "ellipsis",
                                        paddingTop: "16px !important",
                                        textAlign: "center",
                                        fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, 'Fire Sans', 'Droid Sans', 'Helvetica Neue', sans-serif !important;"
                                    }}>
                                        {msg.Prompts}
                                    </CardContent>
                                </CardActionArea>
                            </Card>
                        ))}
                    </div>
                </div>
                ): (
                    // chat messages section
<div className="chat-messages custom-scrollbar">
    {selectedChat && <div ref={messagesStartRef}></div>}
    {chat.map((msg, index) => (
        <div key={index} className={`message ${msg.role}`} style={{ marginBottom: 8 }}>
            <div className="markdown-table">
                {/* <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.content}</ReactMarkdown> */}
                {msg.content?.name === "disambiguation_required" && !hideDisambiguation ? (
    <div style={{ width: "100%" }}>
        <p style={{ fontWeight: "bold", marginBottom: "8px" }}>
            kindly select customer/job name from the given list 
        </p>
        {Object.keys(msg.content.options).map((keyName) => (
            <div key={keyName} style={{ marginBottom: "20px" }}>
                <p style={{ marginBottom: "12px" }}>
                    {keyName.replace("_", " ")}:
                </p>

                <Grid container spacing={2}>
                    {msg.content.options[keyName].map((value, idx) => {
                        const isSelected = selectedOptions[keyName]?.includes(value);
                        return (
                            <Grid item xs={12} sm={6} md={4} key={idx}>
                                <Card
                                    onClick={() => toggleSelection(keyName, value)}
                                    sx={{
                                        cursor: "pointer",
                                        border: isSelected ? "2px solid `#1976d2`" : "1px solid `#ccc`",
                                        backgroundColor: isSelected ? "#e3f2fd" : "#fff",
                                        transition: "0.2s"
                                    }}
                                >
                                    <CardContent
                                        sx={{
                                            display: "flex",
                                            alignItems: "center",
                                            gap: "10px"
                                        }}
                                    >
                                        <Checkbox
                                            checked={!!isSelected}
                                            onClick={(e) => e.stopPropagation()}
                                            onChange={() => toggleSelection(keyName, value)}
                                        />
                                        <Typography variant="body1">{value}</Typography>
                                    </CardContent>
                                </Card>
                            </Grid>
                        );
                    })}
                </Grid>
            </div>
        ))}

        <Button
            variant="contained"
            color="primary"
            sx={{ marginTop: "16px" }}
            onClick={() => submitAllSelections(msg.content.options)}
            disabled={disambSubmitLoading}
            startIcon={
                disambSubmitLoading &&
                <CircularProgress size={18} sx={{ color: "white" }} />
            }
        >
            {disambSubmitLoading ? "Submitting..." : "Submit Selection"}
        </Button>

        {msg.content.note && (
            <p style={{ marginTop: "8px", color: "gray" }}>{msg.content.note}</p>
        )}
    </div>
) : (
    <ReactMarkdown remarkPlugins={[remarkGfm]}>
        {typeof msg.content === "string" ? msg.content : JSON.stringify(msg.content)}
    </ReactMarkdown>
)}

                {msg.truncated_msg && ( <p style={{ marginTop: "8px",color:"#ff0000" }}> Note: {msg.truncated_msg}</p>)}
                    {(msg.download_csv_link || msg.download_pdf_link) && (
        <div style={{ marginTop: "8px" }}>
            <span>Export: </span>

            {msg.download_csv_link && (
                <a
                    href={BE_API_URL + msg.download_csv_link}
                    target="_blank"
                    rel="noopener noreferrer"
                >
                    CSV
                </a>
            )}

            {msg.download_csv_link && msg.download_pdf_link && (
                <span> | </span>
            )}

            {msg.download_pdf_link && (
                <a
                    href={BE_API_URL + msg.download_pdf_link}
                    target="_blank"
                    rel="noopener noreferrer"
                >
                    PDF
                </a>
            )}
        </div>
    )}
            </div>
        </div>
    ))}
    {!selectedChat && <div ref={messagesEndRef}></div>}
</div>
                )}
            
            <div className="messages-input">
                {loading && ( 
                    < div className="bot-loading">
                        <DotTyping label="awaiting response" />
                    </div>
                )}
                <div className="icons-chat">
                    <span title="New Chat" className="new-chat" onClick={startNewChat}><AddCommentIcon /></span>
                    <div className="library-icons">
                        <span title="Prompt Library"><LocalLibraryIcon onClick={openDialogBox} /></span>
                        <span title="Open Canvas"><SettingsEthernetIcon /></span>
                    </div>
                </div>
                <Stack direction="row" spacing={2}>
                    <TextField className="font-family-css"  fullWidth variant="outlined" size="medium" placeholder="Ask Order Tracking Agent a question..." value={message} onChange={(e) => setMessage(e.target.value)} 
                    onKeyDown={(e) => {
                        if (e.key === 'Enter' && (!loading && !loadingOldChat)) {
                            handleSend(message);
                        }
                    }} sx={
                            { flex: 1,
                                '& .MuiOutlinedInput-notchedOutline': {
                                    border: '1.5px solid black'
                                }, }}/>
                    <ColorButton sx={{backgroundColor: 'transparent !important', color: "#000000ff",boxShadow: 'none'}} variant="text" margin="auto" disabled={loading || loadingOldChat} onClick={() => handleSend(message)}><SendIcon/></ColorButton>
                </Stack>  
            </div>
            {/* prompt library dialog box */}
            <Modal open={open} onClose={handleClose} aria-labelledby="modal-modal-title" aria-describedby="modal-modal-description">
                <Box sx={style}>
                    <div className="prompt-title">
                        <span>
                            <LocalLibraryIcon />
                        </span> Prompt Library
                    </div>
                    <div className="prompt-tabs">
                        <Tabs value={promptTabValue} onChange={(e, newValue) => setPromptTabValue(newValue)} aria-label="chat tabs">
                            <Tab className="font-family-css" label="Suggested" />
                        </Tabs>
                        <div className="filter-prompts">
                            <Paper sx={{display: "flex", width: "60%", alignItems: "center", p:"2px 8px", mt: 1, mb: 1}}>
                                <SearchIcon sx={{opacity: 0.6, mr: 1}} />
                                <InputBase placeholder="Search Prompts" fullWidth autoFocus value={searchPrompt} onChange={(e)=> setSearchPrompt(e.target.value)} className="font-family-css" />
                            </Paper>
                            <FormControlLabel className="favourites-container" control={
                            <Switch checked={checkedFavourite} className="favourites-filter" size="small" onChange={(e)=> setCheckedFavourite(e.target.checked)} />}
                            label="Favourites Only"/>
                        </div>
                        {dialogDataLoading ? (<div style={{
                            display: "flex",
                            justifyContent: "center",
                            alignItems: "center",
                            height: "100px"
                        }}>
                            <CircularProgress />
                        </div>
                            ): 
                            dialogData && (
                            <div className="prompt-data custom-scrollbar">
                        <TabPanel value={promptTabValue} index={0}>
                            {dialogData.map((msg, index) => (
                                <Card sx={{ width: 160, maxWidth: 160, height:75, float:"left", marginRight:"15px", marginBottom: "10px"}} key={index}>
                                  <CardActionArea sx={{display: "flex"}} >
                                      <CardContent sx={{
                                       "fontSize": "10px",
                                      "fontFamily": "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, 'Fire Sans', 'Droid Sans', 'Helvetica Neue', sans-serif !important;",
                                       display: "-webkit-box",
                                        WebkitLineClamp: 3,
                                        WebkitBoxOrient: "vertical",
                                        overflow: "hidden",
                                        textOverflow: "ellipsis",
                                        paddingTop: "16px !important",
                                        padding: 0,
                                        textAlign: "center"
                                      }} onClick={() => handleDialogCardClick(msg.Prompts)}>
                                          {msg.Prompts}
                                      </CardContent>
                                      <Favourites prompt={msg} />          
                                  </CardActionArea>
                                  
                                </Card>
                                    
                            ))}
                        </TabPanel>

                        </div>
                        )}
                    </div>
                    
                </Box>
            </Modal>
        </div>
    )
}