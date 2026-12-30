import { createRoot } from "react-dom/client";
import "@fontsource-variable/fredoka";
import "@fontsource-variable/nunito";
import "./style.css";
import { App } from "./App.tsx";

createRoot(document.getElementById("root")!).render(<App />);
