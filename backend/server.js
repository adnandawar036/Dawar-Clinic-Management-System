// Load environment variables first
require("dotenv").config();

// Import required modules
const express = require("express");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const pool = require("./db");

// Create Express application
const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// JWT Authentication Middleware
function authenticateToken(req, res, next) {
    if (
        req.path === "/auth/register" ||
        req.path === "/auth/login"
    ) {
        return next();
    }

    const authHeader = req.headers["authorization"];
    const token = authHeader && authHeader.split(" ")[1];

    if (!token) {
        return res.status(401).json({
            message: "Access denied. Please login first."
        });
    }

    if (!process.env.JWT_SECRET) {
        return res.status(500).json({
            message: "JWT secret is not configured"
        });
    }

    jwt.verify(token, process.env.JWT_SECRET, (error, admin) => {
        if (error) {
            return res.status(403).json({
                message: "Invalid or expired token"
            });
        }

        if (!admin.admin_id) {
            return res.status(403).json({
                message: "Invalid token payload"
            });
        }

        req.admin = admin;
        next();
    });
}

app.use("/api", authenticateToken);

// Home Route
app.get("/", (req, res) => {
    res.send("Welcome to Dawar Clinic Management System!");
});

// Database Connection Test
app.get("/test-db", async (req, res) => {
    try {
        const result = await pool.query("SELECT current_database()");

        res.json({
            message: "Database Connected Successfully!",
            database: result.rows[0].current_database
        });
    } catch (error) {
        console.error("Database Connection Error:", error.message);

        res.status(500).json({
            message: "Database Connection Failed!"
        });
    }
});

// Dashboard Statistics API
app.get("/api/dashboard-stats", async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                (SELECT COUNT(*)::int FROM patients) AS total_patients,
                (SELECT COUNT(*)::int FROM doctors) AS total_doctors,
                (SELECT COUNT(*)::int FROM appointments
                 WHERE appointment_date = CURRENT_DATE) AS appointments_today,
                (SELECT COUNT(*)::int FROM appointments
                 WHERE status = 'Pending') AS pending_appointments
        `);

        res.json(result.rows[0]);
    } catch (error) {
        console.error("Dashboard Error:", error.message);

        res.status(500).json({
            message: "Dashboard data failed!"
        });
    }
});

// Patients CRUD APIs
app.get("/api/patients", async (req, res) => {
    try {
        const result = await pool.query(
            "SELECT * FROM patients ORDER BY patient_id DESC"
        );

        res.json(result.rows);
    } catch (error) {
        console.error("Fetch Patients Error:", error.message);

        res.status(500).json({
            message: "Failed to fetch patients"
        });
    }
});

app.post("/api/patients", async (req, res) => {
    try {
        const { patient_name, phone, age, gender } = req.body;

        if (!patient_name || age === undefined || !gender) {
            return res.status(400).json({
                message: "Please fill all required fields"
            });
        }

        const result = await pool.query(
            `INSERT INTO patients
            (patient_name, phone, age, gender)
            VALUES ($1, $2, $3, $4)
            RETURNING *`,
            [patient_name, phone || null, age, gender]
        );

        res.status(201).json({
            message: "Patient added successfully!",
            patient: result.rows[0]
        });
    } catch (error) {
        console.error("Add Patient Error:", error.message);

        res.status(500).json({
            message: "Failed to add patient"
        });
    }
});

app.put("/api/patients/:id", async (req, res) => {
    try {
        const { id } = req.params;
        const { patient_name, phone, age, gender } = req.body;

        if (!patient_name || age === undefined || !gender) {
            return res.status(400).json({
                message: "Please fill all required fields"
            });
        }

        const result = await pool.query(
            `UPDATE patients
            SET patient_name = $1,
                phone = $2,
                age = $3,
                gender = $4
            WHERE patient_id = $5
            RETURNING *`,
            [patient_name, phone || null, age, gender, id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Patient not found"
            });
        }

        res.json({
            message: "Patient updated successfully!",
            patient: result.rows[0]
        });
    } catch (error) {
        console.error("Update Patient Error:", error.message);

        res.status(500).json({
            message: "Failed to update patient"
        });
    }
});

app.delete("/api/patients/:id", async (req, res) => {
    try {
        const { id } = req.params;

        const result = await pool.query(
            "DELETE FROM patients WHERE patient_id = $1 RETURNING *",
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Patient not found"
            });
        }

        res.json({
            message: "Patient deleted successfully!",
            patient: result.rows[0]
        });
    } catch (error) {
        console.error("Delete Patient Error:", error.message);

        res.status(500).json({
            message: "Failed to delete patient"
        });
    }
});

// Doctors CRUD APIs
app.get("/api/doctors", async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                doctors.doctor_id,
                doctors.doctor_name,
                doctors.phone,
                doctors.department_id,
                departments.department_name
            FROM doctors
            LEFT JOIN departments
            ON doctors.department_id = departments.department_id
            ORDER BY doctors.doctor_id DESC
        `);

        res.json(result.rows);
    } catch (error) {
        console.error("Fetch Doctors Error:", error.message);

        res.status(500).json({
            message: "Failed to fetch doctors"
        });
    }
});

