from flask import Flask, request, jsonify
from flask_cors import CORS
import sqlite3
from werkzeug.security import generate_password_hash, check_password_hash
import os
from werkzeug.utils import secure_filename
from flask import send_from_directory
import bcrypt
from datetime import datetime
import smtplib
from email.message import EmailMessage

ADMIN_EMAIL = "sulepratik210@gmail.com"
EMAIL_PASSWORD = "xekwczrsflahnkmd"

app = Flask(__name__)
CORS(app, supports_credentials=True)

# ---------------- DATABASE ----------------

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.path.join(BASE_DIR, "database.db")

def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def create_tables():
    conn = get_db()
    cursor = conn.cursor()

    # USERS TABLE
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        role TEXT DEFAULT 'user',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP

    )
    """)

    # ADMIN TABLE (SINGLE ADMIN SYSTEM TABLE)
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS admin (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_login TIMESTAMP,
    action_log TEXT
);
    """)

    # JOBS TABLE
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS jobs (
       id INTEGER PRIMARY KEY AUTOINCREMENT,
       employer_id INTEGER,
       job_title TEXT NOT NULL,
       company TEXT NOT NULL,
       category TEXT NOT NULL,
       description TEXT NOT NULL,
       location TEXT,
       salary REAL,
       skills_required TEXT,
       status TEXT DEFAULT 'pending',
       date_posted TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
       FOREIGN KEY (employer_id) REFERENCES users(id)
);
""")

    # APPLICATIONS TABLE
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS applications (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        job_id INTEGER,
        user_id INTEGER,
        email TEXT NOT NULL,
        status TEXT DEFAULT 'pending',
        applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(job_id) REFERENCES jobs(id),
        FOREIGN KEY(user_id) REFERENCES users(id),
        UNIQUE (user_id, job_id)
    )
    """)

    # USER PROFILES TABLE
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS user_profiles (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER UNIQUE NOT NULL,
    full_name TEXT,
    phone TEXT,
    location TEXT,
    skills TEXT,
    experience TEXT,
    education TEXT,
    resume TEXT,
    FOREIGN KEY (user_id) REFERENCES users(id)
);
""")
    
    # CONTACT MESSAGES TABLE
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS contact_message (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(120) NOT NULL,
    subject VARCHAR(150) NOT NULL,
    message TEXT NOT NULL,
    created_at DATETIME
);

""")
    conn.commit()
    conn.close()

create_tables()

# ---------------- ROUTES ----------------

@app.route("/")
def home():
    return "Backend is running successfully"

# ---------------- ADMIN ROUTES ----------------

# Ensure admin exists
def ensure_admin():
    conn = get_db()
    admin = conn.execute("SELECT id FROM admin").fetchone()
    if not admin:
        conn.execute("INSERT INTO admin (action_log) VALUES ('Admin initialized')")
        conn.commit()
    conn.close()


# Admin login
@app.route("/admin/login", methods=["POST"])
def admin_login():
    data = request.json
    email = data.get("email", "").strip().lower()
    password = data.get("password")

    if not email or not password:
        return jsonify({"message": "Email and password required"}), 400

    conn = get_db()
    admin = conn.execute("SELECT * FROM admin WHERE email=?", (email,)).fetchone()
    conn.close()

    if not admin:
        return jsonify({"message": "Admin not found"}), 404

    if bcrypt.checkpw(password.encode(), admin["password"]):
        return jsonify({
            "message": "Login successful ✅",
            "admin": {"id": admin["id"], "email": admin["email"]}
        })
    else:
        return jsonify({"message": "Incorrect password"}), 401

# Admin register
@app.route("/admin/register", methods=["POST"])
def register_admin():
    data = request.json
    email = data.get("email", "").strip().lower()
    password = data.get("password")

    if not email or not password:
        return jsonify({"message": "Email and password required"}), 400

    hashed = bcrypt.hashpw(password.encode(), bcrypt.gensalt())
    conn = get_db()
    cursor = conn.cursor()

    existing = cursor.execute("SELECT * FROM admin WHERE email=?", (email,)).fetchone()
    if existing:
        conn.close()
        return jsonify({"message": "Admin already exists"}), 409

    cursor.execute(
        "INSERT INTO admin (email, password, action_log) VALUES (?, ?, ?)",
        (email, hashed, "Admin account created")
    )
    conn.commit()
    conn.close()

    return jsonify({"message": "Admin account created successfully ✅"})

