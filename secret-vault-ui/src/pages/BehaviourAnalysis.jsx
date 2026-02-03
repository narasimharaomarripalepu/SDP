import {
  Box,
  Typography,
  TextField,
  Button,
  LinearProgress,
} from "@mui/material";
import { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import {enrollBehaviourSample}from "../services/api";

export default function BehaviourAnalysis() {
  const [count, setCount] = useState(0);
  const [password, setPassword] = useState("");
  const navigate = useNavigate();

  /* ===================== ADDED STATE / REFS ===================== */
  const keyEventsRef = useRef([]); // stores keydown & keyup events
  const sessionId = "session-123"; // later from auth
  const API_URL = "http://localhost:8080/enroll";
  /* =============================================================== */

  const handleKeyPress = async (e) => {
    if (e.key === "Enter" && password.trim() !== "" && count < 25) {

      /* ========== FEATURE EXTRACTION ========= */
      const features = extract31Features(keyEventsRef.current);

      try {
        // ========== API CALL ==========
        await enrollBehaviourSample({
          "features":features,
          "sessionId":sessionId,
          "sampleIndex": "1",
        });

        console.log("✅ Sample sent:", features);
      } catch (err) {
        console.error("❌ Failed to send sample", err);
      }

      // reset for next attempt
      keyEventsRef.current = [];
      setCount((prev) => prev + 1);
      setPassword("");
    }
  };

  const completed = count >= 25;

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
          Behaviour Analysis
        </Typography>

        <Typography
          sx={{
            color: "#6B7280",
            maxWidth: 420,
            lineHeight: 1.6,
            mb: 4,
          }}
        >
          To build a behavioural profile, please type the same password multiple
          times. The system captures typing rhythm and interaction patterns
          during each attempt.
        </Typography>

        <Typography sx={{ fontSize: 14 }}>
          ✔ Press <b>Enter</b> after each attempt
        </Typography>
        <Typography sx={{ fontSize: 14 }}>
          ✔ Total required attempts: <b>25</b>
        </Typography>
        <Typography sx={{ fontSize: 14 }}>
          ✔ Behavioural data is securely processed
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
            width: 380,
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
            Behavioural Enrollment
          </Typography>

          <Typography
            align="center"
            sx={{ fontSize: 14, color: "#6B7280", mb: 3 }}
          >
            Attempt {count} of 25
          </Typography>

          <LinearProgress
            variant="determinate"
            value={(count / 25) * 100}
            sx={{
              mb: 3,
              height: 6,
              borderRadius: 3,
              backgroundColor: "#F3F4F6",
              "& .MuiLinearProgress-bar": {
                backgroundColor: "#C9A24D",
              },
            }}
          />

          <Typography fontSize={14} mb={0.5}>
            Password
          </Typography>
          <TextField
            fullWidth
            size="small"
            type="password"
            placeholder="Type the same password"
            value={password}
            disabled={completed}
            onChange={(e) => setPassword(e.target.value)}
            onKeyDown={(e) => {
              // capture keydown
              keyEventsRef.current.push({
                type: "down",
                key: e.key,
                time: e.timeStamp,
              });
              handleKeyPress(e);
            }}
            onKeyUp={(e) => {
              // capture keyup
              keyEventsRef.current.push({
                type: "up",
                key: e.key,
                time: e.timeStamp,
              });
            }}
            sx={{ mb: 2 }}
          />

          <Typography
            align="center"
            sx={{ fontSize: 13, color: "#6B7280", mb: 3 }}
          >
            Press <b>Enter</b> to submit each attempt
          </Typography>

          <Button
            fullWidth
            disabled={!completed}
            sx={{
              py: 1.3,
              backgroundColor: completed ? "#C9A24D" : "#E5E7EB",
              color: completed ? "#fff" : "#9CA3AF",
              textTransform: "none",
              cursor: completed ? "pointer" : "not-allowed",
              "&:hover": {
                backgroundColor: completed ? "#9E7C2F" : "#E5E7EB",
              },
            }}
            onClick={() => navigate("/login")}
          >
            Register Profile
          </Button>

          {completed && (
            <Typography
              align="center"
              sx={{ fontSize: 12, color: "#2F855A", mt: 2 }}
            >
              Behavioural profile successfully created
            </Typography>
          )}
        </Box>
      </Box>
    </Box>
  );
}

/* ===================== FEATURE EXTRACTION ===================== */
function extract31Features(events) {
  const downs = events.filter((e) => e.type === "down");
  const ups = events.filter((e) => e.type === "up");

  const hold = [];
  const ud = [];
  const dd = [];

  // Hold times (11)
  for (let i = 0; i < ups.length && hold.length < 11; i++) {
    const up = ups[i];
    const down = downs.find((d) => d.key === up.key);
    if (down) hold.push(up.time - down.time);
  }

  // Up-Down (10)
  for (let i = 1; i < downs.length && ud.length < 10; i++) {
    if (ups[i - 1]) {
      ud.push(downs[i].time - ups[i - 1].time);
    }
  }

  // Down-Down (10)
  for (let i = 1; i < downs.length && dd.length < 10; i++) {
    dd.push(downs[i].time - downs[i - 1].time);
  }

  return [...hold, ...ud, ...dd];
}
