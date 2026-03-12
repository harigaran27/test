import React, {useEffect, useState} from "react";
import Snackbar from '@mui/material/Snackbar';
import Alert from '@mui/material/Alert';
// alert message component called from various components
const AlertMessage = ({
    openAlert, handleAlertClose, severity, message
}) => {
    const [color, setColor] = useState("");
    const [backgroundColor, setbackgroundColor] = useState("");
    useEffect(() => {
        if(severity === "success"){
            setColor("rgb(95, 33, 32)");
            setbackgroundColor("green[50]")
        }else{
            setColor("rgb(95, 33, 32)");
            setbackgroundColor("red[50]");
        }
    }, []);
    return (
        
        <Snackbar
        open={openAlert}
        autoHideDuration={5000}
        onClose={handleAlertClose}
        anchorOrigin={{ vertical: "top", horizontal: "right" }}
        message="">
            <Alert onClose={handleAlertClose} severity={severity} sx={{backgroundColor: backgroundColor, color: color}}>
                {message}
            </Alert> 
        </Snackbar>
    )
}
    export default AlertMessage;
    