app.post("/api/doctors", async (req, res) => {
    try {
        const { doctor_name, phone, department_id } = req.body;
        const departmentId = Number(department_id);

        if (!doctor_name || !Number.isInteger(departmentId) || departmentId <= 0) {
            return res.status(400).json({
                message: "Doctor name and department are required"
            });
        }

        const result = await pool.query(
            `INSERT INTO doctors
            (doctor_name, phone, department_id)
            VALUES ($1, $2, $3)
            RETURNING *`,
            [doctor_name, phone || null, departmentId]
        );

        res.status(201).json({
            message: "Doctor added successfully!",
            doctor: result.rows[0]
        });
    } catch (error) {
        console.error("Add Doctor Error:", error.message);

        res.status(error.code === "23503" ? 400 : 500).json({
            message: error.code === "23503"
                ? "Selected department not found"
                : "Failed to add doctor"
        });
    }
});

app.put("/api/doctors/:id", async (req, res) => {
    try {
        const { id } = req.params;
        const { doctor_name, phone, department_id } = req.body;
        const departmentId = Number(department_id);

        if (!doctor_name || !Number.isInteger(departmentId) || departmentId <= 0) {
            return res.status(400).json({
                message: "Doctor name and department are required"
            });
        }

        const result = await pool.query(
            `UPDATE doctors
            SET doctor_name = $1,
                phone = $2,
                department_id = $3
            WHERE doctor_id = $4
            RETURNING *`,
            [doctor_name, phone || null, departmentId, id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Doctor not found"
            });
        }

        res.json({
            message: "Doctor updated successfully!",
            doctor: result.rows[0]
        });
    } catch (error) {
        console.error("Update Doctor Error:", error.message);

        res.status(error.code === "23503" ? 400 : 500).json({
            message: error.code === "23503"
                ? "Selected department not found"
                : "Failed to update doctor"
        });
    }
});

app.delete("/api/doctors/:id", async (req, res) => {
    try {
        const { id } = req.params;

        const result = await pool.query(
            "DELETE FROM doctors WHERE doctor_id = $1 RETURNING *",
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Doctor not found"
            });
        }

        res.json({
            message: "Doctor deleted successfully!",
            doctor: result.rows[0]
        });
    } catch (error) {
        console.error("Delete Doctor Error:", error.message);

        res.status(error.code === "23503" ? 409 : 500).json({
            message: error.code === "23503"
                ? "Cannot delete doctor because appointments are linked to this doctor."
                : "Failed to delete doctor"
        });
    }
});

// Departments CRUD APIs
app.get("/api/departments", async (req, res) => {
    try {
        const result = await pool.query(
            "SELECT * FROM departments ORDER BY department_id DESC"
        );

        res.json(result.rows);
    } catch (error) {
        console.error("Fetch Departments Error:", error.message);

        res.status(500).json({
            message: "Failed to fetch departments"
        });
    }
});

