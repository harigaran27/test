import React from "react";
import { Dialog, DialogTitle, DialogContent, DialogActions, Button, IconButton, Divider } from "@mui/material";

const DialogComponent = ({
    open, title, children, onClose, onSubmit, resultSection, footerActions
}) => {
    return(
        <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm" PaperProps={{style:{
            height: "450px"
        }}}>
            {title && <DialogTitle sx={{m:0, p: 2, fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, 'Fire Sans', 'Droid Sans', 'Helvetica Neue', sans-serif !important;"}}>
                {title}
                <Divider />
                </DialogTitle>
                }
            <DialogContent>
                {children}
                {resultSection && (
                    <div>
                        {resultSection}
                    </div>
                )}
            </DialogContent>
            <DialogActions>
                {footerActions && 
                (
                    <div>{footerActions}</div>)}
                
            </DialogActions>
        </Dialog>
    )
}
export default DialogComponent;