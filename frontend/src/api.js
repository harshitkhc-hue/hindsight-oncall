import axios from "axios";
const api=axios.create({baseURL:"http://localhost:8000"});
export const list=()=>api.get("/api/incidents");
export const investigate=(x)=>api.post("/api/incidents/investigate",x);
export const evaluate=(id,action)=>api.post(`/api/incidents/${id}/evaluate`,{proposed_action:action});
export const resolve=(id,x)=>api.post(`/api/incidents/${id}/resolve`,x);
export const reflect=()=>api.get("/api/memory/reflect");
export const trigger=()=>api.post("/api/demo/trigger");
export const reset=()=>api.post("/api/demo/reset");