app.post("/api/departments", async (req, res) => {
    try {
        const { department_name, description } = req.body;

        if (!department_name) {
            return res.status(400).json({
                message: "Department name is required"
            });
        }

        const result = await pool.query(
            `INSERT INTO departments
            (department_name, description)
            VALUES ($1, $2)
            RETURNING *`,
            [department_name, description || null]
        );

        res.status(201).json({
            message: "Department added successfully!",
            department: result.rows[0]
        });
    } catch (error) {
        console.error("Add Department Error:", error.message);

        res.status(error.code === "23505" ? 409 : 500).json({
            message: error.code === "23505"
                ? "Department already exists"
                : "Failed to add department"
        });
    }
});

app.put("/api/departments/:id", async (req, res) => {
    try {
        const { id } = req.params;
        const { department_name, description } = req.body;

        if (!department_name) {
            return res.status(400).json({
                message: "Department name is required"
            });
        }

        const result = await pool.query(
            `UPDATE departments
            SET department_name = $1,
                description = $2
            WHERE department_id = $3
            RETURNING *`,
            [department_name, description || null, id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Department not found"
            });
        }

        res.json({
            message: "Department updated successfully!",
            department: result.rows[0]
        });
    } catch (error) {
        console.error("Update Department Error:", error.message);

        res.status(error.code === "23505" ? 409 : 500).json({
            message: error.code === "23505"
                ? "Department name already exists"
                : "Failed to update department"
        });
    }
});

app.delete("/api/departments/:id", async (req, res) => {
    try {
        const { id } = req.params;

        const result = await pool.query(
            "DELETE FROM departments WHERE department_id = $1 RETURNING *",
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Department not found"
            });
        }

        res.json({
            message: "Department deleted successfully!",
            department: result.rows[0]
        });
    } catch (error) {
        console.error("Delete Department Error:", error.message);

        if (error.code === "23503") {
            return res.status(409).json({
                message: "Cannot delete department because doctors are assigned to it."
            });
        }

        res.status(500).json({
            message: "Failed to delete department"
        });
    }
});

