import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

function AdminPortal() {
  const navigate = useNavigate();
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    const loggedIn = localStorage.getItem("adminLoggedIn") === "true"; 
    if (!loggedIn) {
      navigate("/"); 
    } else {
      setIsAdmin(true);
    }
  }, [navigate]);

  if (!isAdmin) return null; 

  return (
    <div style={{ padding: "50px", textAlign: "center" }}>
      <h1>Welcome to Admin Portal</h1>
      <p>Quick links to admin pages:</p>

      <div style={{ marginTop: "30px", display: "flex", justifyContent: "center", gap: "20px" }}>
        <button
          onClick={() => navigate("/admin/dashboard")}
          style={{ padding: "15px 25px", cursor: "pointer" }}
        >
          Dashboard
        </button>

        <button
          onClick={() => navigate("/admin/jobs")}
          style={{ padding: "15px 25px", cursor: "pointer" }}
        >
          Jobs
        </button>
      </div>
    </div>
  );
}

export default AdminPortal;
