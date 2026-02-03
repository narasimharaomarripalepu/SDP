import {
  Box,
  Typography,
  TextField,
  Button,
} from "@mui/material";
import { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { loginUser } from "../services/api";

export default function Login() {
  const [status, setStatus] = useState(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const navigate = useNavigate();

  /* ================= KEYSTROKE CAPTURE ================= */
  const keyEventsRef = useRef([]);

  const handleKeyDown = (e) => {
    keyEventsRef.current.push({
      type: "down",
      key: e.key,
      time: e.timeStamp,
    });

    if (e.key === "Enter") {
      e.preventDefault();
      handleLogin();
    }
  };

  const handleKeyUp = (e) => {
    keyEventsRef.current.push({
      type: "up",
      key: e.key,
      time: e.timeStamp,
    });
  };

  /* ================= LOGIN ================= */
  const handleLogin = async () => {
  if (!email || !password) return;

  const features = extract31Features(keyEventsRef.current);

  try {
    const result = await loginUser({
      "userEmail":email,
      "password":password,
      "features":features,
    });


    console.log("✅ [Authentication Result]", result);

    if (result.status === "success") {

      localStorage.setItem("userId",result.userId);

      // ===== STEP-UP CHECK =====
      if (result.stepUp && result.stepUp.required) {

        setStatus("suspicious");

        // store sessionId if needed later
        sessionStorage.setItem("sessionId", result.sessionId);

        // navigate to security question page
        setTimeout(() => {
          navigate("/security-question", {
            state: {
              question: result.stepUp.question,
              sessionId: result.sessionId,
            },
          });
        }, 1200);

      } else {
        // ===== NORMAL DECISION =====
        const decisionCode = result.decision.statusCode;

        if (decisionCode === "genuine") {
          setStatus("genuine");
          setTimeout(() => navigate("/dashboard"), 1200);
        } else {
          setStatus("deny");
        }
      }

    } else {
      console.error("❌ Authentication Failed", result);
      setStatus("deny");
    }

  } catch (err) {
    console.error("❌ Network/Auth Error", err);
    setStatus("deny");
  }

  keyEventsRef.current = [];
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
          Secret Vault GuardX
        </Typography>

        <Typography
          sx={{
            color: "#6B7280",
            maxWidth: 420,
            lineHeight: 1.6,
            mb: 4,
          }}
        >
          A premium authentication system that protects sensitive assets using
          quantum-driven behavioural intelligence and adaptive trust evaluation.
        </Typography>

        {[
          "Continuous Behavioural Authentication",
          "Quantum-Inspired Trust Scoring",
          "Risk-Based Access Control",
          "Secure Digital Workspace",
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
            Login
          </Typography>

          <Typography
            align="center"
            sx={{ fontSize: 14, color: "#6B7280", mb: 3 }}
          >
            Access your secure workspace
          </Typography>

          <Typography fontSize={14} mb={0.5}>
            Email
          </Typography>
          <TextField
            fullWidth
            size="small"
            placeholder="user@securevault.com"
            sx={{ mb: 2 }}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onKeyDown={handleKeyDown}
            onKeyUp={handleKeyUp}
          />

          <Typography fontSize={14} mb={0.5}>
            Password
          </Typography>
          <TextField
            fullWidth
            size="small"
            type="password"
            placeholder="••••••••"
            sx={{ mb: 2 }}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyDown={handleKeyDown}
            onKeyUp={handleKeyUp}
          />

          <Button
            fullWidth
            sx={{
              mt: 1,
              py: 1.3,
              backgroundColor: "#C9A24D",
              color: "#fff",
              textTransform: "none",
              "&:hover": {
                backgroundColor: "#9E7C2F",
              },
            }}
            onClick={handleLogin}
          >
            Login Securely
          </Button>

          {status && (
            <Box
              sx={{
                mt: 2,
                textAlign: "center",
                fontSize: 14,
                p: 1.2,
                borderRadius: 2,
                backgroundColor:
                  status === "genuine"
                    ? "rgba(47,133,90,0.1)"
                    : status === "suspicious"
                    ? "rgba(214,158,46,0.15)"
                    : "rgba(155,44,44,0.12)",
                color:
                  status === "genuine"
                    ? "#2F855A"
                    : status === "suspicious"
                    ? "#D69E2E"
                    : "#9B2C2C",
              }}
            >
              {status === "genuine" && "✅ Genuine User. Full Access Granted."}
              {status === "suspicious" &&
                "⚠️ Suspicious Behaviour. Security Question Required."}
              {status === "deny" &&
                "❌ Access Denied. Behaviour Mismatch."}
            </Box>
          )}

          {/* REGISTER LINK */}
<Typography
  align="center"
  sx={{
    fontSize: 13,
    color: "#6B7280",
    mt: 3,
  }}
>
  New here?{" "}
  <Box
    component="span"
    sx={{
      color: "#C9A24D",
      cursor: "pointer",
      fontWeight: 500,
      "&:hover": {
        textDecoration: "underline",
      },
    }}
    onClick={() => navigate("/register")}
  >
    Register
  </Box>
</Typography>


          <Typography
            align="center"
            sx={{ fontSize: 12, color: "#6B7280", mt: 2 }}
          >
            Protected by Behavioural Intelligence
          </Typography>
        </Box>
      </Box>
    </Box>
  );
}

/* ================= FEATURE EXTRACTION ================= */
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
    if (ups[i - 1]) ud.push(downs[i].time - ups[i - 1].time);
  }

  // Down-Down (10)
  for (let i = 1; i < downs.length && dd.length < 10; i++) {
    dd.push(downs[i].time - downs[i - 1].time);
  }

  return [...hold, ...ud, ...dd];
}