// Appointments CRUD APIs
app.get("/api/appointments", async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                appointments.appointment_id,
                appointments.patient_id,
                patients.patient_name,
                appointments.doctor_id,
                doctors.doctor_name,
                appointments.appointment_date,
                appointments.appointment_time,
                appointments.status,
                appointments.reason
            FROM appointments
            JOIN patients
            ON appointments.patient_id = patients.patient_id
            JOIN doctors
            ON appointments.doctor_id = doctors.doctor_id
            ORDER BY appointments.appointment_id DESC
        `);

        res.json(result.rows);
    } catch (error) {
        console.error("Fetch Appointments Error:", error.message);

        res.status(500).json({
            message: "Failed to fetch appointments"
        });
    }
});

app.post("/api/appointments", async (req, res) => {
    try {
        const {
            patient_id,
            doctor_id,
            appointment_date,
            appointment_time,
            status,
            reason
        } = req.body;

        if (!patient_id || !doctor_id || !appointment_date || !appointment_time) {
            return res.status(400).json({
                message: "Please fill all required fields"
            });
        }

        const result = await pool.query(
            `INSERT INTO appointments
            (patient_id, doctor_id, appointment_date,
            appointment_time, status, reason)
            VALUES ($1, $2, $3, $4, $5, $6)
            RETURNING *`,
            [
                patient_id,
                doctor_id,
                appointment_date,
                appointment_time,
                status || "Pending",
                reason || null
            ]
        );

        res.status(201).json({
            message: "Appointment added successfully!",
            appointment: result.rows[0]
        });
    } catch (error) {
        console.error("Add Appointment Error:", error.message);

        res.status(error.code === "23503" ? 400 : 500).json({
            message: error.code === "23503"
                ? "Patient or Doctor not found"
                : "Failed to add appointment"
        });
    }
});

app.put("/api/appointments/:id", async (req, res) => {
    try {
        const { id } = req.params;

        const {
            patient_id,
            doctor_id,
            appointment_date,
            appointment_time,
            status,
            reason
        } = req.body;

        if (!patient_id || !doctor_id || !appointment_date || !appointment_time) {
            return res.status(400).json({
                message: "Please fill all required fields"
            });
        }

        const result = await pool.query(
            `UPDATE appointments
            SET patient_id = $1,
                doctor_id = $2,
                appointment_date = $3,
                appointment_time = $4,
                status = $5,
                reason = $6
            WHERE appointment_id = $7
            RETURNING *`,
            [
                patient_id,
                doctor_id,
                appointment_date,
                appointment_time,
                status || "Pending",
                reason || null,
                id
            ]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Appointment not found"
            });
        }

        res.json({
            message: "Appointment updated successfully!",
            appointment: result.rows[0]
        });
    } catch (error) {
        console.error("Update Appointment Error:", error.message);

        res.status(500).json({
            message: "Failed to update appointment"
        });
    }
});

app.delete("/api/appointments/:id", async (req, res) => {
    try {
        const { id } = req.params;

        const result = await pool.query(
            "DELETE FROM appointments WHERE appointment_id = $1 RETURNING *",
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Appointment not found"
            });
        }

        res.json({
            message: "Appointment deleted successfully!",
            appointment: result.rows[0]
        });
    } catch (error) {
        console.error("Delete Appointment Error:", error.message);

        res.status(500).json({
            message: "Failed to delete appointment"
        });
    }
});

// Medical Records CRUD APIs
app.get("/api/medical-records", async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                medical_records.record_id,
                medical_records.patient_id,
                patients.patient_name,
                medical_records.doctor_id,
                doctors.doctor_name,
                medical_records.diagnosis,
                medical_records.medicine_name,
                medical_records.dosage,
                medical_records.doctor_notes,
                medical_records.follow_up_date,
                medical_records.created_at
            FROM medical_records
            JOIN patients
            ON medical_records.patient_id = patients.patient_id
            JOIN doctors
            ON medical_records.doctor_id = doctors.doctor_id
            ORDER BY medical_records.record_id DESC
        `);

        res.json(result.rows);
    } catch (error) {
        console.error("Fetch Medical Records Error:", error.message);

        res.status(500).json({
            message: "Failed to fetch medical records"
        });
    }
});

app.post("/api/medical-records", async (req, res) => {
    try {
        const {
            patient_id,
            doctor_id,
            diagnosis,
            medicine_name,
            dosage,
            doctor_notes,
            follow_up_date
        } = req.body;

        if (!patient_id || !doctor_id || !diagnosis || !medicine_name || !dosage) {
            return res.status(400).json({
                message: "Please fill all required fields"
            });
        }

        const result = await pool.query(
            `INSERT INTO medical_records
            (patient_id, doctor_id, diagnosis, medicine_name,
            dosage, doctor_notes, follow_up_date)
            VALUES ($1, $2, $3, $4, $5, $6, $7)
            RETURNING *`,
            [
                patient_id,
                doctor_id,
                diagnosis,
                medicine_name,
                dosage,
                doctor_notes || null,
                follow_up_date || null
            ]
        );

        res.status(201).json({
            message: "Medical record added successfully!",
            medicalRecord: result.rows[0]
        });
    } catch (error) {
        console.error("Add Medical Record Error:", error.message);

        res.status(error.code === "23503" ? 400 : 500).json({
            message: error.code === "23503"
                ? "Patient or Doctor not found"
                : "Failed to add medical record"
        });
    }
});

