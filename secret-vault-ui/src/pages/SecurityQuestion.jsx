import {
  Box,
  Typography,
  TextField,
  Button,
} from "@mui/material";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

export default function SecurityQuestion() {
  const navigate = useNavigate();

  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");

  const userId = localStorage.getItem("userId"); // must be set earlier

  /* ================= GET SECURITY QUESTION ================= */
  useEffect(() => {
    if (!userId) return;

    const fetchQuestion = async () => {
      try {
        const response = await axios.get(
          `http://localhost:8080/get-security-question?userId=${Number(userId)}`
        );

        setQuestion(response.data);
      } catch (err) {
        console.error("❌ Failed to fetch security question", err);
      }
    };

    fetchQuestion();
  }, [userId]);

  /* ================= VERIFY ANSWER ================= */
  const handleVerify = async () => {
    if (!answer.trim()) return;

    try {
      const response = await axios.post(
        "http://localhost:8080/verify-security-question",
        {
          userId: Number(userId),
          securityQuestion: question,
          securityQuestionAnswer: answer,
        }
      );

      if (response.data === "success") {
        navigate("/dashboard");
      } else {
        alert("Incorrect answer. Access denied.");
      }
    } catch (err) {
      console.error("❌ Verification failed", err);
      alert("Verification failed. Try again.");
    }
  };

  return (
    <Box
      sx={{
        height: "100vh",
        display: "flex",
        backgroundColor: "#FAFAF8",
      }}
    >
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
        <Typography
          sx={{
            fontFamily: "Playfair Display, serif",
            fontSize: 42,
            mb: 2,
          }}
        >
          Additional Verification
        </Typography>

        <Typography
          sx={{
            color: "#6B7280",
            maxWidth: 420,
            lineHeight: 1.6,
            mb: 4,
          }}
        >
          Unusual behavioural patterns were detected during login. To ensure
          account security, we require an additional verification step before
          granting access.
        </Typography>

        {[
          "Triggered due to behavioural anomaly",
          "Secondary identity verification",
          "Prevents unauthorized access",
          "Protects active sessions",
        ].map((item) => (
          <Typography
            key={item}
            sx={{
              display: "flex",
              alignItems: "center",
              mb: 1.5,
              fontSize: 14,
            }}
          >
            <Box sx={{ color: "#C9A24D", fontWeight: 600, mr: 1 }}>✔</Box>
            {item}
          </Typography>
        ))}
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
            sx={{
              fontFamily: "Playfair Display, serif",
              fontSize: 26,
              mb: 1,
            }}
          >
            Security Question
          </Typography>

          <Typography
            align="center"
            sx={{ fontSize: 14, color: "#6B7280", mb: 3 }}
          >
            Answer to continue
          </Typography>

          <Typography fontSize={14} mb={0.5}>
            {question || "Loading security question..."}
          </Typography>

          <TextField
            fullWidth
            size="small"
            placeholder="Enter your answer"
            sx={{ mb: 3 }}
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
          />

          <Button
            fullWidth
            sx={{
              py: 1.3,
              backgroundColor: "#C9A24D",
              color: "#fff",
              textTransform: "none",
              "&:hover": {
                backgroundColor: "#9E7C2F",
              },
            }}
            onClick={handleVerify}
          >
            Verify & Continue
          </Button>

          <Typography
            align="center"
            sx={{ fontSize: 12, color: "#6B7280", mt: 3 }}
          >
            This verification helps protect your account
          </Typography>
        </Box>
      </Box>
    </Box>
  );
}
