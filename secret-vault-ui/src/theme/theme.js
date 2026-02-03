import { createTheme } from "@mui/material/styles";

const theme = createTheme({
  palette: {
    mode: "light",
    primary: { main: "#C9A24D" },
    secondary: { main: "#9E7C2F" },
    background: {
      default: "#FAFAF8",
      paper: "#FFFFFF",
    },
    text: {
      primary: "#1F2933",
      secondary: "#6B7280",
    },
    success: { main: "#2F855A" },
    warning: { main: "#D69E2E" },
    error: { main: "#9B2C2C" },
  },
  shape: { borderRadius: 12 },
  typography: {
    fontFamily: "Inter, sans-serif",
    h1: { fontFamily: "Playfair Display, serif" },
    h2: { fontFamily: "Playfair Display, serif" },
  },
});

export default theme;
