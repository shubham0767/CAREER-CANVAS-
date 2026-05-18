import React, { useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";

function AdminJobs() {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchJobs = async () => {
    try {
      const res = await axios.get(
        "http://localhost:5000/admin/jobs/pending"
      );
      setJobs(res.data);
    } catch (err) {
      console.error(err);
      toast.error("Failed to fetch jobs");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchJobs();
  }, []);

  const handleAction = async (jobId, status) => {
    try {
      await axios.put(
        `http://localhost:5000/admin/jobs/${jobId}/status`,
        { status }
      );

      toast.success(`Job ${status} successfully`);
      setJobs(prev => prev.filter(job => job.id !== jobId));
    } catch (err) {
      console.error(err);
      toast.error("Failed to update job");
    }
  };

  if (loading) {
    return <p className="loading-text">Loading jobs...</p>;
  }

  return (
    <div className="jobs-page-container">
      <div className="jobs-header">
        <h2>
          Pending Jobs <span>for Verification</span>
        </h2>
      </div>

      {jobs.length === 0 ? (
        <p className="no-results">No pending jobs</p>
      ) : (
        <div className="job-grid">
          {jobs.map(job => (
            <div key={job.id} className="job-card">
              
              <div className="card-content">
                <h3>{job.job_title}</h3>
                <p className="company-name">{job.company}</p>

                <div className="job-details">
                  <span>📂 {job.category}</span>
                  <span>📍 {job.location}</span>
                </div>

                <p style={{ marginTop: "14px", fontSize: "14px", color: "#475569" }}>
                  <strong>Employer:</strong> {job.employer_name}
                  <br />
                  <small>{job.employer_email}</small>
                </p>
              </div>

              <div style={{ display: "flex", gap: "12px", marginTop: "22px" }}>
                <button
                  className="apply-btn"
                  onClick={() => handleAction(job.id, "approved")}
                >
                  ✅ Approve
                </button>

                <button
                  className="apply-btn"
                  style={{ background: "#ef4444" }}
                  onClick={() => handleAction(job.id, "rejected")}
                >
                  ❌ Reject
                </button>
              </div>

            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default AdminJobs;