import { useEffect, useState } from "react";
import { getAccessToken } from "../getToken";
const BE_API_URL = import.meta.env.VITE_HGVCOT_BACKEND_API;
export default function Favourites({prompt}) {
    const [favourites, setFavourites] = useState([]);
    //toggle favourite
    const toggleFavourtite = async(prompt) => {
        prompt.is_favorite = true;
        const exists = favourites.some((fav) => fav === prompt.id);
        const updatedFavourites = exists? favourites.filter((fav) => fav !== prompt.id): [...favourites, prompt.id]
        setFavourites(updatedFavourites);
        console.log(updatedFavourites);
        const token = await getAccessToken()
        try {
            const res = await fetch(BE_API_URL+`/api/v1/favorites/` + updatedFavourites, {
                method: 'POST',
                headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
                },
            });
    
          const data = await res.json();
        } catch (error) {
          console.error('API call failed:', error);
        }
    }
    // check if message is favourite
    const isFavourite = (prompt) => {
        if(prompt.is_favorite === true){
            return true;
        }else{
            favourites.some((fav) => fav === prompt.id )
        }
        
    }
    return (
        <div style={{margin: "0px 5px 5px 0px"}}>
            <div onClick={()=> toggleFavourtite(prompt)} style={{
                background: "none",
                border: "none",
                cursor: "pointer",
                fontSize: "21px"}}>
                {isFavourite(prompt) ? <span style={{color: "gold"}}>{"\u2605"}</span> : <span>{"\u2606"}</span>}
            </div>
        </div>
    )
}