# Fetch pending jobs
@app.route("/admin/jobs/pending", methods=["GET"])
def admin_get_pending_jobs():
    conn = get_db()
    conn.row_factory = sqlite3.Row
    jobs = conn.execute("""
        SELECT jobs.*, users.name AS employer_name, users.email AS employer_email
        FROM jobs
        JOIN users ON jobs.employer_id = users.id
        WHERE jobs.status='pending'
        ORDER BY jobs.date_posted DESC
    """).fetchall()
    conn.close()
    return jsonify([dict(job) for job in jobs])

# Update job status (approve/reject)
@app.route("/admin/jobs/<int:job_id>/status", methods=["PUT"])
def update_job_status(job_id):
    try:
        data = request.get_json()

        if not data:
            return jsonify({"message": "No data received"}), 400

        status = data.get("status", "").lower()

        if status not in ["approved", "rejected"]:
            return jsonify({"message": "Invalid status"}), 400

        conn = get_db()
        cursor = conn.cursor()

        # 🔥 Fetch job + employer email using JOIN
        job = cursor.execute("""
            SELECT jobs.job_title,
                   jobs.company,
                   users.email
            FROM jobs
            JOIN users ON jobs.employer_id = users.id
            WHERE jobs.id = ?
        """, (job_id,)).fetchone()

        if not job:
            conn.close()
            return jsonify({"message": "Job not found"}), 404

        # Update status
        cursor.execute(
            "UPDATE jobs SET status=? WHERE id=?",
            (status, job_id)
        )

        conn.commit()
        conn.close()

        send_job_status_email(
            job[2],   
            job[0],   
            job[1],  
            status
        )

        return jsonify({
            "message": f"Job {status} successfully & email sent ✅"
        }), 200

    except Exception as e:
        print("Admin status error:", e)
        return jsonify({"message": "Server error"}), 500
    
def send_job_status_email(employer_email, job_title, company_name, status):
    msg = EmailMessage()
    msg["From"] = ADMIN_EMAIL
    msg["To"] = employer_email

    if status == "approved":
        msg["Subject"] = "🎉 Your Job Has Been Approved"
        msg.set_content(f"""
Hello {company_name},

Your job posting "{job_title}" has been approved and is now visible to candidates.

You may start receiving applications soon.

Best regards,
Career Canvas Team
""")
    else:
        msg["Subject"] = "❌ Your Job Has Been Rejected"
        msg.set_content(f"""
Hello {company_name},

We regret to inform you that your job posting "{job_title}" has been rejected by our admin team.

This may be due to incomplete or incorrect information. We kindly request you to review the job details and resubmit it with the necessary updates.

For further assistance or clarification, please feel free to contact us at sulepratik210@gmail.com.
Best regards,
Career Canvas Team
""")

    with smtplib.SMTP_SSL("smtp.gmail.com", 465) as server:
        server.login(ADMIN_EMAIL, EMAIL_PASSWORD)
        server.send_message(msg)

@app.route("/jobs-debug")
def jobs_debug():
    conn = get_db()
    rows = conn.execute("SELECT id, job_title, status FROM jobs").fetchall()
    conn.close()
    return jsonify([dict(r) for r in rows])

# -------- REGISTER ----------
@app.route("/register", methods=["POST"])
def register():
    data = request.json
    name = data.get("name")
    email = data.get("email", "").strip().lower()
    password = data.get("password")
    role = data.get("role", "user")

    if not name or not email or not password:
        return jsonify({"message": "All fields required"}), 400

    conn = get_db()
    if conn.execute("SELECT * FROM users WHERE email=?", (email,)).fetchone():
        return jsonify({"message": "Email already exists"}), 409
    
    role = data.get("role", "user")


    conn.execute(
        "INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)",
        (name, email, generate_password_hash(password), role)
    )
    conn.commit()

    return jsonify({"message": "Registered successfully"}), 201