app.put("/api/medical-records/:id", async (req, res) => {
    try {
        const { id } = req.params;

        const {
            patient_id,
            doctor_id,
            diagnosis,
            medicine_name,
            dosage,
            doctor_notes,
            follow_up_date
        } = req.body;

        if (!patient_id || !doctor_id || !diagnosis || !medicine_name || !dosage) {
            return res.status(400).json({
                message: "Please fill all required fields"
            });
        }

        const result = await pool.query(
            `UPDATE medical_records
            SET patient_id = $1,
                doctor_id = $2,
                diagnosis = $3,
                medicine_name = $4,
                dosage = $5,
                doctor_notes = $6,
                follow_up_date = $7
            WHERE record_id = $8
            RETURNING *`,
            [
                patient_id,
                doctor_id,
                diagnosis,
                medicine_name,
                dosage,
                doctor_notes || null,
                follow_up_date || null,
                id
            ]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Medical record not found"
            });
        }

        res.json({
            message: "Medical record updated successfully!",
            medicalRecord: result.rows[0]
        });
    } catch (error) {
        console.error("Update Medical Record Error:", error.message);

        res.status(error.code === "23503" ? 400 : 500).json({
            message: error.code === "23503"
                ? "Patient or Doctor not found"
                : "Failed to update medical record"
        });
    }
});

app.delete("/api/medical-records/:id", async (req, res) => {
    try {
        const { id } = req.params;

        const result = await pool.query(
            "DELETE FROM medical_records WHERE record_id = $1 RETURNING *",
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Medical record not found"
            });
        }

        res.json({
            message: "Medical record deleted successfully!",
            medicalRecord: result.rows[0]
        });
    } catch (error) {
        console.error("Delete Medical Record Error:", error.message);

        res.status(500).json({
            message: "Failed to delete medical record"
        });
    }
});

// Billing Helper Function
function prepareBillData(body) {
    const patientId = Number(body.patient_id);
    const doctorId = Number(body.doctor_id);
    const recordId = body.record_id ? Number(body.record_id) : null;

    const consultationFee = body.consultation_fee === undefined ? 0 : Number(body.consultation_fee);
    const medicineCharges = body.medicine_charges === undefined ? 0 : Number(body.medicine_charges);
    const labCharges = body.lab_charges === undefined ? 0 : Number(body.lab_charges);
    const otherCharges = body.other_charges === undefined ? 0 : Number(body.other_charges);
    const paidAmount = body.paid_amount === undefined ? 0 : Number(body.paid_amount);

    const amounts = [
        consultationFee,
        medicineCharges,
        labCharges,
        otherCharges,
        paidAmount
    ];

    if (
        !Number.isInteger(patientId) || patientId <= 0 ||
        !Number.isInteger(doctorId) || doctorId <= 0 ||
        (recordId !== null && (!Number.isInteger(recordId) || recordId <= 0)) ||
        amounts.some(amount => !Number.isFinite(amount) || amount < 0)
    ) {
        return {
            error: "Please enter valid billing details and amounts"
        };
    }

    const totalAmount =
        consultationFee +
        medicineCharges +
        labCharges +
        otherCharges;

    if (paidAmount > totalAmount) {
        return {
            error: "Paid amount cannot exceed total amount"
        };
    }

    let paymentStatus = "Unpaid";

    if (paidAmount === totalAmount && totalAmount > 0) {
        paymentStatus = "Paid";
    } else if (paidAmount > 0) {
        paymentStatus = "Partial";
    }

    return {
        values: [
            patientId,
            doctorId,
            recordId,
            consultationFee,
            medicineCharges,
            labCharges,
            otherCharges,
            totalAmount,
            paidAmount,
            paymentStatus,
            body.payment_method || null
        ]
    };
}

