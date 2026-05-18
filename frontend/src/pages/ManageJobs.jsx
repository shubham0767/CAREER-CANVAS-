import { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import "./Dashboard.css";

function ManageJobs() {
  const [jobs, setJobs] = useState([]);
  const email = localStorage.getItem("email");
  const navigate = useNavigate();

  // 🔹 Fetch Employer Jobs
  useEffect(() => {
    if (!email) return;

    axios
      .get(`http://localhost:5000/employer/jobs?email=${email}`)
      .then((res) => setJobs(res.data))
      .catch((err) => console.error("Error fetching jobs:", err));
  }, [email]);

  // 🔹 Delete Job
  const handleDelete = async (jobId) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this job?"
    );

    if (!confirmDelete) return;

    try {
      await axios.delete(
        `http://localhost:5000/employer/job/${jobId}`,
        {
          data: { email }, // sending email for verification
        }
      );

      // Remove job from UI
      setJobs((prevJobs) =>
        prevJobs.filter((job) => job.id !== jobId)
      );

      alert("Job deleted successfully ✅");
    } catch (error) {
      console.error("Delete error:", error);
      alert("Failed to delete job ❌");
    }
  };

  return (
    <div className="dashboards">
      <h1 className="page-title">Your Jobs</h1>

      {jobs.length > 0 ? (
        <div className="dashboard-cards">
          {jobs.map((job) => (
            <div key={job.id} className="dashboard-card job-card">
              <h3 className="job-title">{job.job_title}</h3>
              <p className="job-location">{job.location}</p>

              <span className={`job-status ${job.status}`}>
                {job.status}
              </span>

              {/* Admin message if rejected */}
              {job.status === "rejected" && job.admin_message && (
                <div className="admin-message">
                  <strong>Admin Message</strong>
                  <p>{job.admin_message}</p>
                </div>
              )}

              <button
                className="primary-btn"
                onClick={() =>
                  navigate(`/employer/applicants/${job.id}`)
                }
              >
                View Applicants
              </button>

              <button
                className="delete-btn"
                onClick={() => handleDelete(job.id)}
              >
                Delete Job
              </button>
            </div>
          ))}
        </div>
      ) : (
        <p className="page-message">
          You haven’t posted any jobs yet.
        </p>
      )}
    </div>
  );
}

export default ManageJobs;