# -------- LOGIN ----------
@app.route("/login", methods=["POST"])
def login():
    data = request.json
    email = data.get("email")
    password = data.get("password")

    conn = get_db()
    user = conn.execute(
        "SELECT * FROM users WHERE email=?",
        (email,)
    ).fetchone()
    conn.close()

    if not user:
        return jsonify({"message": "Invalid credentials"}), 401

    # Check hashed password
    if not check_password_hash(user["password"], password):
        return jsonify({"message": "Invalid credentials"}), 401

    return jsonify({
        "message": "Login successful",
        "user": {
            "id": user["id"],
            "name": user["name"],
            "email": user["email"],
            "role": user["role"]
        }
    }), 200

# -------- FORGOT PASSWORD ----------
@app.route("/forgot-password", methods=["POST"])
def forgot_password():
    data = request.get_json()
    email = data.get("email")

    if not email:
        return jsonify({"message": "Email is required"}), 400

    conn = get_db()
    user = conn.execute(
        "SELECT * FROM users WHERE email=?",
        (email,)
    ).fetchone()

    if not user:
        return jsonify({"message": "Email not registered"}), 404

    return jsonify({
        "message": "Email verified. You can reset password"
    }), 200

# -------- RESET PASSWORD ----------
@app.route("/reset-password", methods=["POST"])
def reset_password():
    data = request.get_json()
    email = data.get("email")
    password = data.get("password")

    if not email:
        return jsonify({"message": "Email missing"}), 400

    if not password or len(password) < 6:
        return jsonify({"message": "Password too short"}), 400

    conn = get_db()
    user = conn.execute(
        "SELECT * FROM users WHERE email=?",
        (email,)
    ).fetchone()

    if not user:
        return jsonify({"message": "Invalid email"}), 404

    hashed = generate_password_hash(password)

    conn.execute(
        "UPDATE users SET password=? WHERE email=?",
        (hashed, email)
    )
    conn.commit()

    return jsonify({
        "message": "Password updated successfully"
    }), 200

# ---------------- CONTACT US ----------------
import smtplib
from email.message import EmailMessage

ADMIN_EMAIL = "sulepratik210@gmail.com"
EMAIL_PASSWORD = "xekwczrsflahnkmd"  

# ---------------- CONTACT US ----------------
@app.route('/contact', methods=['POST'])
def contact():
    data = request.get_json()

    if not data:
        return jsonify({"error": "Invalid data"}), 400

    try:
        conn = get_db()
        cursor = conn.cursor()

        cursor.execute("""
            INSERT INTO contact_message (name, email, subject, message, created_at)
            VALUES (?, ?, ?, ?, datetime('now'))
        """, (
            data.get('name'),
            data.get('email'),
            data.get('subject'),
            data.get('message')
        ))

        conn.commit()
        conn.close()

        send_contact_email(data)

        return jsonify({'message': 'Message sent successfully ✅'}), 201

    except Exception as e:
        print("Contact Error:", e)
        return jsonify({"message": "Message saved but email failed"}), 200

# ---------------- SEND CONTACT EMAIL (ADMIN) ----------------
def send_contact_email(data):
    msg = EmailMessage()
    msg["Subject"] = "📩 New Contact Message – Career Canvas"
    msg["From"] = ADMIN_EMAIL
    msg["To"] = ADMIN_EMAIL

    msg.set_content(f"""
New Contact Message Received

Name: {data.get('name')}
Email: {data.get('email')}
Subject: {data.get('subject')}

Message:
{data.get('message')}
""")

    with smtplib.SMTP_SSL("smtp.gmail.com", 465) as server:
        server.login(ADMIN_EMAIL, EMAIL_PASSWORD)
        server.send_message(msg)