// Billing CRUD APIs
app.get("/api/bills", async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                bills.*,
                patients.patient_name,
                doctors.doctor_name,
                medical_records.diagnosis
            FROM bills
            JOIN patients
            ON bills.patient_id = patients.patient_id
            JOIN doctors
            ON bills.doctor_id = doctors.doctor_id
            LEFT JOIN medical_records
            ON bills.record_id = medical_records.record_id
            ORDER BY bills.bill_id DESC
        `);

        res.json(result.rows);
    } catch (error) {
        console.error("Fetch Bills Error:", error.message);

        res.status(500).json({
            message: "Failed to fetch bills"
        });
    }
});

app.post("/api/bills", async (req, res) => {
    try {
        const bill = prepareBillData(req.body);

        if (bill.error) {
            return res.status(400).json({
                message: bill.error
            });
        }

        const result = await pool.query(
            `INSERT INTO bills (
                patient_id,
                doctor_id,
                record_id,
                consultation_fee,
                medicine_charges,
                lab_charges,
                other_charges,
                total_amount,
                paid_amount,
                payment_status,
                payment_method
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
            RETURNING *`,
            bill.values
        );

        res.status(201).json({
            message: "Bill added successfully!",
            bill: result.rows[0]
        });
    } catch (error) {
        console.error("Add Bill Error:", error.message);

        res.status(error.code === "23503" ? 400 : 500).json({
            message: error.code === "23503"
                ? "Selected patient, doctor or medical record not found"
                : "Failed to add bill"
        });
    }
});

app.put("/api/bills/:id", async (req, res) => {
    try {
        const { id } = req.params;
        const bill = prepareBillData(req.body);

        if (bill.error) {
            return res.status(400).json({
                message: bill.error
            });
        }

        const result = await pool.query(
            `UPDATE bills
            SET
                patient_id = $1,
                doctor_id = $2,
                record_id = $3,
                consultation_fee = $4,
                medicine_charges = $5,
                lab_charges = $6,
                other_charges = $7,
                total_amount = $8,
                paid_amount = $9,
                payment_status = $10,
                payment_method = $11
            WHERE bill_id = $12
            RETURNING *`,
            [...bill.values, id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Bill not found"
            });
        }

        res.json({
            message: "Bill updated successfully!",
            bill: result.rows[0]
        });
    } catch (error) {
        console.error("Update Bill Error:", error.message);

        res.status(error.code === "23503" ? 400 : 500).json({
            message: error.code === "23503"
                ? "Selected patient, doctor or medical record not found"
                : "Failed to update bill"
        });
    }
});

app.delete("/api/bills/:id", async (req, res) => {
    try {
        const { id } = req.params;

        const result = await pool.query(
            "DELETE FROM bills WHERE bill_id = $1 RETURNING *",
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Bill not found"
            });
        }

        res.json({
            message: "Bill deleted successfully!",
            bill: result.rows[0]
        });
    } catch (error) {
        console.error("Delete Bill Error:", error.message);

        res.status(500).json({
            message: "Failed to delete bill"
        });
    }
});

// Reports & Analytics APIs
app.get("/api/reports/summary", async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                (SELECT COUNT(*) FROM patients) AS total_patients,
                (SELECT COUNT(*) FROM doctors) AS total_doctors,
                (SELECT COUNT(*) FROM appointments) AS total_appointments,
                (SELECT COUNT(*) FROM bills) AS total_bills,
                (SELECT COALESCE(SUM(paid_amount), 0) FROM bills) AS collected_revenue,
                (SELECT COALESCE(SUM(total_amount - paid_amount), 0) FROM bills) AS outstanding_balance
        `);

        res.json(result.rows[0]);
    } catch (error) {
        console.error("Reports Summary Error:", error.message);

        res.status(500).json({
            message: "Failed to load reports"
        });
    }
});

