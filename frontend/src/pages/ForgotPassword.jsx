import axios from "axios";
import { useState } from "react";
import "./register.css";

function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);

  const validateEmail = (value) => {
    const trimmed = value.trim();

    if (!trimmed) return "Email is required";

    const emailRegex =
      /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[A-Za-z]{2,}$/;

    if (!emailRegex.test(trimmed))
      return "Please enter a valid email address";

    if (trimmed.length > 100)
      return "Email is too long";

    return null;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMsg("");

    const validationError = validateEmail(email);
    if (validationError) {
      setMsg(validationError);
      return;
    }

    try {
      setLoading(true);

      const res = await axios.post(
        "http://127.0.0.1:5000/forgot-password",
        { email: email.trim() }
      );

      setMsg(res.data.message);

      // ✅ Store email for reset page
      if (res.data.message === "Email verified. You can reset password") {
        localStorage.setItem("resetEmail", email.trim());
      }

    } catch (err) {
      if (err.response) {
        setMsg(err.response.data?.message || "Request failed");
      } else {
        setMsg("No response from server.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page">
      <div className="container">
        <h2>Forgot Password</h2>

        <form onSubmit={handleSubmit} noValidate>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Enter your registered email"
          />

          <button type="submit" disabled={loading}>
            {loading ? "Verifying..." : "Verify E-mail"}
          </button>
        </form>

        {msg && (
          <p className="message">
            {msg === "Email verified. You can reset password" ? (
              <>
                {msg}{" "}
                <a href="/reset-password">Reset Password</a>
              </>
            ) : (
              msg
            )}
          </p>
        )}
      </div>
    </div>
  );
}

export default ForgotPassword;