import {
  Box,
  Typography,
  TextField,
  Button,
  MenuItem,
} from "@mui/material";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { registerUser } from "../services/api";

export default function Register() {
  const navigate = useNavigate();

  // ---------- STATE ----------
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [securityQuestion, setSecurityQuestion] = useState("");
  const [securityAnswer, setSecurityAnswer] = useState("");
  const [error, setError] = useState("");

  const securityQuestions = [
    "What is your first pet’s name?",
    "What is the name of your birthplace?",
    "What was your childhood nickname?",
    "What is your favorite movie?",
    "What is your mother’s maiden name?",
  ];

  // ---------- REGISTER ----------
  const handleRegister = async () => {
    setError("");

    if (
      !email ||
      !password ||
      !confirmPassword ||
      !securityQuestion ||
      !securityAnswer
    ) {
      setError("All fields are required");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    try {
      await registerUser({
        "userEmail":email,
        "password":password,
        "securityQuestion":securityQuestion,
        "securityQuestionAnswer":securityAnswer
      });

      // after successful register → behaviour analysis
      navigate("/behaviour");
    } catch (err) {
      console.error(err);
      setError("Registration failed");
    }
  };

  return (
    <Box sx={{ height: "100vh", display: "flex", backgroundColor: "#FAFAF8" }}>
      {/* LEFT PANEL */}
      <Box
        sx={{
          flex: 1,
          background:
            "linear-gradient(135deg, rgba(201,162,77,0.08), rgba(201,162,77,0.02))",
          p: 8,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
        }}
      >
        <Typography sx={{ fontFamily: "Playfair Display, serif", fontSize: 42 }}>
          Secret Vault GuardX
        </Typography>

        <Typography sx={{ color: "#6B7280", maxWidth: 420, mb: 4 }}>
          Create your account and begin behavioural enrollment by training the
          system to understand your unique interaction patterns.
        </Typography>
      </Box>

      {/* RIGHT PANEL */}
      <Box
        sx={{
          flex: 1,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Box
          sx={{
            width: 360,
            backgroundColor: "#FFFFFF",
            p: 4,
            borderRadius: 3,
            border: "1px solid #E5E7EB",
            boxShadow: "0 12px 30px rgba(0,0,0,0.08)",
          }}
        >
          <Typography
            align="center"
            sx={{ fontFamily: "Playfair Display, serif", fontSize: 26, mb: 2 }}
          >
            Register
          </Typography>

          {/* EMAIL */}
          <Typography fontSize={14}>Email</Typography>
          <TextField
            fullWidth
            size="small"
            placeholder="user@securevault.com"
            sx={{ mb: 2 }}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          {/* PASSWORD */}
          <Typography fontSize={14}>Password</Typography>
          <TextField
            fullWidth
            size="small"
            type="password"
            placeholder="Set a password"
            sx={{ mb: 2 }}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />

          {/* CONFIRM PASSWORD */}
          <Typography fontSize={14}>Confirm Password</Typography>
          <TextField
            fullWidth
            size="small"
            type="password"
            placeholder="Re-enter password"
            sx={{ mb: 2 }}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
          />

          {/* SECURITY QUESTION */}
          <Typography fontSize={14}>Security Question</Typography>
          <TextField
            select
            fullWidth
            size="small"
            sx={{ mb: 2 }}
            value={securityQuestion}
            onChange={(e) => setSecurityQuestion(e.target.value)}
          >
            {securityQuestions.map((q) => (
              <MenuItem key={q} value={q}>
                {q}
              </MenuItem>
            ))}
          </TextField>

          {/* SECURITY ANSWER */}
          <Typography fontSize={14}>Security Answer</Typography>
          <TextField
            fullWidth
            size="small"
            placeholder="Your answer"
            sx={{ mb: 2 }}
            value={securityAnswer}
            onChange={(e) => setSecurityAnswer(e.target.value)}
          />

          {error && (
            <Typography sx={{ color: "red", fontSize: 13, mb: 1 }}>
              {error}
            </Typography>
          )}

          {/* BUTTON */}
          <Button
            fullWidth
            sx={{
              py: 1.3,
              backgroundColor: "#C9A24D",
              color: "#fff",
              textTransform: "none",
              "&:hover": { backgroundColor: "#9E7C2F" },
            }}
            onClick={handleRegister}
          >
            Begin Behaviour Analysis
          </Button>

          {/* LOGIN LINK */}
          <Typography align="center" sx={{ fontSize: 13, mt: 3 }}>
            Already have an account?{" "}
            <Box
              component="span"
              sx={{
                color: "#C9A24D",
                cursor: "pointer",
                fontWeight: 500,
              }}
              onClick={() => navigate("/login")}
            >
              Login
            </Box>
          </Typography>
        </Box>
      </Box>
    </Box>
  );
}