app.get("/api/reports/monthly-revenue", async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                TO_CHAR(months.month_start, 'Mon YYYY') AS month_label,
                COALESCE(SUM(b.paid_amount), 0) AS collected,
                COALESCE(SUM(b.total_amount - b.paid_amount), 0) AS outstanding
            FROM generate_series(
                DATE_TRUNC('month', CURRENT_DATE) - INTERVAL '5 months',
                DATE_TRUNC('month', CURRENT_DATE),
                INTERVAL '1 month'
            ) AS months(month_start)
            LEFT JOIN bills b
                ON DATE_TRUNC('month', b.bill_date) = months.month_start
            GROUP BY months.month_start
            ORDER BY months.month_start
        `);

        res.json(result.rows);
    } catch (error) {
        console.error("Monthly Revenue Error:", error.message);

        res.status(500).json({
            message: "Failed to load monthly revenue"
        });
    }
});

// Authentication APIs

app.post("/api/auth/register", async (req, res) => {
    try {
        const { admin_name, email, password } = req.body;

        if (!admin_name || !email || !password) {
            return res.status(400).json({
                message: "All fields are required"
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                message: "Password must be at least 8 characters"
            });
        }

        const existingAdmins = await pool.query(
            "SELECT admin_id FROM admins LIMIT 1"
        );

        if (existingAdmins.rows.length > 0) {
            return res.status(403).json({
                message: "Admin registration is already closed"
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const result = await pool.query(
            `INSERT INTO admins (admin_name, email, password)
             VALUES ($1, $2, $3)
             RETURNING admin_id, admin_name, email`,
            [
                admin_name.trim(),
                email.trim().toLowerCase(),
                hashedPassword
            ]
        );

        res.status(201).json({
            message: "Admin registered successfully",
            admin: result.rows[0]
        });
    } catch (error) {
        console.error("Registration Error:", error.message);

        res.status(error.code === "23505" ? 409 : 500).json({
            message: error.code === "23505"
                ? "Email already exists"
                : "Registration failed"
        });
    }
});

app.post("/api/auth/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                message: "Email and password are required"
            });
        }

        if (!process.env.JWT_SECRET) {
            return res.status(500).json({
                message: "JWT secret is not configured"
            });
        }

        const result = await pool.query(
            "SELECT * FROM admins WHERE email = $1",
            [email.trim().toLowerCase()]
        );

        if (result.rows.length === 0) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        const admin = result.rows[0];

        const passwordMatch = await bcrypt.compare(
            password,
            admin.password
        );

        if (!passwordMatch) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        const token = jwt.sign(
            {
                admin_id: admin.admin_id,
                email: admin.email
            },
            process.env.JWT_SECRET,
            {
                expiresIn: "1d"
            }
        );

        res.json({
            message: "Login successful",
            token,
            admin: {
                admin_id: admin.admin_id,
                admin_name: admin.admin_name,
                email: admin.email
            }
        });
    } catch (error) {
        console.error("Login Error:", error.message);

        res.status(500).json({
            message: "Login failed"
        });
    }
});

// Admin Profile - GET
app.get("/api/admin/profile", async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT admin_id, admin_name, email, created_at
             FROM admins
             WHERE admin_id = $1`,
            [req.admin.admin_id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Admin not found"
            });
        }

        res.json(result.rows[0]);
    } catch (error) {
        console.error("Admin Profile GET Error:", error);

        res.status(500).json({
            message: "Failed to load admin profile",
            error: error.message,
            code: error.code || null
        });
    }
});

// Admin Profile - PUT
app.put("/api/admin/profile", async (req, res) => {
    try {
        const { admin_name, email } = req.body;

        if (
            typeof admin_name !== "string" ||
            typeof email !== "string" ||
            !admin_name.trim() ||
            !email.trim()
        ) {
            return res.status(400).json({
                message: "Name and email are required"
            });
        }

        const name = admin_name.trim();
        const adminEmail = email.trim().toLowerCase();

        if (name.length < 2) {
            return res.status(400).json({
                message: "Admin name must contain at least 2 characters"
            });
        }

        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailPattern.test(adminEmail)) {
            return res.status(400).json({
                message: "Please enter a valid email address"
            });
        }

        const result = await pool.query(
            `UPDATE admins
             SET admin_name = $1,
                 email = $2
             WHERE admin_id = $3
             RETURNING admin_id, admin_name, email, created_at`,
            [name, adminEmail, req.admin.admin_id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Admin not found"
            });
        }

        res.json({
            message: "Profile updated successfully",
            admin: result.rows[0]
        });
    } catch (error) {
        console.error("ADMIN PROFILE UPDATE ERROR:", error);

        if (error.code === "23505") {
            return res.status(409).json({
                message: "This email is already registered"
            });
        }

        res.status(500).json({
            message: "Failed to update admin profile",
            error: error.message,
            code: error.code || null
        });
    }
});

