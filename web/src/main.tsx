import { createRoot } from "react-dom/client";
import App from "./App";
import "./styles.css";

// The fonts are inside this one file, so they load in a few milliseconds.
// Waiting for them before the first paint stops the page from jumping.
const fonts = Promise.all([
  document.fonts.load('800 40px "Open Sans"'),
  document.fonts.load('400 17px "Open Sans"'),
  document.fonts.load('400 17px "Deva"', "क"),
  document.fonts.load('700 17px "Deva"', "क"),
]).catch(() => undefined);
const timeout = new Promise((ok) => setTimeout(ok, 800));

Promise.race([fonts, timeout]).then(() => {
  createRoot(document.getElementById("root")!).render(<App />);
});
