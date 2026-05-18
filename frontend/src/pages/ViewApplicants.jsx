import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { toast } from "react-toastify";
import "./Dashboard.css";

function ViewApplicants() {
  const { jobId } = useParams();
  const [applicants, setApplicants] = useState([]);
  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await fetch(
          `http://localhost:5000/employer/applicants/${jobId}`
        );
        const data = await res.json();
        setApplicants(data || []);

        const jobRes = await fetch(
          `http://localhost:5000/jobs/${jobId}`
        );
        const jobData = await jobRes.json();
        setJob(jobData);

        setLoading(false);
      } catch (err) {
        console.error("Error fetching applicants or job:", err);
        setLoading(false);
      }
    };

    fetchData();
  }, [jobId]);

  const updateStatus = async (applicationId, status) => {
    const confirmAction = window.confirm(
      status === "Accepted"
        ? "Are you sure you want to ACCEPT this applicant?"
        : "Are you sure you want to REJECT this applicant?"
    );
    if (!confirmAction) return;

    try {
      await fetch("http://localhost:5000/applications/status", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          application_id: applicationId,
          status, 
        }),
      });

      setApplicants((prev) =>
        prev.map((app) =>
          app.application_id === applicationId
            ? { ...app, status }
            : app
        )
      );

      status === "accepted"
        ? toast.success("Applicant accepted successfully 🎉")
        : toast.warn("Applicant rejected ❌");
    } catch (err) {
      console.error("Status update failed", err);
      toast.error("Failed to update status. Try again.");
    }
  };

  if (loading) return <p className="page-message">Loading applicants...</p>;
  if (!job) return <p className="page-message">Job not found.</p>;

  return (
    <div className="dashboards">
      <h1>Applicants for Job: {job.job_title}</h1>

      {applicants.length === 0 ? (
        <p className="page-message">No applicants for this job yet.</p>
      ) : (
        <div className="dashboard-cards">
          {applicants.map((app) => (
            <div
              key={app.application_id}
              className="dashboard-card"
            >
              <p><strong>Email:</strong> {app.email}</p>
              <p><strong>Contact:</strong> {app.phone || "N/A"}</p>
              <p><strong>Skills:</strong> {app.skills || "N/A"}</p>
              <p>
                <strong>Applied On:</strong>{" "}
                {new Date(app.applied_at).toLocaleString()}
              </p>
              <p>
                <strong>Status:</strong>{" "}
                <span className={`status ${app.status}`}>
                  {app.status}
                </span>
              </p>

              {(!app.status || app.status === "pending") && (
               <div className="applicant-actions">
                  <button
                    onClick={() =>
                      updateStatus(app.application_id, "accepted")
                    }
                    className="btn-accept"
                  >
                    Accept
                  </button>

                  <button
                    onClick={() =>
                      updateStatus(app.application_id, "rejected")
                    }
                    className="btn-reject"
                    style={{ marginLeft: "10px" }}
                  >
                    Reject
                  </button>
                </div>
              )}

              {app.resume ? (
                <a
                  href={`http://localhost:5000/resume/${app.user_id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="resume-link"
                >
                  📄 View Resume
                </a>
              ) : (
                <p>Resume: Not uploaded</p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default ViewApplicants;
