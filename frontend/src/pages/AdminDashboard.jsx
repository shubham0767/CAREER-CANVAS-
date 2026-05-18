import React, { useEffect, useState } from "react";
import { toast } from "react-toastify";

function AdminDashboard() {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);

  // Fetch pending jobs
  const fetchPendingJobs = async () => {
    try {
      const res = await fetch("http://localhost:5000/admin/jobs/pending");
      const data = await res.json();
      setJobs(data);
      setLoading(false);
    } catch (err) {
      console.error(err);
      toast.error("Failed to fetch pending jobs");
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPendingJobs();
  }, []);

  // Approve or Reject job (no message)
  const handleJobAction = async (id, action) => {
    try {
      const res = await fetch(
        `http://localhost:5000/admin/jobs/${id}/status`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            status: action,
          }),
        }
      );

      if (res.ok) {
        toast.success(`Job ${action} successfully!`);
        setJobs((prev) => prev.filter((job) => job.id !== id));
      } else {
        toast.error("Failed to update job status");
      }
    } catch (err) {
      console.error(err);
      toast.error("Error updating job status");
    }
  };

  if (loading) {
    return <p className="page-message">Loading pending jobs...</p>;
  }

  return (
    <div className="dashboards">
      <h1>Admin Dashboard</h1>

      {jobs.length === 0 ? (
        <p className="page-message">No pending jobs to approve or reject</p>
      ) : (
        <div className="dashboard-cards">
          {jobs.map((job) => (
            <div key={job.id} className="dashboard-card">
              <div>
                <h3>{job.job_title}</h3>
                <p><strong>Company:</strong> {job.company}</p>
                <p><strong>Category:</strong> {job.category}</p>
                <p><strong>Location:</strong> {job.location}</p>
                <p style={{ marginTop: "10px", fontSize: "14px" }}>
                  {job.description}
                </p>
              </div>

              <div style={{ display: "flex", gap: "12px", marginTop: "20px" }}>
                <button
                  onClick={() => handleJobAction(job.id, "approved")}
                >
                  ✅ Approve
                </button>

                <button
                  onClick={() => handleJobAction(job.id, "rejected")}
                  style={{
                    background: "linear-gradient(135deg, #ef4444, #dc2626)",
                  }}
                >
                  ❌ Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <button
        className="logout-btn"
        onClick={() => {
          localStorage.removeItem("adminLoggedIn");
          window.location.href = "/admin/login";
        }}
      >
        Logout
      </button>
    </div>
  );
}

export default AdminDashboard;