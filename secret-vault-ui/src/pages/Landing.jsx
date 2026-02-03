import { Box, Button, Typography, Container } from "@mui/material";
import { useNavigate } from "react-router-dom";

export default function Landing() {
  const navigate = useNavigate();

  return (
    <Box
      sx={{
        minHeight: "100vh",
        background: "linear-gradient(180deg, #F6F1E6 0%, #FAFAF8 70%)",
      }}
    >
      {/* ================= HERO ================= */}
      <Container sx={{ py: 14 }}>
        <Typography variant="h1" gutterBottom sx={{ fontWeight: 500 }}>
          Secret Vault GuardX
        </Typography>

        <Typography
          color="text.secondary"
          sx={{ maxWidth: 700, fontSize: 18 }}
        >
          Quantum-driven behavioural authentication that continuously verifies
          user identity using interaction patterns, not just passwords.
        </Typography>

        <Button
          variant="contained"
          size="large"
          sx={{ mt: 5 }}
          onClick={() => navigate("/login")}
        >
          Try Demo
        </Button>
      </Container>

      {/* ================= SECTION 1 ================= */}
      <Container sx={{ py: 14 }}>
  <Typography
    variant="h2"
    gutterBottom
    align="right"
  >
    Why Authentication Needs to Change
  </Typography>

  <Typography
    color="text.secondary"
    sx={{ maxWidth: 800, fontSize: 17, ml: "auto" }}
    align="right"
    paragraph
  >
    Traditional authentication systems rely on static credentials such as
    passwords and one-time verification. Once a user is authenticated, the
    system assumes the session is trustworthy, even if the credentials are
    compromised.
  </Typography>

  <Typography
    color="text.secondary"
    sx={{ maxWidth: 800, fontSize: 17, ml: "auto" }}
    align="right"
  >
    This approach leaves modern applications vulnerable to phishing,
    credential theft, and session hijacking attacks.
  </Typography>
</Container>


      {/* ================= SECTION 2 ================= */}
      <Container sx={{ py: 14 }}>
        <Typography variant="h2" gutterBottom>
          Behavioural Authentication
        </Typography>

        <Typography
          color="text.secondary"
          sx={{ maxWidth: 800, fontSize: 17 }}
          paragraph
        >
          Secret Vault GuardX introduces behavioural authentication, where the system
          learns how users interact with the application by observing typing
          rhythm, interaction timing, and navigation patterns.
        </Typography>

        <Typography
          color="text.secondary"
          sx={{ maxWidth: 800, fontSize: 17 }}
        >
          Authentication is no longer a one-time decision but a continuous
          process that adapts in real time.
        </Typography>
      </Container>

      {/* ================= SECTION 3 ================= */}
      <Container sx={{ py: 14 }}>
  <Typography
    variant="h2"
    gutterBottom
    align="right"
  >
    Quantum-Inspired Trust Evaluation
  </Typography>

  <Typography
    color="text.secondary"
    sx={{ maxWidth: 800, fontSize: 17, ml: "auto" }}
    align="right"
    paragraph
  >
    Instead of binary authentication outcomes, Secret Vault GuardX evaluates user
    trust probabilistically using quantum-inspired scoring mechanisms.
  </Typography>

  <Typography
    color="text.secondary"
    sx={{ maxWidth: 800, fontSize: 17, ml: "auto" }}
    align="right"
  >
    This enables adaptive responses such as limited access, secondary
    verification, or session termination based on risk.
  </Typography>
</Container>

      {/* ================= SECTION 4 ================= */}
      <Container sx={{ py: 14 }}>
        <Typography variant="h2" gutterBottom>
          How Users Experience Secret Vault GuardX
        </Typography>

        <Typography
          color="text.secondary"
          sx={{ maxWidth: 800, fontSize: 17 }}
          paragraph
        >
          Users begin by registering and typing their password multiple times,
          allowing the system to learn behavioural patterns unique to them.
        </Typography>

        <Typography
          color="text.secondary"
          sx={{ maxWidth: 800, fontSize: 17 }}
        >
          During login and throughout the session, the system continuously
          verifies identity without interrupting the user experience.
        </Typography>
      </Container>

      {/* ================= CTA ================= */}
 <Container sx={{ py: 16 }}>
  <Typography
    variant="h2"
    gutterBottom
    align="right"
  >
    Try the Live Demonstration
  </Typography>

  <Typography
    color="text.secondary"
    sx={{ maxWidth: 700, fontSize: 18, ml: "auto" }}
    align="right"
  >
    Experience how behavioural authentication adapts to your interaction
    patterns in real time.
  </Typography>

  <Box sx={{ display: "flex", justifyContent: "flex-end" }}>
    <Button
      variant="contained"
      size="large"
      sx={{ mt: 5 }}
      onClick={() => navigate("/login")}
    >
      Start Demo
    </Button>
  </Box>
</Container>

      {/* ================= FOOTER ================= */}
      <Box sx={{ py: 6 }}>
        <Container>
          <Typography sx={{ fontWeight: 500 }}>
            Secret Vault GuardX
          </Typography>
          <Typography sx={{ color: "text.secondary", mt: 1 }}>
            Quantum-Driven Behavioural Authentication System
          </Typography>
          <Typography sx={{ color: "text.secondary", mt: 1 }}>
            © {new Date().getFullYear()} Secret Vault GuardX
          </Typography>
        </Container>
      </Box>
    </Box>
  );
}
