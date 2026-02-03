import { Box } from "@mui/material";

export default function AuthCard({ children }) {
  return (
    <Box
      sx={{
        width: 380,
        p: 4,
        bgcolor: "background.paper",
        boxShadow: 4,
        borderRadius: 3,
      }}
    >
      {children}
    </Box>
  );
}