// Admin Change Password - PUT
app.put("/api/admin/change-password", async (req, res) => {
    try {
        const {
            current_password,
            new_password,
            confirm_password
        } = req.body;

        if (
            typeof current_password !== "string" ||
            typeof new_password !== "string" ||
            typeof confirm_password !== "string" ||
            !current_password ||
            !new_password ||
            !confirm_password
        ) {
            return res.status(400).json({
                message: "All password fields are required"
            });
        }

        if (new_password.length < 8) {
            return res.status(400).json({
                message: "New password must be at least 8 characters"
            });
        }

        if (new_password !== confirm_password) {
            return res.status(400).json({
                message: "New password and confirm password do not match"
            });
        }

        if (current_password === new_password) {
            return res.status(400).json({
                message: "New password must be different from current password"
            });
        }

        const result = await pool.query(
            "SELECT password FROM admins WHERE admin_id = $1",
            [req.admin.admin_id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Admin not found"
            });
        }

        const passwordMatch = await bcrypt.compare(
            current_password,
            result.rows[0].password
        );

        if (!passwordMatch) {
            return res.status(400).json({
                message: "Current password is incorrect"
            });
        }

        const hashedPassword = await bcrypt.hash(new_password, 10);

        const updateResult = await pool.query(
            "UPDATE admins SET password = $1 WHERE admin_id = $2 RETURNING admin_id",
            [hashedPassword, req.admin.admin_id]
        );

        if (updateResult.rows.length === 0) {
            return res.status(404).json({
                message: "Admin not found"
            });
        }

        res.json({
            message: "Password changed successfully!"
        });
    } catch (error) {
        console.error("Change Password Error:", error);

        res.status(500).json({
            message: "Failed to change password"
        });
    }
});
// Get Clinic Settings
app.get("/api/settings", async (req, res) => {
    try {
        const result = await pool.query(
            "SELECT * FROM clinic_settings WHERE id = 1"
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Clinic settings not found"
            });
        }

        res.json(result.rows[0]);
    } catch (error) {
        console.error("Get Settings Error:", error);
        res.status(500).json({
            message: "Failed to load clinic settings"
        });
    }
});

// Update Clinic Settings
app.put("/api/settings", async (req, res) => {
    try {
        const {
            clinic_name,
            phone,
            email,
            address,
            opening_hours
        } = req.body;

        if (!clinic_name || clinic_name.trim().length < 2) {
            return res.status(400).json({
                message: "Clinic name must contain at least 2 characters"
            });
        }

        const cleanEmail = (email || "").trim();

        if (
            cleanEmail &&
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)
        ) {
            return res.status(400).json({
                message: "Please enter a valid email address"
            });
        }

        const result = await pool.query(
            `UPDATE clinic_settings
             SET clinic_name = $1,
                 phone = $2,
                 email = $3,
                 address = $4,
                 opening_hours = $5,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = 1
             RETURNING *`,
            [
                clinic_name.trim(),
                (phone || "").trim(),
                cleanEmail,
                (address || "").trim(),
                (opening_hours || "").trim()
            ]
        );

        res.json({
            message: "Clinic settings updated successfully!",
            settings: result.rows[0]
        });
    } catch (error) {
        console.error("Update Settings Error:", error);
        res.status(500).json({
            message: "Failed to update clinic settings"
        });
    }
});
// Handle unknown routes
app.use((req, res, next) => {
    const error = new Error("Route not found");
    error.statusCode = 404;
    next(error);
});

// Centralized Error Handling Middleware
app.use((err, req, res, next) => {
    if (res.headersSent) {
        return next(err);
    }

    console.error("Central Error:", err.message);

    const statusCode =
        err.statusCode >= 400 && err.statusCode < 600
            ? err.statusCode
            : 500;

    res.status(statusCode).json({
        success: false,
        message: statusCode === 500
            ? "Internal Server Error"
            : err.message
    });
});

// Start Server
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
