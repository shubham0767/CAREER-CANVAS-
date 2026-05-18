import axios from "axios";
import { useState } from "react";
import "./register.css";

function ResetPassword() {
  const [pass1, setPass1] = useState("");
  const [pass2, setPass2] = useState("");
  const [msg, setMsg] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (pass1 !== pass2) {
      setMsg("Passwords do not match");
      return;
    }

    if (pass1.length < 6) {
      setMsg("Password must be at least 6 characters");
      return;
    }

    try {
      const email = localStorage.getItem("resetEmail");

      const res = await axios.post(
        "http://127.0.0.1:5000/reset-password",
        {
          email: email,
          password: pass1,
        }
      );

      setMsg(res.data.message);

      // Optional: clear stored email after success
      if (res.data.message === "Password updated successfully") {
        localStorage.removeItem("resetEmail");
      }

    } catch (err) {
      setMsg(err.response?.data?.message || "Error updating password");
    }
  };

  return (
    <div className="page">
      <div className="container">
        <h2>Reset Password</h2>

        <form onSubmit={handleSubmit}>
          <input
            type="password"
            placeholder="New Password"
            value={pass1}
            onChange={(e) => setPass1(e.target.value)}
          />
          <input
            type="password"
            placeholder="Confirm Password"
            value={pass2}
            onChange={(e) => setPass2(e.target.value)}
          />

          <button type="submit">Reset Password</button>
        </form>

        {msg && <p>{msg}</p>}
      </div>
    </div>
  );
}

export default ResetPassword;