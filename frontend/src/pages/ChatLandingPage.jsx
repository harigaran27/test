import React, { useState, useRef }  from "react";
import SideBar from "../components/Sidebar";
import ChatPanel from "../components/ChatPanel";
import Header from "../components/Header";
import Disclaimer from "../components/Disclaimer";
import '../App.css';
import AllConversations from "../components/AllConversations";

export default function ChatLandingPage(){
    const loadChatHistoryRef = useRef();
    // called on chat is deleted form all conversation page
    const handleSuccessChatDeletion = () => {
        if(loadChatHistoryRef.current) {
            loadChatHistoryRef.current.fetchChatHistory();
        }
    }
    // chat id selected from sidebar section
    const [selectedChat, setSelectedChat] = useState();
    const handleSidebarChat =(chatObj) => {
        setSelectedChat(chatObj);
        setNewChat(false);
        setShowAllConversations(false);
    }
    // selectedchat to be reset when any other functionality called
    const  resetSelectedChat = ()=> {
        setSelectedChat("");
    }
    //boolean value to open all conversation section from sidebar section
    const [showAllConversation, setShowAllConversations ] = useState(false);
    const updateAllconversations = (value) => {
        setShowAllConversations(value)
        setNewChat(false);
    }
    // new chat icon from sidebar section 
    const [newChat, setNewChat ] = useState();
    const updateNewChat = (value) => {
        setNewChat(value);
        setShowAllConversations(false);
    }
    
    return (
        <div className="main">
            <Header />
            {/* <Disclaimer /> */}
            <div className="content">
                <div className="sidebar">
                    <SideBar onSelectChat={handleSidebarChat} startNewChat={updateNewChat} showAllConversations={updateAllconversations} ref={loadChatHistoryRef} />
                </div>
                <div className="message-content">
                    {showAllConversation === false && <ChatPanel selectedChat={selectedChat} newChat={newChat} resetSelectedChat={resetSelectedChat}/>}
                    {showAllConversation === true  && <AllConversations startNewChat={updateNewChat} onSuccessDelete={handleSuccessChatDeletion} showAllConversation={showAllConversation} />}
                </div>
            </div>
        </div>
    )
}