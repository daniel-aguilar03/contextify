import { createRoot } from "react-dom/client";
import Demo from "./pages/Demo";
import "./index.css";

const root = createRoot(document.getElementById("root")!);
if (import.meta.env.MODE === "demo") {
  root.render(<Demo />);
} else {
  import("./App").then(({ default: App }) => root.render(<App />));
}
