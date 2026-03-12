import React from "react";
import "../components/DotTyping.css";

const DotTyping = ({
    label="awaiting response"
}) => {
    return(
        <div className="dottyping-wrapper" role="status" aria-live="polite" aria-label={label}>
            <span className="dottyping-text">{label}</span>
            <div className="dottyping-dots" aria-hidden="true">
                <span className="dot" />
                <span className="dot" />
                <span className="dot" />
            </div>
        </div>
    );
};

export default DotTyping;