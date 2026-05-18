import { useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import "./register.css";

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [showSuccess, setShowSuccess] = useState(false); // ✅ NEW

  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!email || !password) {
      setMessage("Email and password are required");
      return;
    }

    try {
      const res = await axios.post("http://127.0.0.1:5000/login", {
        email,
        password,
      });

      const user = res.data.user || res.data;

      if (!user || !user.role) {
        setMessage("Login failed. Invalid response.");
        return;
      }

      localStorage.setItem("user", JSON.stringify(user));
      localStorage.setItem("email", user.email);
      localStorage.setItem("role", user.role);

      // ✅ SHOW SUCCESS ANIMATION
      setShowSuccess(true);

      // ✅ DELAY NAVIGATION (same logic, just delayed)
      setTimeout(() => {
        if (user.role === "user") {
          navigate("/");
        } else if (user.role === "employer") {
          navigate("/");
        }
      }, 2000);

    } catch (error) {
      setMessage(
        error.response?.data?.message || "Invalid email or password"
      );
    }
  };

  // ✅ SUCCESS SCREEN (no new page)
  if (showSuccess) {
    return (
      <div className="success-container">
        <div className="card">
          <div className="checkmark">✓</div>
          <h2>Login Successful</h2>
          <p>Welcome back!</p>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="container">
        <h2>Login</h2>

        <form onSubmit={handleSubmit}>
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          <button type="submit">Login</button>
        </form>

        {message && <p className="msg">{message}</p>}

        <p>
          Don’t have an account? <a href="/register">Register</a>
        </p>

        <p>
          <a href="/forgot-password">Forgot Password</a>
        </p>
      </div>
    </div>
  );
}

export default Login;