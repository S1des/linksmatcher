import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import Doc from "./Doc";

const Page = window.location.pathname === "/doc" ? Doc : App;

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <Page />
  </React.StrictMode>
);