# ---------------- JOBS (SEARCH + CATEGORY) ----------------
@app.route("/jobs", methods=["GET"])
def get_jobs():
    search = request.args.get("search", "").strip()
    category = request.args.get("category", "").strip()

    conn = get_db()
    query = "SELECT * FROM jobs WHERE status='approved'"
    params = []

    if search:
        query += """
            AND (LOWER(job_title) LIKE LOWER(?) OR
                 LOWER(description) LIKE LOWER(?) OR
                 LOWER(location) LIKE LOWER(?) OR
                 LOWER(company) LIKE LOWER(?))
        """
        like = f"%{search}%"
        params.extend([like, like, like, like])

    if category:
        query += " AND LOWER(category) LIKE LOWER(?)"
        params.append(f"%{category}%")

    jobs = conn.execute(query, params).fetchall()
    conn.close()
    return jsonify([dict(job) for job in jobs])

# ---------------- ADD JOB ----------------
@app.route("/job", methods=["POST"])
def add_job():
    try:
        data = request.get_json()
        print("Received data:", data)  # Debug log

        if not data:
            return jsonify({"message": "Invalid request, no data received"}), 400

        user_id = data.get("user_id")
        if not user_id:
            return jsonify({"message": "User ID missing"}), 400

        required_fields = ["job_title", "company", "category", "description"]

        for field in required_fields:
            if not data.get(field) or str(data.get(field)).strip() == "":
                return jsonify({
                    "message": f"{field.replace('_', ' ').title()} is required"
                }), 400

        if len(data.get("job_title")) < 3:
            return jsonify({"message": "Job title must be at least 3 characters"}), 400

        if len(data.get("description")) < 20:
            return jsonify({"message": "Job description must be at least 20 characters"}), 400

        salary = data.get("salary")
        if salary and not str(salary).replace(".", "").isdigit():
            return jsonify({"message": "Salary must be numeric"}), 400

        conn = get_db()
        cursor = conn.cursor()

        employer = cursor.execute(
            "SELECT role FROM users WHERE id=?", (user_id,)
        ).fetchone()

        if not employer:
            conn.close()
            return jsonify({"message": "User not found"}), 404

        if employer["role"] != "employer":
            conn.close()
            return jsonify({"message": "Only employers can post jobs"}), 403
        
        cursor.execute("""
            INSERT INTO jobs (
                job_title, company, category, description,
                location, salary, skills_required, employer_id, status
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            data.get("job_title"),
            data.get("company"),
            data.get("category"),
            data.get("description"),
            data.get("location"),
            data.get("salary"),
            data.get("skills_required"),
            user_id,
            "pending"
        ))

        job_id = cursor.lastrowid
        conn.commit()
        conn.close()

        return jsonify({
            "message": "Your job has been submitted and is pending admin verification ✅",
            "job": {
                "id": job_id,
                "status": "pending"
            }
        }), 201

    except Exception as e:
        print("Error posting job:", e)
        return jsonify({"message": "Server error: " + str(e)}), 500

# ---------------- APPLY JOB ----------------
@app.route("/apply", methods=["POST"])
def apply_job():
    data = request.json
    email = data.get("email")
    job_id = data.get("job_id")

    if not email or not job_id:
        return jsonify({"message": "Missing fields"}), 400

    conn = get_db()
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()

    user = cursor.execute(
        "SELECT id FROM users WHERE email=?",
        (email,)
    ).fetchone()

    if not user:
        conn.close()
        return jsonify({"message": "User not found"}), 404

    user_id = user["id"]

    # DUPLICATE CHECK
    existing = cursor.execute("""
        SELECT id FROM applications
        WHERE user_id=? AND job_id=?
    """, (user_id, job_id)).fetchone()

    if existing:
        conn.close()
        return jsonify({"message": "Already applied"}), 409

    # INSERT
    cursor.execute("""
        INSERT INTO applications (user_id, job_id, email)
        VALUES (?, ?, ?)
    """, (user_id, job_id, email))

    conn.commit()
    conn.close()

    return jsonify({"message": "Application submitted"}), 201

# ---------------- GET APPLIED JOBS ----------------
@app.route("/applied-jobs")
def get_applied_jobs():
    user_id = request.args.get("user_id")

    conn = get_db()
    cursor = conn.cursor()

    jobs = cursor.execute("""
        SELECT 
            applications.id as application_id,
            jobs.job_title,
            jobs.location,
            jobs.company as company_name,
            users.email as employer_email,
            applications.status,
            applications.applied_at
        FROM applications
        JOIN jobs ON jobs.id = applications.job_id
        JOIN users ON users.id = jobs.employer_id
        WHERE applications.user_id = ?
        ORDER BY applications.applied_at DESC
    """, (user_id,)).fetchall()

    conn.close()

    result = []
    for job in jobs:
        result.append({
            "application_id": job[0],
            "job_title": job[1],
            "location": job[2],
            "company_name": job[3],
            "employer_email": job[4],
            "status": job[5],
            "applied_at": job[6]
        })

    return jsonify(result)

# ---------------- USER PROFILE ----------------
@app.route("/profile", methods=["GET"])
def get_profile():
    email = request.args.get("email")
    if not email:
        return jsonify({"message": "Email required"}), 400

    conn = get_db()
    cursor = conn.cursor()

    user = cursor.execute(
        "SELECT id FROM users WHERE email=?", (email,)
    ).fetchone()

    if not user:
        conn.close()
        return jsonify({"message": "User not found"}), 404

    user_id = user[0]

    profile = cursor.execute(
        "SELECT full_name, phone, location, skills, experience, education, resume FROM user_profiles WHERE user_id=?",
        (user_id,)
    ).fetchone()

    conn.close()

    if profile:
        return jsonify(dict(profile))
    else:
        return jsonify({
            "full_name": "",
            "phone": "",
            "location": "",
            "skills": "",
            "experience": "",
            "education": "",
            "resume": ""
        })

@app.route("/profile", methods=["POST"])
def save_profile():
    data = request.json

    email = data.get("email")
    full_name = data.get("full_name", "").strip()
    phone = data.get("phone", "").strip()
    location = data.get("location", "").strip()
    skills = data.get("skills", "").strip()
    experience = data.get("experience", "").strip()
    education = data.get("education", "").strip()

    if not email:
        return jsonify({"message": "Email is required"}), 400

    if not full_name:
        return jsonify({"message": "Full Name is required"}), 400

    if not phone:
        return jsonify({"message": "Phone number is required"}), 400

    if not phone.isdigit() or len(phone) != 10:
        return jsonify({"message": "Phone number must be 10 digits"}), 400

    if not location:
        return jsonify({"message": "Location is required"}), 400

    if not skills:
        return jsonify({"message": "Skills are required"}), 400

    if not education:
        return jsonify({"message": "Education is required"}), 400

    conn = get_db()
    cursor = conn.cursor()

    user = cursor.execute(
        "SELECT id FROM users WHERE email = ?",
        (email,)
    ).fetchone()

    if not user:
        conn.close()
        return jsonify({"message": "User not found"}), 404

    user_id = user[0]

    cursor.execute(
        """
        INSERT INTO user_profiles
        (user_id, full_name, phone, location, skills, experience, education)
        VALUES (?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(user_id) DO UPDATE SET
            full_name = excluded.full_name,
            phone = excluded.phone,
            location = excluded.location,
            skills = excluded.skills,
            experience = excluded.experience,
            education = excluded.education
        """,
        (
            user_id,
            full_name,
            phone,
            location,
            skills,
            experience,
            education
        )
    )

    conn.commit()
    conn.close()

    return jsonify({"message": "Profile saved successfully"})

# ---------------- PROFILE COMPLETION ----------------
@app.route("/profile/completion")
def profile_completion():
    email = request.args.get("email")
    if not email:
        return jsonify({"completion": 0})

    conn = get_db()
    cursor = conn.cursor()

    profile = cursor.execute(
        """
        SELECT phone, resume, skills, experience, education, location
        FROM user_profiles
        WHERE user_id = (
            SELECT id FROM users WHERE email = ?
        )
        """,
        (email,)
    ).fetchone()

    conn.close()

    if not profile:
        return jsonify({"completion": 0})

    phone, resume, skills, experience, education, location = profile

    fields = [
        phone,
        resume,
        skills,
        experience,
        education,
        location
    ]

    filled = sum(1 for f in fields if f and str(f).strip())
    completion = int((filled / 6) * 100)

    return jsonify({"completion": completion})

# ---------------- VIEW APPLICANT (EMPLOYER) ----------------
@app.route("/employer/applicants/<int:job_id>")
def view_applicants(job_id):
    conn = get_db()
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()

    applicants = cursor.execute("""
        SELECT
            applications.id AS application_id,
            applications.status,
            applications.applied_at,
            users.id AS user_id,
            users.email,
            user_profiles.full_name,
            user_profiles.phone,
            user_profiles.skills,
            user_profiles.resume
        FROM applications
        JOIN users ON users.id = applications.user_id
        LEFT JOIN user_profiles ON user_profiles.user_id = users.id
        WHERE applications.job_id = ?
    """, (job_id,)).fetchall()

    conn.close()
    return jsonify([dict(row) for row in applicants])

@app.route("/applications/status", methods=["PUT"])
def update_application_status():
    data = request.json
    application_id = data.get("application_id")
    status = data.get("status", "").lower()

    if not application_id or status not in ["accepted", "rejected"]:
        return jsonify({"message": "Invalid data"}), 400

    conn = get_db()
    cursor = conn.cursor()

    # Get applicant email
    application = cursor.execute("""
        SELECT users.email, jobs.company
        FROM applications
        JOIN users ON users.id = applications.user_id
        JOIN jobs ON jobs.id = applications.job_id
        WHERE applications.id = ?
    """, (application_id,)).fetchone()

    if not application:
        return jsonify({"message": "Application not found"}), 404

    user_email = application[0]
    company_name = application[1]

    cursor.execute("""
        UPDATE applications
        SET status = ?
        WHERE id = ?
    """, (status, application_id))

    conn.commit()
    conn.close()

    if status == "accepted":
        send_accept_email(user_email, company_name)

    return jsonify({"message": f"Application {status} successfully"}), 200

def send_accept_email(user_email, company_name):
    msg = EmailMessage()
    msg["Subject"] = "🎉 Application Accepted – Career Canvas"
    msg["From"] = ADMIN_EMAIL
    msg["To"] = user_email

    msg.set_content(f"""
Congratulations!

Your application has been accepted by {company_name}.

Please contact the employer through the platform or check your dashboard for further instructions.

Best wishes,
Career Canvas Team
""")

    with smtplib.SMTP_SSL("smtp.gmail.com", 465) as server:
        server.login(ADMIN_EMAIL, EMAIL_PASSWORD)
        server.send_message(msg)

@app.route("/employer/jobs")
def get_employer_jobs():
    email = request.args.get("email")
    conn = get_db()
    cursor = conn.cursor()

    employer = cursor.execute(
        "SELECT id FROM users WHERE email=? AND role='employer'", (email,)
    ).fetchone()

    if not employer:
        return jsonify({"message": "Employer not found"}), 404

    employer_id = employer[0]

    jobs = cursor.execute("""
        SELECT id, job_title, location, date_posted, status
        FROM jobs
        WHERE employer_id=? 
    """, (employer_id,)).fetchall()

    return jsonify([
        {
            "id": j[0],
            "job_title": j[1],
            "location": j[2],
            "date_posted": j[3],
            "status": j[4],
        } for j in jobs
    ])

@app.route("/jobs/<int:job_id>", methods=["GET"])
def get_job_details(job_id):
    conn = get_db()
    conn.row_factory = sqlite3.Row

    job = conn.execute("""
        SELECT * FROM jobs
        WHERE id = ? AND status = 'approved'
    """, (job_id,)).fetchone()

    conn.close()

    if not job:
        return jsonify({"message": "Job not found or not approved"}), 404

    return jsonify(dict(job)), 200

@app.route("/employer/job/<int:job_id>", methods=["DELETE"])
def delete_job(job_id):
    data = request.get_json()
    email = data.get("email")

    conn = get_db()
    cursor = conn.cursor()

    # Verify employer owns the job
    job = cursor.execute("""
        SELECT jobs.id
        FROM jobs
        JOIN users ON users.id = jobs.employer_id
        WHERE jobs.id = ? AND users.email = ?
    """, (job_id, email)).fetchone()

    if not job:
        conn.close()
        return jsonify({"message": "Unauthorized or Job not found"}), 403

    # Delete related applications first (important 🔥)
    cursor.execute("DELETE FROM applications WHERE job_id=?", (job_id,))
    
    # Delete job
    cursor.execute("DELETE FROM jobs WHERE id=?", (job_id,))

    conn.commit()
    conn.close()

    return jsonify({"message": "Job deleted successfully ✅"}), 200
# ---------------- UPLOAD RESUME ----------------
UPLOAD_FOLDER = "uploads/resumes"
ALLOWED_EXTENSIONS = {"pdf"}

app.config["UPLOAD_FOLDER"] = UPLOAD_FOLDER
def allowed_file(filename):
    return "." in filename and filename.rsplit(".", 1)[1].lower() in ALLOWED_EXTENSIONS

@app.route("/upload-resume", methods=["POST"])
def upload_resume():
    user_id = request.form.get("user_id")
    file = request.files.get("resume")

    if not user_id or not file:
        return jsonify({"message": "Missing data"}), 400

    if not allowed_file(file.filename):
        return jsonify({"message": "Only PDF allowed"}), 400

    os.makedirs(app.config["UPLOAD_FOLDER"], exist_ok=True)

    filename = secure_filename(f"{user_id}_{file.filename}")
    filepath = os.path.join(app.config["UPLOAD_FOLDER"], filename)
    file.save(filepath)

    conn = get_db()
    cursor = conn.cursor()

    cursor.execute("""
        INSERT INTO user_profiles (user_id, resume)
        VALUES (?, ?)
        ON CONFLICT(user_id) DO UPDATE SET
        resume = excluded.resume
    """, (user_id, filepath))

    conn.commit()
    conn.close()

    return jsonify({
        "message": "Resume uploaded successfully",
        "filePath": filepath
    }), 200

@app.route("/resume/<int:user_id>")
def get_resume(user_id):
    conn = get_db()
    profile = conn.execute(
        "SELECT resume FROM user_profiles WHERE user_id=?",
        (user_id,)
    ).fetchone()
    conn.close()

    if not profile or not profile["resume"]:
        return jsonify({"message": "Resume not found"}), 404

    directory, filename = os.path.split(profile["resume"])
    return send_from_directory(directory, filename, as_attachment=True)

@app.route("/delete-resume", methods=["POST"])
def delete_resume():
    data = request.get_json()
    user_id = data.get("user_id")

    if not user_id:
        return jsonify({"message": "Invalid request"}), 400

    conn = get_db()
    cursor = conn.cursor()

    # Get actual resume path from user_profiles
    result = cursor.execute(
        "SELECT resume FROM user_profiles WHERE user_id=?",
        (user_id,)
    ).fetchone()

    if result and result["resume"]:
        resume_path = result["resume"]
        if os.path.exists(resume_path):
            os.remove(resume_path)

    cursor.execute(
        "UPDATE user_profiles SET resume='' WHERE user_id=?",
        (user_id,)
    )
    conn.commit()
    conn.close()

    return jsonify({"message": "Resume deleted successfully"})

# ---------------- WEBSITE STATS ----------------
@app.route("/stats", methods=["GET"])
def website_stats():
    conn = get_db()
    cursor = conn.cursor()

    # Total users
    total_users = cursor.execute(
        "SELECT COUNT(*) FROM users WHERE role='user'"
    ).fetchone()[0]

    # Total employers
    total_employers = cursor.execute(
        "SELECT COUNT(*) FROM users WHERE role='employer'"
    ).fetchone()[0]

    # Total approved jobs
    total_jobs = cursor.execute(
        "SELECT COUNT(*) FROM jobs WHERE status='approved'"
    ).fetchone()[0]

    # Latest job posted
    latest_job = cursor.execute(
        "SELECT MAX(date_posted) FROM jobs WHERE status='approved'"
    ).fetchone()[0]

    # Latest user registered
    latest_user = cursor.execute(
        "SELECT MAX(created_at) FROM users"
    ).fetchone()[0]

    conn.close()

    return jsonify({
        "total_users": total_users,
        "total_employers": total_employers,
        "total_jobs": total_jobs,
        "latest_job_posted": latest_job,
        "latest_user_registered": latest_user
    })

# ---------- START SERVER ----------
if __name__ == "__main__":
    app.run(debug=True)
