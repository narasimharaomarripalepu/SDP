import {
  Box,
  Typography,
  Button,
  TextField,
} from "@mui/material";
import { useRef, useEffect, useState} from "react";
import { useNavigate } from "react-router-dom";

export default function Dashboard() {
  const homeRef = useRef(null);
  const packagesRef = useRef(null);
  const contactRef = useRef(null);
  const footerRef = useRef(null);
  const navigate = useNavigate();

  const [active, setActive] = useState("home");
  const [showNav, setShowNav] = useState(true);

  const scrollTo = (ref, name) => {
    ref.current.scrollIntoView({ behavior: "smooth" });
    setActive(name);
  };

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            if (entry.target === homeRef.current) setActive("home");
            if (entry.target === packagesRef.current) setActive("packages");
            if (entry.target === contactRef.current) setActive("contact");
            if (entry.target === footerRef.current) setShowNav(false);
          } else {
            if (entry.target === footerRef.current) setShowNav(true);
          }
        });
      },
      { threshold: 0.4 }
    );

    [homeRef, packagesRef, contactRef, footerRef].forEach(
      (ref) => ref.current && observer.observe(ref.current)
    );

    return () => observer.disconnect();
  }, []);

  return (
    <Box sx={{ backgroundColor: "#FAFAF8" }}>

      {/* ================= HOME ================= */}
     <Box
  ref={homeRef}
  sx={{
    py: 18,
    px: { xs: 3, md: 10 },
    display: "grid",
    gridTemplateColumns: { xs: "1fr", md: "1.2fr 0.8fr" },
    gap: 10,
    alignItems: "center",
  }}
>
  {/* LEFT CONTENT */}
  <Box>
    <Typography
      sx={{
        fontFamily: "Playfair Display, serif",
        fontSize: 52,
        lineHeight: 1.1,
        mb: 3,
      }}
    >
      Enterprise Authentication
      <br />
      Reimagined
    </Typography>

    <Box
      sx={{
        width: 80,
        height: 3,
        backgroundColor: "#C9A24D",
        mb: 4,
      }}
    />

    <Typography
      sx={{
        color: "#6B7280",
        fontSize: 19,
        maxWidth: 720,
        mb: 4,
      }}
    >
      Secret Vault GuardX secures modern digital systems using continuous behavioural
      authentication and quantum-inspired trust evaluation — moving beyond
      static passwords and one-time verification.
    </Typography>

    <Typography sx={{ fontSize: 15, color: "#6B7280" }}>
      Designed for environments where security failures are not an option.
    </Typography>
  </Box>

  {/* RIGHT VISUAL METRICS */}
  <Box
    sx={{
      display: "grid",
      gridTemplateColumns: "1fr",
      gap: 4,
    }}
  >
    {[
      { value: "50+", label: "Enterprise Clients" },
      { value: "99.9%", label: "Authentication Accuracy" },
      { value: "24/7", label: "Continuous Identity Monitoring" },
    ].map((item) => (
      <Box key={item.label}>
        <Typography
          sx={{
            fontSize: 40,
            fontWeight: 600,
            color: "#C9A24D",
          }}
        >
          {item.value}
        </Typography>
        <Typography sx={{ fontSize: 14, color: "#6B7280" }}>
          {item.label}
        </Typography>
      </Box>
    ))}
  </Box>
</Box>

      {/* ================= PACKAGES ================= */}
      <Box
        ref={packagesRef}
        sx={{
          py: 16,
          px: { xs: 3, md: 10 },
          background:
            "linear-gradient(180deg, #F6F1E6 0%, #FAFAF8 100%)",
        }}
      >
        <Typography
          sx={{
            fontFamily: "Playfair Display, serif",
            fontSize: 36,
            mb: 6,
          }}
        >
          Pricing & Packages
        </Typography>

        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", md: "repeat(3, 1fr)" },
            gap: 4,
          }}
        >
          {[
            {
              title: "Starter",
              price: "₹9,999 / year",
              desc: [
                "Behaviour-based login protection",
                "Single application",
                "Standard support",
              ],
            },
            {
              title: "Professional",
              price: "₹29,999 / year",
              desc: [
                "Advanced trust scoring",
                "Multiple applications",
                "Priority support",
              ],
            },
            {
              title: "Enterprise",
              price: "Custom",
              desc: [
                "Quantum-inspired engine",
                "Unlimited scale",
                "Dedicated security team",
              ],
            },
          ].map((pkg) => (
            <Box
              key={pkg.title}
              sx={{
                backgroundColor: "#FFFFFF",
                p: 4,
                borderRadius: 3,
                border: "1px solid #E5E7EB",
                boxShadow: "0 10px 25px rgba(0,0,0,0.06)",
              }}
            >
              <Typography sx={{ fontSize: 22, mb: 1 }}>
                {pkg.title}
              </Typography>

              <Typography
                sx={{
                  color: "#C9A24D",
                  fontSize: 20,
                  fontWeight: 600,
                  mb: 2,
                }}
              >
                {pkg.price}
              </Typography>

              {pkg.desc.map((d) => (
                <Typography
                  key={d}
                  sx={{ color: "#6B7280", fontSize: 14, mb: 1 }}
                >
                  • {d}
                </Typography>
              ))}
            </Box>
          ))}
        </Box>
      </Box>

      {/* ================= CONTACT ================= */}
      <Box ref={contactRef} sx={{ py: 16, px: { xs: 3, md: 10 } }}>
        <Typography
          sx={{
            fontFamily: "Playfair Display, serif",
            fontSize: 36,
            mb: 4,
          }}
        >
          Become a Secret Vault GuardX Partner
        </Typography>

        <Typography sx={{ color: "#6B7280", maxWidth: 720, mb: 4 }}>
          Partner with Secret Vault GuardX to deploy adaptive authentication across
          your organization or client ecosystem.
        </Typography>

        <Box sx={{ maxWidth: 420 }}>
          <TextField fullWidth label="Company Name" size="small" sx={{ mb: 2 }} />
          <TextField fullWidth label="Email" size="small" sx={{ mb: 2 }} />
          <TextField fullWidth label="Contact Number" size="small" sx={{ mb: 3 }} />

          <Button
            sx={{
              py: 1.3,
              backgroundColor: "#C9A24D",
              color: "#fff",
              textTransform: "none",
              "&:hover": {
                backgroundColor: "#9E7C2F",
              },
            }}
          >
            Submit Details
          </Button>
        </Box>
      </Box>

      {/* ================= FOOTER ================= */}
      <Box
        ref={footerRef}
        sx={{ py: 5, textAlign: "center", color: "#6B7280" }}
      >
        © {new Date().getFullYear()} Secret Vault GuardX · Quantum-Driven Behavioural Authentication
      </Box>

      {/* ================= FLOATING NAV ================= */}
      {showNav && (
  <Box
    sx={{
      position: "fixed",
      bottom: 24,
      left: "50%",
      transform: "translateX(-50%)",
      backgroundColor: "#FFFFFF",
      px: 4,
      py: 1.5,
      borderRadius: 50,
      border: "1px solid #E5E7EB",
      boxShadow: "0 10px 25px rgba(0,0,0,0.12)",
      display: "flex",
      gap: 4,
      zIndex: 1000,
    }}
  >
    {[
      { name: "Home", key: "home", ref: homeRef },
      { name: "Packages", key: "packages", ref: packagesRef },
      { name: "Contact", key: "contact", ref: contactRef },
    ].map((item) => (
      <Typography
        key={item.key}
        onClick={() => scrollTo(item.ref, item.key)}
        sx={{
          cursor: "pointer",
          fontSize: 14,
          fontWeight: active === item.key ? 600 : 400,
          color: active === item.key ? "#C9A24D" : "#1F2933",
        }}
      >
        {item.name}
      </Typography>
    ))}

    {/* LOGOUT */}
    <Typography
      onClick={() => navigate("/")}
      sx={{
        cursor: "pointer",
        fontSize: 14,
        fontWeight: 500,
        color: "#9B2C2C",
        ml: 2,
        "&:hover": {
          textDecoration: "underline",
        },
      }}
    >
      Logout
    </Typography>
  </Box>
)}

    </Box>
  );
}
