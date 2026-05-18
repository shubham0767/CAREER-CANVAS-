import React, { useEffect, useState } from "react";
import "./Dashboard.css";

function AppliedJobs({ refreshKey }) {
  const user = JSON.parse(localStorage.getItem("user"));

  const [appliedJobs, setAppliedJobs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?.id) {
      setAppliedJobs([]);
      setLoading(false);
      return;
    }

    setLoading(true);

    fetch(`http://localhost:5000/applied-jobs?user_id=${user.id}`)
      .then(res => res.json())
      .then(data => {
        setAppliedJobs(Array.isArray(data) ? data : []);
        setLoading(false);
      })
      .catch(err => {
        console.error("Error fetching applied jobs:", err);
        setAppliedJobs([]);
        setLoading(false);
      });
  }, [user?.id, refreshKey]);

  if (loading) {
    return <p className="page-message">Loading applied jobs...</p>;
  }

  if (!user) {
    return <p className="page-message">Please login to view applied jobs.</p>;
  }

  if (appliedJobs.length === 0) {
    return <p className="page-message">No applied jobs yet.</p>;
  }

  return (
    <div className="applied-page">
      <div className="applied-container">
        <h2 className="applied-title">
          Applied Jobs ({appliedJobs.length})
        </h2>

        <div className="applied-list">
          {appliedJobs.map(job => {
            const statusText = job.status || "applied";
            const statusClass = statusText.toLowerCase();

            return (
              <div key={job.application_id} className="applied-card">
                
                {/* Job Title */}
                <h3 className="job-title">{job.job_title}</h3>

                {/* Company Name */}
                <p className="company-name">
                  🏢 {job.company_name || "Unknown Company"}
                </p>

                {/* Location + Status */}
                <div className="job-meta">
                  <span>📍 {job.location || "N/A"}</span>

                  <span className={`job-status ${statusClass}`}>
                    {statusText}
                  </span>
                </div>

                {/* Show employer contact only if accepted */}
                {statusText.toLowerCase() === "accepted" && job.employer_email && (
                  <div className="employer-contact">
                    📧 Contact Employer:{" "}
                    <a href={`mailto:${job.employer_email}`}>
                      {job.employer_email}
                    </a>
                  </div>
                )}

                {/* Applied Date */}
                <div className="applied-date">
                  Applied on:{" "}
                  {job.applied_at
                    ? new Date(job.applied_at).toLocaleDateString("en-IN")
                    : "N/A"}
                </div>

              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default AppliedJobs;