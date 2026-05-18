import { useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import axios from "axios";

function Applicants() {
  const { jobId } = useParams();
  const [applicants, setApplicants] = useState([]);

  useEffect(() => {
    axios
      .get(`http://localhost:5000/employer/applicants/${jobId}`)
      .then(res => setApplicants(res.data))
      .catch(err => console.error(err));
  }, [jobId]);

  return (
    <div>
      <h2>Applicants</h2>

      {applicants.length === 0 && <p>No applicants yet</p>}

      {applicants.map(app => (
        <div key={app.application_id} className="applicant-card">
          <p><strong>Email:</strong> {app.email}</p>
          <p><strong>Status:</strong> {app.status}</p>
          <p><strong>Applied:</strong> {app.applied_at}</p>
        </div>
      ))}
    </div>
  );
}

export default Applicants;
