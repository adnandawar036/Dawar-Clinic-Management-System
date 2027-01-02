/* Mobile navigation menu */
(function initializeMobileNavigation() {
    const menuToggle = document.getElementById("menuToggle");
    const sidebarNav = document.getElementById("sidebarNav");

    if (!menuToggle || !sidebarNav) return;

    function closeMenu() {
        sidebarNav.classList.remove("is-open");
        menuToggle.setAttribute("aria-expanded", "false");
        menuToggle.setAttribute("aria-label", "Open navigation menu");
    }

    menuToggle.addEventListener("click", function () {
        const isOpen = sidebarNav.classList.toggle("is-open");
        menuToggle.setAttribute("aria-expanded", String(isOpen));
        menuToggle.setAttribute(
            "aria-label",
            isOpen ? "Close navigation menu" : "Open navigation menu"
        );
    });

    sidebarNav.addEventListener("click", function (event) {
        if (
            event.target.closest("a") &&
            window.matchMedia("(max-width: 768px)").matches
        ) {
            closeMenu();
        }
    });

    document.addEventListener("keydown", function (event) {
        if (event.key === "Escape") closeMenu();
    });

    window.addEventListener("resize", function () {
        if (window.innerWidth > 768) closeMenu();
    });
})();

const IDLE_TIMEOUT = 10 * 60 * 1000;
const ACTIVITY_KEY = "dawarLastActivity";
const LOGIN_PAGE = "login.html";

const token = localStorage.getItem("token");
let logoutInProgress = false;

function logoutUser(message = "") {
    if (logoutInProgress) return;

    logoutInProgress = true;

    localStorage.removeItem("token");
    localStorage.removeItem("admin");
    localStorage.removeItem(ACTIVITY_KEY);

    if (message) {
        alert(message);
    }

    window.location.replace(LOGIN_PAGE);
}

if (!token) {
    window.location.replace(LOGIN_PAGE);
} else {
    if (!localStorage.getItem(ACTIVITY_KEY)) {
        localStorage.setItem(ACTIVITY_KEY, Date.now().toString());
    }
}

function checkInactivity() {
    if (!localStorage.getItem("token")) {
        logoutUser();
        return true;
    }

    const lastActivity = Number(localStorage.getItem(ACTIVITY_KEY));

    if (!lastActivity) {
        localStorage.setItem(ACTIVITY_KEY, Date.now().toString());
        return false;
    }

    if (Date.now() - lastActivity >= IDLE_TIMEOUT) {
        logoutUser("You have been logged out due to 20 minutes of inactivity.");
        return true;
    }

    return false;
}

function updateLastActivity() {
    if (checkInactivity()) return;

    const now = Date.now();
    const lastActivity = Number(localStorage.getItem(ACTIVITY_KEY)) || 0;

    if (now - lastActivity >= 5000) {
        localStorage.setItem(ACTIVITY_KEY, now.toString());
    }
}

if (token && !checkInactivity()) {
    window.addEventListener("mousemove", updateLastActivity);
    window.addEventListener("mousedown", updateLastActivity);
    window.addEventListener("keydown", updateLastActivity);
    window.addEventListener("scroll", updateLastActivity);
    window.addEventListener("click", updateLastActivity);
    window.addEventListener("touchstart", updateLastActivity);

    window.addEventListener("focus", checkInactivity);

    document.addEventListener("visibilitychange", function() {
        if (!document.hidden) {
            checkInactivity();
        }
    });

    window.addEventListener("storage", function(event) {
        if (event.key === "token" && !event.newValue) {
            logoutUser();
        }
    });

    setInterval(checkInactivity, 15000);
}

const originalFetch = window.fetch.bind(window);

window.fetch = async function(url, options = {}) {
    const requestUrl = typeof url === "string" ? url : url.url;

    if (!requestUrl || !requestUrl.includes("/api/")) {
        return originalFetch(url, options);
    }

    if (
        requestUrl.includes("/api/auth/login") ||
        requestUrl.includes("/api/auth/register")
    ) {
        return originalFetch(url, options);
    }

    if (checkInactivity()) {
        throw new Error("Session expired. Please login again.");
    }

    const currentToken = localStorage.getItem("token");

    if (!currentToken) {
        logoutUser();
        throw new Error("Please login first.");
    }

    const headers = new Headers(options.headers || {});
    headers.set("Authorization", `Bearer ${currentToken}`);

    const response = await originalFetch(url, {
        ...options,
        headers
    });

    if (response.status === 401 || response.status === 403) {
        logoutUser("Your session is invalid or expired. Please login again.");
        throw new Error("Invalid or expired token.");
    }

    return response;
};

// Sidebar Navigation
const navLinks = document.querySelectorAll(".sidebar nav a");
const currentPage = window.location.pathname.split("/").pop() || "index.html";

navLinks.forEach(link => {
    const linkPage = link.getAttribute("href");

    if (linkPage === currentPage) {
        link.classList.add("active");
    } else {
        link.classList.remove("active");
    }
});

// Logout Functionality
const logoutBtn = document.getElementById("logoutBtn");

if (logoutBtn) {
    logoutBtn.addEventListener("click", function(event) {
        event.preventDefault();

        if (confirm("Are you sure you want to logout?")) {
            logoutUser();
        }
    });
}

// Dashboard Data
async function loadDashboardStats() {
    if (!document.getElementById("totalPatients")) return;

    try {
        const response = await fetch("https://dawar-clinic-backend.vercel.app/api/dashboard-stats");
        if (!response.ok) throw new Error("Failed to load dashboard data");

        const data = await response.json();

        document.getElementById("totalPatients").textContent = data.total_patients;
        document.getElementById("totalDoctors").textContent = data.total_doctors;
        document.getElementById("appointmentsToday").textContent = data.appointments_today;
        document.getElementById("pendingAppointments").textContent = data.pending_appointments;
    } catch (error) {
        console.log(error.message);
    }
}

// Patients Data
async function loadPatients() {
    const tableBody = document.getElementById("patientsTableBody");
    if (!tableBody) return;

    try {
        const response = await fetch("https://dawar-clinic-backend.vercel.app/api/patients");
        if (!response.ok) throw new Error("Failed to load patients");

        const patients = await response.json();

        if (patients.length === 0) {
            tableBody.innerHTML = `<tr><td colspan="6">No patients found.</td></tr>`;
            return;
        }

        tableBody.innerHTML = "";

        patients.forEach(patient => {
            const row = document.createElement("tr");

            [
                patient.patient_id,
                patient.patient_name,
                patient.phone || "N/A",
                patient.age,
                patient.gender
            ].forEach(value => {
                const cell = document.createElement("td");
                cell.textContent = value;
                row.appendChild(cell);
            });

            const actionCell = document.createElement("td");

            const editBtn = document.createElement("button");
            editBtn.textContent = "Edit";
            editBtn.className = "btn btn-sm btn-warning me-2";
            editBtn.dataset.id = patient.patient_id;

            const deleteBtn = document.createElement("button");
            deleteBtn.textContent = "Delete";
            deleteBtn.className = "btn btn-sm btn-danger";
            deleteBtn.dataset.id = patient.patient_id;

            actionCell.appendChild(editBtn);
            actionCell.appendChild(deleteBtn);
            row.appendChild(actionCell);
            tableBody.appendChild(row);
        });
    } catch (error) {
        console.log(error.message);
        tableBody.innerHTML = `<tr><td colspan="6">Failed to load patients.</td></tr>`;
    }
}

// Doctors Data
async function loadDoctors() {
    const tableBody = document.getElementById("doctorsTableBody");
    if (!tableBody) return;

    try {
        const response = await fetch("https://dawar-clinic-backend.vercel.app/api/doctors");
        if (!response.ok) throw new Error("Failed to load doctors");

        const doctors = await response.json();

        if (doctors.length === 0) {
            tableBody.innerHTML = `<tr><td colspan="5">No doctors found.</td></tr>`;
            return;
        }

        tableBody.innerHTML = "";

        doctors.forEach(doctor => {
            const row = document.createElement("tr");
            row.dataset.departmentId = doctor.department_id || "";

            [
                doctor.doctor_id,
                doctor.doctor_name,
                doctor.phone || "N/A",
                doctor.department_name || "Not Assigned"
            ].forEach(value => {
                const cell = document.createElement("td");
                cell.textContent = value;
                row.appendChild(cell);
            });

            const actionCell = document.createElement("td");

            const editBtn = document.createElement("button");
            editBtn.textContent = "Edit";
            editBtn.className = "btn btn-sm btn-warning me-2";
            editBtn.dataset.id = doctor.doctor_id;

            const deleteBtn = document.createElement("button");
            deleteBtn.textContent = "Delete";
            deleteBtn.className = "btn btn-sm btn-danger";
            deleteBtn.dataset.id = doctor.doctor_id;

            actionCell.appendChild(editBtn);
            actionCell.appendChild(deleteBtn);
            row.appendChild(actionCell);
            tableBody.appendChild(row);
        });
    } catch (error) {
        console.log(error.message);
        tableBody.innerHTML = `<tr><td colspan="5">Failed to load doctors.</td></tr>`;
    }
}

// Departments Data
async function loadDepartments() {
    const tableBody = document.getElementById("departmentsTableBody");
    if (!tableBody) return;

    try {
        const response = await fetch("https://dawar-clinic-backend.vercel.app/api/departments");
        if (!response.ok) throw new Error("Failed to load departments");

        const departments = await response.json();

        if (departments.length === 0) {
            tableBody.innerHTML = `<tr><td colspan="4">No departments found.</td></tr>`;
            return;
        }

        tableBody.innerHTML = "";

        departments.forEach(department => {
            const row = document.createElement("tr");

            [
                department.department_id,
                department.department_name,
                department.description || "N/A"
            ].forEach(value => {
                const cell = document.createElement("td");
                cell.textContent = value;
                row.appendChild(cell);
            });

            const actionCell = document.createElement("td");

            const editBtn = document.createElement("button");
            editBtn.textContent = "Edit";
            editBtn.className = "btn btn-sm btn-warning me-2";
            editBtn.dataset.id = department.department_id;

            const deleteBtn = document.createElement("button");
            deleteBtn.textContent = "Delete";
            deleteBtn.className = "btn btn-sm btn-danger";
            deleteBtn.dataset.id = department.department_id;

            actionCell.appendChild(editBtn);
            actionCell.appendChild(deleteBtn);
            row.appendChild(actionCell);
            tableBody.appendChild(row);
        });
    } catch (error) {
        console.log(error.message);
        tableBody.innerHTML = `<tr><td colspan="4">Failed to load departments.</td></tr>`;
    }
}

// Doctor Department Dropdown
async function loadDoctorDepartmentOptions() {
    const select = document.getElementById("doctorDepartment");
    if (!select) return;

    try {
        const response = await fetch("https://dawar-clinic-backend.vercel.app/api/departments");
        if (!response.ok) throw new Error("Failed to load departments");

        const departments = await response.json();

        select.innerHTML = '<option value="">Select Department</option>';

        departments.forEach(department => {
            const option = document.createElement("option");
            option.value = department.department_id;
            option.textContent = department.department_name;
            select.appendChild(option);
        });
    } catch (error) {
        console.log(error.message);
        select.innerHTML = '<option value="">Failed to load departments</option>';
    }
}

// Appointments Data
async function loadAppointments() {
    const tableBody = document.getElementById("appointmentsTableBody");
    if (!tableBody) return;

    try {
        const response = await fetch("https://dawar-clinic-backend.vercel.app/api/appointments");
        if (!response.ok) throw new Error("Failed to load appointments");

        const appointments = await response.json();

        if (appointments.length === 0) {
            tableBody.innerHTML = `<tr><td colspan="8">No appointments found.</td></tr>`;
            return;
        }

        tableBody.innerHTML = "";

        appointments.forEach(appointment => {
            const date = new Date(appointment.appointment_date);

            const parts = new Intl.DateTimeFormat("en-GB", {
                timeZone: "Asia/Karachi",
                year: "numeric",
                month: "2-digit",
                day: "2-digit"
            }).formatToParts(date);

            const dateParts = {};

            parts.forEach(part => {
                dateParts[part.type] = part.value;
            });

            const appointmentDate = `${dateParts.year}-${dateParts.month}-${dateParts.day}`;
            const row = document.createElement("tr");

            row.dataset.patientId = appointment.patient_id;
            row.dataset.doctorId = appointment.doctor_id;
            row.dataset.appointmentDate = appointmentDate;
            row.dataset.appointmentTime = String(appointment.appointment_time).slice(0, 5);
            row.dataset.status = appointment.status;
            row.dataset.reason = appointment.reason || "";

            [
                appointment.appointment_id,
                appointment.patient_name,
                appointment.doctor_name,
                `${dateParts.day}/${dateParts.month}/${dateParts.year}`,
                String(appointment.appointment_time).slice(0, 5),
                appointment.status,
                appointment.reason || "N/A"
            ].forEach(value => {
                const cell = document.createElement("td");
                cell.textContent = value;
                row.appendChild(cell);
            });

            const actionCell = document.createElement("td");

            const editBtn = document.createElement("button");
            editBtn.textContent = "Edit";
            editBtn.className = "btn btn-sm btn-warning me-2";
            editBtn.dataset.id = appointment.appointment_id;

            const deleteBtn = document.createElement("button");
            deleteBtn.textContent = "Delete";
            deleteBtn.className = "btn btn-sm btn-danger";
            deleteBtn.dataset.id = appointment.appointment_id;

            actionCell.appendChild(editBtn);
            actionCell.appendChild(deleteBtn);
            row.appendChild(actionCell);
            tableBody.appendChild(row);
        });
    } catch (error) {
        console.log(error.message);
        tableBody.innerHTML = `<tr><td colspan="8">Failed to load appointments.</td></tr>`;
    }
}

// Appointment Dropdowns
async function loadAppointmentOptions() {
    const patientSelect = document.getElementById("appointmentPatient");
    const doctorSelect = document.getElementById("appointmentDoctor");

    if (!patientSelect || !doctorSelect) return;

    try {
        const [patientResponse, doctorResponse] = await Promise.all([
            fetch("https://dawar-clinic-backend.vercel.app/api/patients"),
            fetch("https://dawar-clinic-backend.vercel.app/api/doctors")
        ]);

        if (!patientResponse.ok || !doctorResponse.ok) {
            throw new Error("Failed to load patients or doctors");
        }

        const [patients, doctors] = await Promise.all([
            patientResponse.json(),
            doctorResponse.json()
        ]);

        patientSelect.innerHTML = '<option value="">Select Patient</option>';
        doctorSelect.innerHTML = '<option value="">Select Doctor</option>';

        patients.forEach(patient => {
            const option = document.createElement("option");
            option.value = patient.patient_id;
            option.textContent = patient.patient_name;
            patientSelect.appendChild(option);
        });

        doctors.forEach(doctor => {
            const option = document.createElement("option");
            option.value = doctor.doctor_id;
            option.textContent = doctor.doctor_name;
            doctorSelect.appendChild(option);
        });
    } catch (error) {
        console.log(error.message);
    }
}

// Medical Records Data
async function loadMedicalRecords() {
    const tableBody = document.getElementById("medicalRecordsTableBody");
    if (!tableBody) return;

    try {
        const response = await fetch("https://dawar-clinic-backend.vercel.app/api/medical-records");
        if (!response.ok) throw new Error("Failed to load medical records");

        const records = await response.json();

        if (records.length === 0) {
            tableBody.innerHTML = `<tr><td colspan="8">No medical records found.</td></tr>`;
            return;
        }

        tableBody.innerHTML = "";

        records.forEach(record => {
            const row = document.createElement("tr");
            let followUp = "N/A";

            if (record.follow_up_date) {
                const parts = new Intl.DateTimeFormat("en-GB", {
                    timeZone: "Asia/Karachi",
                    day: "2-digit",
                    month: "2-digit",
                    year: "numeric"
                }).formatToParts(new Date(record.follow_up_date));

                const dateParts = {};
                parts.forEach(part => dateParts[part.type] = part.value);
                followUp = `${dateParts.day}/${dateParts.month}/${dateParts.year}`;
            }

            row.dataset.patientId = record.patient_id;
            row.dataset.doctorId = record.doctor_id;
            row.dataset.diagnosis = record.diagnosis;
            row.dataset.medicineName = record.medicine_name;
            row.dataset.dosage = record.dosage;
            row.dataset.doctorNotes = record.doctor_notes || "";

            row.dataset.followUpDate = record.follow_up_date
                ? new Date(record.follow_up_date).toISOString().split("T")[0]
                : "";

            [
                record.record_id,
                record.patient_name,
                record.doctor_name,
                record.diagnosis,
                record.medicine_name,
                record.dosage,
                followUp
            ].forEach(value => {
                const cell = document.createElement("td");
                cell.textContent = value;
                row.appendChild(cell);
            });

            const actionCell = document.createElement("td");

            const editBtn = document.createElement("button");
            editBtn.textContent = "Edit";
            editBtn.className = "btn btn-sm btn-warning me-2";
            editBtn.dataset.id = record.record_id;

            const deleteBtn = document.createElement("button");
            deleteBtn.textContent = "Delete";
            deleteBtn.className = "btn btn-sm btn-danger";
            deleteBtn.dataset.id = record.record_id;

            actionCell.appendChild(editBtn);
            actionCell.appendChild(deleteBtn);
            row.appendChild(actionCell);
            tableBody.appendChild(row);
        });
    } catch (error) {
        console.log(error.message);
        tableBody.innerHTML = `<tr><td colspan="8">Failed to load medical records.</td></tr>`;
    }
}

// Medical Record Patient and Doctor Dropdowns
async function loadMedicalRecordOptions() {
    const patientSelect = document.getElementById("recordPatient");
    const doctorSelect = document.getElementById("recordDoctor");

    if (!patientSelect || !doctorSelect) return;

    try {
        const [patientResponse, doctorResponse] = await Promise.all([
            fetch("https://dawar-clinic-backend.vercel.app/api/patients"),
            fetch("https://dawar-clinic-backend.vercel.app/api/doctors")
        ]);

        if (!patientResponse.ok || !doctorResponse.ok) {
            throw new Error("Failed to load patients or doctors");
        }

        const [patients, doctors] = await Promise.all([
            patientResponse.json(),
            doctorResponse.json()
        ]);

        patientSelect.innerHTML = '<option value="">Select Patient</option>';
        doctorSelect.innerHTML = '<option value="">Select Doctor</option>';

        patients.forEach(patient => {
            const option = document.createElement("option");
            option.value = patient.patient_id;
            option.textContent = patient.patient_name;
            patientSelect.appendChild(option);
        });

        doctors.forEach(doctor => {
            const option = document.createElement("option");
            option.value = doctor.doctor_id;
            option.textContent = doctor.doctor_name;
            doctorSelect.appendChild(option);
        });
    } catch (error) {
        console.log(error.message);
    }
}

// Page Load
loadDashboardStats();
loadPatients();
loadDoctors();
loadDepartments();
loadDoctorDepartmentOptions();
loadAppointments();
loadAppointmentOptions();
loadMedicalRecords();
loadMedicalRecordOptions();

// Patient Form Elements
const addPatientBtn = document.getElementById("addPatientBtn");
const patientFormSection = document.getElementById("patientFormSection");
const patientForm = document.getElementById("patientForm");
const cancelPatientBtn = document.getElementById("cancelPatientBtn");
const patientFormTitle = document.getElementById("patientFormTitle");
const savePatientBtn = document.getElementById("savePatientBtn");

let editingPatientId = null;

if (addPatientBtn && patientFormSection) {
    addPatientBtn.addEventListener("click", function() {
        editingPatientId = null;
        patientForm.reset();
        patientFormTitle.textContent = "Add New Patient";
        savePatientBtn.textContent = "Save Patient";
        patientFormSection.hidden = false;
    });
}

if (cancelPatientBtn) {
    cancelPatientBtn.addEventListener("click", function() {
        patientForm.reset();
        editingPatientId = null;
        patientFormTitle.textContent = "Add New Patient";
        savePatientBtn.textContent = "Save Patient";
        patientFormSection.hidden = true;
    });
}

if (patientForm) {
    patientForm.addEventListener("submit", async function(event) {
        event.preventDefault();

        try {
            const patientData = {
                patient_name: document.getElementById("patientName").value.trim(),
                phone: document.getElementById("patientPhone").value.trim(),
                age: Number(document.getElementById("patientAge").value),
                gender: document.getElementById("patientGender").value
            };

            const url = editingPatientId !== null
                ? `https://dawar-clinic-backend.vercel.app/api/patients/${editingPatientId}`
                : "https://dawar-clinic-backend.vercel.app/api/patients";

            const response = await fetch(url, {
                method: editingPatientId !== null ? "PUT" : "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(patientData)
            });

            const result = await response.json();
            if (!response.ok) throw new Error(result.message);

            alert(editingPatientId !== null ? "Patient updated successfully!" : "Patient added successfully!");

            patientForm.reset();
            patientFormSection.hidden = true;
            editingPatientId = null;
            patientFormTitle.textContent = "Add New Patient";
            savePatientBtn.textContent = "Save Patient";

            await loadPatients();
            await loadDashboardStats();
        } catch (error) {
            console.log(error.message);
            alert(error.message || "Operation failed!");
        }
    });
}

const patientsTableBody = document.getElementById("patientsTableBody");

if (patientsTableBody) {
    patientsTableBody.addEventListener("click", async function(event) {
        const editBtn = event.target.closest(".btn-warning");
        const deleteBtn = event.target.closest(".btn-danger");

        if (editBtn) {
            const row = editBtn.closest("tr");
            editingPatientId = editBtn.dataset.id;

            document.getElementById("patientName").value = row.cells[1].textContent;
            document.getElementById("patientPhone").value = row.cells[2].textContent === "N/A" ? "" : row.cells[2].textContent;
            document.getElementById("patientAge").value = row.cells[3].textContent;
            document.getElementById("patientGender").value = row.cells[4].textContent;

            patientFormTitle.textContent = "Edit Patient";
            savePatientBtn.textContent = "Update Patient";
            patientFormSection.hidden = false;
            return;
        }

        if (deleteBtn) {
            const patientId = deleteBtn.dataset.id;
            if (!confirm("Are you sure you want to delete this patient?")) return;

            try {
                const response = await fetch(`https://dawar-clinic-backend.vercel.app/api/patients/${patientId}`, {
                    method: "DELETE"
                });

                const result = await response.json();
                if (!response.ok) throw new Error(result.message);

                alert("Patient deleted successfully!");
                await loadPatients();
                await loadDashboardStats();
            } catch (error) {
                alert(error.message);
                console.log(error.message);
            }
        }
    });
}

// Doctor Form Elements
const addDoctorBtn = document.getElementById("addDoctorBtn");
const doctorFormSection = document.getElementById("doctorFormSection");
const doctorForm = document.getElementById("doctorForm");
const cancelDoctorBtn = document.getElementById("cancelDoctorBtn");
const doctorFormTitle = document.getElementById("doctorFormTitle");
const saveDoctorBtn = document.getElementById("saveDoctorBtn");
const doctorDepartment = document.getElementById("doctorDepartment");

let editingDoctorId = null;

if (addDoctorBtn && doctorFormSection) {
    addDoctorBtn.addEventListener("click", async function() {
        editingDoctorId = null;
        doctorForm.reset();
        await loadDoctorDepartmentOptions();

        doctorFormTitle.textContent = "Add New Doctor";
        saveDoctorBtn.textContent = "Save Doctor";
        doctorFormSection.hidden = false;
    });
}

if (cancelDoctorBtn) {
    cancelDoctorBtn.addEventListener("click", function() {
        doctorForm.reset();
        editingDoctorId = null;
        doctorFormTitle.textContent = "Add New Doctor";
        saveDoctorBtn.textContent = "Save Doctor";
        doctorFormSection.hidden = true;
    });
}

if (doctorForm) {
    doctorForm.addEventListener("submit", async function(event) {
        event.preventDefault();

        try {
            const doctorData = {
                doctor_name: document.getElementById("doctorName").value.trim(),
                phone: document.getElementById("doctorPhone").value.trim(),
                department_id: Number(doctorDepartment.value)
            };

            const url = editingDoctorId !== null
                ? `https://dawar-clinic-backend.vercel.app/api/doctors/${editingDoctorId}`
                : "https://dawar-clinic-backend.vercel.app/api/doctors";

            const response = await fetch(url, {
                method: editingDoctorId !== null ? "PUT" : "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(doctorData)
            });

            const result = await response.json();
            if (!response.ok) throw new Error(result.message);

            alert(editingDoctorId !== null ? "Doctor updated successfully!" : "Doctor added successfully!");

            doctorForm.reset();
            doctorFormSection.hidden = true;
            editingDoctorId = null;
            doctorFormTitle.textContent = "Add New Doctor";
            saveDoctorBtn.textContent = "Save Doctor";

            await loadDoctors();
            await loadDashboardStats();
        } catch (error) {
            console.log(error.message);
            alert(error.message || "Operation failed!");
        }
    });
}

const doctorsTableBody = document.getElementById("doctorsTableBody");

if (doctorsTableBody) {
    doctorsTableBody.addEventListener("click", async function(event) {
        const editBtn = event.target.closest(".btn-warning");
        const deleteBtn = event.target.closest(".btn-danger");

        if (editBtn) {
            const row = editBtn.closest("tr");
            editingDoctorId = editBtn.dataset.id;
            await loadDoctorDepartmentOptions();

            document.getElementById("doctorName").value = row.cells[1].textContent;
            document.getElementById("doctorPhone").value = row.cells[2].textContent === "N/A" ? "" : row.cells[2].textContent;
            doctorDepartment.value = row.dataset.departmentId || "";

            doctorFormTitle.textContent = "Edit Doctor";
            saveDoctorBtn.textContent = "Update Doctor";
            doctorFormSection.hidden = false;
            return;
        }

        if (deleteBtn) {
            const doctorId = deleteBtn.dataset.id;
            if (!confirm("Are you sure you want to delete this doctor?")) return;

            try {
                const response = await fetch(`https://dawar-clinic-backend.vercel.app/api/doctors/${doctorId}`, {
                    method: "DELETE"
                });

                const result = await response.json();
                if (!response.ok) throw new Error(result.message);

                alert("Doctor deleted successfully!");
                await loadDoctors();
                await loadDashboardStats();
            } catch (error) {
                alert(error.message);
                console.log(error.message);
            }
        }
    });
}

// Department Form Elements
const addDepartmentBtn = document.getElementById("addDepartmentBtn");
const departmentFormSection = document.getElementById("departmentFormSection");
const departmentForm = document.getElementById("departmentForm");
const cancelDepartmentBtn = document.getElementById("cancelDepartmentBtn");
const departmentFormTitle = document.getElementById("departmentFormTitle");
const saveDepartmentBtn = document.getElementById("saveDepartmentBtn");

let editingDepartmentId = null;

if (addDepartmentBtn && departmentFormSection) {
    addDepartmentBtn.addEventListener("click", function() {
        editingDepartmentId = null;
        departmentForm.reset();
        departmentFormTitle.textContent = "Add New Department";
        saveDepartmentBtn.textContent = "Save Department";
        departmentFormSection.hidden = false;
    });
}

if (cancelDepartmentBtn) {
    cancelDepartmentBtn.addEventListener("click", function() {
        departmentForm.reset();
        editingDepartmentId = null;
        departmentFormTitle.textContent = "Add New Department";
        saveDepartmentBtn.textContent = "Save Department";
        departmentFormSection.hidden = true;
    });
}

if (departmentForm) {
    departmentForm.addEventListener("submit", async function(event) {
        event.preventDefault();

        try {
            const departmentData = {
                department_name: document.getElementById("departmentName").value.trim(),
                description: document.getElementById("departmentDescription").value.trim()
            };

            const url = editingDepartmentId !== null
                ? `https://dawar-clinic-backend.vercel.app/api/departments/${editingDepartmentId}`
                : "https://dawar-clinic-backend.vercel.app/api/departments";

            const response = await fetch(url, {
                method: editingDepartmentId !== null ? "PUT" : "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(departmentData)
            });

            const result = await response.json();
            if (!response.ok) throw new Error(result.message);

            alert(editingDepartmentId !== null ? "Department updated successfully!" : "Department added successfully!");

            departmentForm.reset();
            departmentFormSection.hidden = true;
            editingDepartmentId = null;
            departmentFormTitle.textContent = "Add New Department";
            saveDepartmentBtn.textContent = "Save Department";

            await loadDepartments();
            await loadDoctorDepartmentOptions();
        } catch (error) {
            console.log(error.message);
            alert(error.message || "Operation failed!");
        }
    });
}

const departmentsTableBody = document.getElementById("departmentsTableBody");

if (departmentsTableBody) {
    departmentsTableBody.addEventListener("click", async function(event) {
        const editBtn = event.target.closest(".btn-warning");
        const deleteBtn = event.target.closest(".btn-danger");

        if (editBtn) {
            const row = editBtn.closest("tr");
            editingDepartmentId = editBtn.dataset.id;

            document.getElementById("departmentName").value = row.cells[1].textContent;
            document.getElementById("departmentDescription").value = row.cells[2].textContent === "N/A" ? "" : row.cells[2].textContent;

            departmentFormTitle.textContent = "Edit Department";
            saveDepartmentBtn.textContent = "Update Department";
            departmentFormSection.hidden = false;
            return;
        }

        if (deleteBtn) {
            const departmentId = deleteBtn.dataset.id;
            if (!confirm("Are you sure you want to delete this department?")) return;

            try {
                const response = await fetch(`https://dawar-clinic-backend.vercel.app/api/departments/${departmentId}`, {
                    method: "DELETE"
                });

                const result = await response.json();
                if (!response.ok) throw new Error(result.message);

                alert("Department deleted successfully!");
                await loadDepartments();
                await loadDoctorDepartmentOptions();
            } catch (error) {
                alert(error.message);
                console.log(error.message);
            }
        }
    });
}

// Appointment Form Elements
const addAppointmentBtn = document.getElementById("addAppointmentBtn");
const appointmentFormSection = document.getElementById("appointmentFormSection");
const appointmentForm = document.getElementById("appointmentForm");
const cancelAppointmentBtn = document.getElementById("cancelAppointmentBtn");
const appointmentFormTitle = document.getElementById("appointmentFormTitle");
const saveAppointmentBtn = document.getElementById("saveAppointmentBtn");

let editingAppointmentId = null;

if (addAppointmentBtn && appointmentFormSection) {
    addAppointmentBtn.addEventListener("click", async function() {
        editingAppointmentId = null;
        appointmentForm.reset();
        await loadAppointmentOptions();

        appointmentFormTitle.textContent = "Book New Appointment";
        saveAppointmentBtn.textContent = "Save Appointment";
        appointmentFormSection.hidden = false;
    });
}

if (cancelAppointmentBtn) {
    cancelAppointmentBtn.addEventListener("click", function() {
        appointmentForm.reset();
        editingAppointmentId = null;
        appointmentFormTitle.textContent = "Book New Appointment";
        saveAppointmentBtn.textContent = "Save Appointment";
        appointmentFormSection.hidden = true;
    });
}

if (appointmentForm) {
    appointmentForm.addEventListener("submit", async function(event) {
        event.preventDefault();

        try {
            const appointmentData = {
                patient_id: Number(document.getElementById("appointmentPatient").value),
                doctor_id: Number(document.getElementById("appointmentDoctor").value),
                appointment_date: document.getElementById("appointmentDate").value,
                appointment_time: document.getElementById("appointmentTime").value,
                status: document.getElementById("appointmentStatus").value,
                reason: document.getElementById("appointmentReason").value.trim()
            };

            const url = editingAppointmentId !== null
                ? `https://dawar-clinic-backend.vercel.app/api/appointments/${editingAppointmentId}`
                : "https://dawar-clinic-backend.vercel.app/api/appointments";

            const response = await fetch(url, {
                method: editingAppointmentId !== null ? "PUT" : "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(appointmentData)
            });

            const result = await response.json();
            if (!response.ok) throw new Error(result.message);

            alert(editingAppointmentId !== null ? "Appointment updated successfully!" : "Appointment added successfully!");

            appointmentForm.reset();
            appointmentFormSection.hidden = true;
            editingAppointmentId = null;
            appointmentFormTitle.textContent = "Book New Appointment";
            saveAppointmentBtn.textContent = "Save Appointment";

            await loadAppointments();
            await loadDashboardStats();
        } catch (error) {
            console.log(error.message);
            alert(error.message || "Operation failed!");
        }
    });
}

const appointmentsTableBody = document.getElementById("appointmentsTableBody");

if (appointmentsTableBody) {
    appointmentsTableBody.addEventListener("click", async function(event) {
        const editBtn = event.target.closest(".btn-warning");
        const deleteBtn = event.target.closest(".btn-danger");

        if (editBtn) {
            const row = editBtn.closest("tr");
            editingAppointmentId = editBtn.dataset.id;
            await loadAppointmentOptions();

            document.getElementById("appointmentPatient").value = row.dataset.patientId;
            document.getElementById("appointmentDoctor").value = row.dataset.doctorId;
            document.getElementById("appointmentDate").value = row.dataset.appointmentDate;
            document.getElementById("appointmentTime").value = row.dataset.appointmentTime;
            document.getElementById("appointmentStatus").value = row.dataset.status;
            document.getElementById("appointmentReason").value = row.dataset.reason;

            appointmentFormTitle.textContent = "Edit Appointment";
            saveAppointmentBtn.textContent = "Update Appointment";
            appointmentFormSection.hidden = false;
            return;
        }

        if (deleteBtn) {
            const appointmentId = deleteBtn.dataset.id;
            if (!confirm("Are you sure you want to delete this appointment?")) return;

            try {
                const response = await fetch(`https://dawar-clinic-backend.vercel.app/api/appointments/${appointmentId}`, {
                    method: "DELETE"
                });

                const result = await response.json();
                if (!response.ok) throw new Error(result.message);

                alert("Appointment deleted successfully!");
                await loadAppointments();
                await loadDashboardStats();
            } catch (error) {
                console.log(error.message);
                alert(error.message);
            }
        }
    });
}

// Medical Records Form Elements
const addMedicalRecordBtn = document.getElementById("addMedicalRecordBtn");
const medicalRecordFormSection = document.getElementById("medicalRecordFormSection");
const medicalRecordForm = document.getElementById("medicalRecordForm");
const cancelMedicalRecordBtn = document.getElementById("cancelMedicalRecordBtn");
const medicalRecordFormTitle = document.getElementById("medicalRecordFormTitle");
const saveMedicalRecordBtn = document.getElementById("saveMedicalRecordBtn");

let editingMedicalRecordId = null;

if (addMedicalRecordBtn && medicalRecordForm) {
    addMedicalRecordBtn.addEventListener("click", async function() {
        editingMedicalRecordId = null;
        medicalRecordForm.reset();
        await loadMedicalRecordOptions();

        medicalRecordFormTitle.textContent = "Add Medical Record";
        saveMedicalRecordBtn.textContent = "Save Medical Record";
        medicalRecordFormSection.hidden = false;
    });
}

if (cancelMedicalRecordBtn) {
    cancelMedicalRecordBtn.addEventListener("click", function() {
        medicalRecordForm.reset();
        editingMedicalRecordId = null;
        medicalRecordFormTitle.textContent = "Add Medical Record";
        saveMedicalRecordBtn.textContent = "Save Medical Record";
        medicalRecordFormSection.hidden = true;
    });
}

if (medicalRecordForm) {
    medicalRecordForm.addEventListener("submit", async function(event) {
        event.preventDefault();

        const medicalRecordData = {
            patient_id: Number(document.getElementById("recordPatient").value),
            doctor_id: Number(document.getElementById("recordDoctor").value),
            diagnosis: document.getElementById("diagnosis").value.trim(),
            medicine_name: document.getElementById("medicineName").value.trim(),
            dosage: document.getElementById("medicineDosage").value.trim(),
            doctor_notes: document.getElementById("doctorNotes").value.trim(),
            follow_up_date: document.getElementById("followUpDate").value || null
        };

        try {
            const url = editingMedicalRecordId !== null
                ? `https://dawar-clinic-backend.vercel.app/api/medical-records/${editingMedicalRecordId}`
                : "https://dawar-clinic-backend.vercel.app/api/medical-records";

            const response = await fetch(url, {
                method: editingMedicalRecordId !== null ? "PUT" : "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(medicalRecordData)
            });

            const result = await response.json();
            if (!response.ok) throw new Error(result.message || "Medical record operation failed");

            alert(editingMedicalRecordId !== null
                ? "Medical Record Updated Successfully!"
                : "Medical Record Saved Successfully!"
            );

            medicalRecordForm.reset();
            editingMedicalRecordId = null;
            medicalRecordFormTitle.textContent = "Add Medical Record";
            saveMedicalRecordBtn.textContent = "Save Medical Record";
            medicalRecordFormSection.hidden = true;

            await loadMedicalRecords();
        } catch (error) {
            alert(error.message);
            console.error(error);
        }
    });
}

const medicalRecordsTableBody = document.getElementById("medicalRecordsTableBody");

if (medicalRecordsTableBody) {
    medicalRecordsTableBody.addEventListener("click", async function(event) {
        const editBtn = event.target.closest(".btn-warning");
        const deleteBtn = event.target.closest(".btn-danger");

        if (editBtn) {
            const row = editBtn.closest("tr");
            editingMedicalRecordId = editBtn.dataset.id;

            await loadMedicalRecordOptions();

            document.getElementById("recordPatient").value = row.dataset.patientId;
            document.getElementById("recordDoctor").value = row.dataset.doctorId;
            document.getElementById("diagnosis").value = row.dataset.diagnosis;
            document.getElementById("medicineName").value = row.dataset.medicineName;
            document.getElementById("medicineDosage").value = row.dataset.dosage;
            document.getElementById("doctorNotes").value = row.dataset.doctorNotes;
            document.getElementById("followUpDate").value = row.dataset.followUpDate;

            medicalRecordFormTitle.textContent = "Edit Medical Record";
            saveMedicalRecordBtn.textContent = "Update Medical Record";
            medicalRecordFormSection.hidden = false;
            return;
        }

        if (deleteBtn) {
            const recordId = deleteBtn.dataset.id;
            if (!confirm("Are you sure you want to delete this medical record?")) return;

            try {
                const response = await fetch(
                    `https://dawar-clinic-backend.vercel.app/api/medical-records/${recordId}`,
                    { method: "DELETE" }
                );

                const result = await response.json();
                if (!response.ok) throw new Error(result.message || "Failed to delete record");

                alert("Medical Record Deleted Successfully!");
                await loadMedicalRecords();
            } catch (error) {
                alert(error.message);
                console.error(error);
            }
        }
    });
}

// Billing Data
async function loadBills() {
    const tableBody = document.getElementById("billsTableBody");
    if (!tableBody) return;

    try {
        const response = await fetch("https://dawar-clinic-backend.vercel.app/api/bills");
        if (!response.ok) throw new Error("Failed to load bills");

        const bills = await response.json();

        if (bills.length === 0) {
            tableBody.innerHTML = `<tr><td colspan="10">No bills found.</td></tr>`;
            return;
        }

        tableBody.innerHTML = "";

        bills.forEach(bill => {
            const row = document.createElement("tr");

            row.dataset.patientId = bill.patient_id;
            row.dataset.doctorId = bill.doctor_id;
            row.dataset.recordId = bill.record_id || "";
            row.dataset.consultationFee = bill.consultation_fee;
            row.dataset.medicineCharges = bill.medicine_charges;
            row.dataset.labCharges = bill.lab_charges;
            row.dataset.otherCharges = bill.other_charges;
            row.dataset.paidAmount = bill.paid_amount;
            row.dataset.paymentMethod = bill.payment_method || "";

            const billDate = bill.bill_date
                ? new Date(bill.bill_date).toLocaleDateString("en-GB", { timeZone: "UTC" })
                : "N/A";

            const total = Number(bill.total_amount);
            const paid = Number(bill.paid_amount);
            const remaining = total - paid;

            [
                bill.bill_id,
                bill.patient_name,
                bill.doctor_name,
                total.toFixed(2),
                paid.toFixed(2),
                remaining.toFixed(2),
                bill.payment_status,
                bill.payment_method || "N/A",
                billDate
            ].forEach(value => {
                const cell = document.createElement("td");
                cell.textContent = value;
                row.appendChild(cell);
            });

            const actionCell = document.createElement("td");

            const editBtn = document.createElement("button");
            editBtn.textContent = "Edit";
            editBtn.className = "btn btn-sm btn-warning me-2";
            editBtn.dataset.id = bill.bill_id;

            const deleteBtn = document.createElement("button");
            deleteBtn.textContent = "Delete";
            deleteBtn.className = "btn btn-sm btn-danger";
            deleteBtn.dataset.id = bill.bill_id;

            actionCell.appendChild(editBtn);
            actionCell.appendChild(deleteBtn);
            row.appendChild(actionCell);
            tableBody.appendChild(row);
        });
    } catch (error) {
        console.log(error.message);
        tableBody.innerHTML = `<tr><td colspan="10">Failed to load bills.</td></tr>`;
    }
}

// Billing Dropdown Options
async function loadBillOptions() {
    const patientSelect = document.getElementById("billPatient");
    const doctorSelect = document.getElementById("billDoctor");
    const recordSelect = document.getElementById("billRecord");

    if (!patientSelect || !doctorSelect || !recordSelect) return;

    try {
        const [patientResponse, doctorResponse, recordResponse] = await Promise.all([
            fetch("https://dawar-clinic-backend.vercel.app/api/patients"),
            fetch("https://dawar-clinic-backend.vercel.app/api/doctors"),
            fetch("https://dawar-clinic-backend.vercel.app/api/medical-records")
        ]);

        if (!patientResponse.ok || !doctorResponse.ok || !recordResponse.ok) {
            throw new Error("Failed to load billing options");
        }

        const [patients, doctors, records] = await Promise.all([
            patientResponse.json(),
            doctorResponse.json(),
            recordResponse.json()
        ]);

        patientSelect.innerHTML = '<option value="">Select Patient</option>';
        doctorSelect.innerHTML = '<option value="">Select Doctor</option>';
        recordSelect.innerHTML = '<option value="">No Medical Record</option>';

        patients.forEach(patient => {
            const option = document.createElement("option");
            option.value = patient.patient_id;
            option.textContent = patient.patient_name;
            patientSelect.appendChild(option);
        });

        doctors.forEach(doctor => {
            const option = document.createElement("option");
            option.value = doctor.doctor_id;
            option.textContent = doctor.doctor_name;
            doctorSelect.appendChild(option);
        });

        records.forEach(record => {
            const option = document.createElement("option");
            option.value = record.record_id;
            option.textContent = `#${record.record_id} - ${record.patient_name} - ${record.diagnosis}`;
            recordSelect.appendChild(option);
        });
    } catch (error) {
        console.log(error.message);
        alert("Failed to load patient, doctor or medical record options.");
    }
}

// Billing Form Elements
const addBillBtn = document.getElementById("addBillBtn");
const billFormSection = document.getElementById("billFormSection");
const billForm = document.getElementById("billForm");
const cancelBillBtn = document.getElementById("cancelBillBtn");
const billFormTitle = document.getElementById("billFormTitle");
const saveBillBtn = document.getElementById("saveBillBtn");

let editingBillId = null;

// Calculate Total Bill
function calculateBillTotal() {
    const consultation = Number(document.getElementById("consultationFee").value) || 0;
    const medicine = Number(document.getElementById("medicineCharges").value) || 0;
    const lab = Number(document.getElementById("labCharges").value) || 0;
    const other = Number(document.getElementById("otherCharges").value) || 0;

    document.getElementById("billTotal").value = (
        consultation + medicine + lab + other
    ).toFixed(2);
}

["consultationFee", "medicineCharges", "labCharges", "otherCharges"].forEach(id => {
    const input = document.getElementById(id);

    if (input) {
        input.addEventListener("input", calculateBillTotal);
    }
});

// Add New Bill
if (addBillBtn && billForm) {
    addBillBtn.addEventListener("click", async function() {
        editingBillId = null;
        billForm.reset();
        calculateBillTotal();

        await loadBillOptions();

        billFormTitle.textContent = "Create New Bill";
        saveBillBtn.textContent = "Save Bill";
        billFormSection.hidden = false;
    });
}

// Cancel Bill Form
if (cancelBillBtn) {
    cancelBillBtn.addEventListener("click", function() {
        billForm.reset();
        editingBillId = null;
        calculateBillTotal();

        billFormTitle.textContent = "Create New Bill";
        saveBillBtn.textContent = "Save Bill";
        billFormSection.hidden = true;
    });
}

// Save and Update Bill
if (billForm) {
    billForm.addEventListener("submit", async function(event) {
        event.preventDefault();

        const billData = {
            patient_id: Number(document.getElementById("billPatient").value),
            doctor_id: Number(document.getElementById("billDoctor").value),
            record_id: document.getElementById("billRecord").value
                ? Number(document.getElementById("billRecord").value)
                : null,
            consultation_fee: Number(document.getElementById("consultationFee").value),
            medicine_charges: Number(document.getElementById("medicineCharges").value),
            lab_charges: Number(document.getElementById("labCharges").value),
            other_charges: Number(document.getElementById("otherCharges").value),
            paid_amount: Number(document.getElementById("paidAmount").value),
            payment_method: document.getElementById("paymentMethod").value
        };

        try {
            const url = editingBillId !== null
                ? `https://dawar-clinic-backend.vercel.app/api/bills/${editingBillId}`
                : "https://dawar-clinic-backend.vercel.app/api/bills";

            const response = await fetch(url, {
                method: editingBillId !== null ? "PUT" : "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(billData)
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || "Bill operation failed");
            }

            alert(editingBillId !== null
                ? "Bill Updated Successfully!"
                : "Bill Created Successfully!"
            );

            billForm.reset();
            editingBillId = null;
            calculateBillTotal();

            billFormTitle.textContent = "Create New Bill";
            saveBillBtn.textContent = "Save Bill";
            billFormSection.hidden = true;

            await loadBills();
        } catch (error) {
            console.log(error.message);
            alert(error.message);
        }
    });
}

// Edit and Delete Bills
const billsTableBody = document.getElementById("billsTableBody");

if (billsTableBody) {
    billsTableBody.addEventListener("click", async function(event) {
        const editBtn = event.target.closest(".btn-warning");
        const deleteBtn = event.target.closest(".btn-danger");

        if (editBtn) {
            const row = editBtn.closest("tr");
            editingBillId = editBtn.dataset.id;

            await loadBillOptions();

            document.getElementById("billPatient").value = row.dataset.patientId;
            document.getElementById("billDoctor").value = row.dataset.doctorId;
            document.getElementById("billRecord").value = row.dataset.recordId;
            document.getElementById("consultationFee").value = row.dataset.consultationFee;
            document.getElementById("medicineCharges").value = row.dataset.medicineCharges;
            document.getElementById("labCharges").value = row.dataset.labCharges;
            document.getElementById("otherCharges").value = row.dataset.otherCharges;
            document.getElementById("paidAmount").value = row.dataset.paidAmount;
            document.getElementById("paymentMethod").value = row.dataset.paymentMethod;

            calculateBillTotal();

            billFormTitle.textContent = "Edit Bill";
            saveBillBtn.textContent = "Update Bill";
            billFormSection.hidden = false;
            return;
        }

        if (deleteBtn) {
            const billId = deleteBtn.dataset.id;

            if (!confirm("Are you sure you want to delete this bill?")) return;

            try {
                const response = await fetch(
                    `https://dawar-clinic-backend.vercel.app/api/bills/${billId}`,
                    { method: "DELETE" }
                );

                const result = await response.json();

                if (!response.ok) {
                    throw new Error(result.message || "Failed to delete bill");
                }

                alert("Bill Deleted Successfully!");
                await loadBills();
            } catch (error) {
                console.log(error.message);
                alert(error.message);
            }
        }
    });
}

// Load Bills
loadBills();

// Reports & Analytics
async function loadReports() {
    const patientsElement = document.getElementById("reportTotalPatients");
    if (!patientsElement) return;

    const message = document.getElementById("reportsMessage");

    try {
        const response = await fetch("https://dawar-clinic-backend.vercel.app/api/reports/summary");

        if (!response.ok) {
            throw new Error("Failed to load summary");
        }

        const data = await response.json();

        document.getElementById("reportTotalPatients").textContent = data.total_patients;
        document.getElementById("reportTotalDoctors").textContent = data.total_doctors;
        document.getElementById("reportTotalAppointments").textContent = data.total_appointments;
        document.getElementById("reportTotalBills").textContent = data.total_bills;

        document.getElementById("reportCollectedRevenue").textContent =
            "Rs. " + Number(data.collected_revenue).toLocaleString("en-PK");

        document.getElementById("reportOutstandingBalance").textContent =
            "Rs. " + Number(data.outstanding_balance).toLocaleString("en-PK");

        const revenueResponse = await fetch(
            "https://dawar-clinic-backend.vercel.app/api/reports/monthly-revenue"
        );

        if (!revenueResponse.ok) {
            throw new Error("Failed to load monthly revenue");
        }

        const revenueData = await revenueResponse.json();
        const tableBody = document.getElementById("revenueTableBody");

        tableBody.innerHTML = "";

        if (revenueData.length === 0) {
            tableBody.innerHTML =
                `<tr><td colspan="3">No revenue data available.</td></tr>`;
        } else {
            revenueData.forEach(item => {
                const row = document.createElement("tr");

                [
                    item.month_label,
                    "Rs. " + Number(item.collected).toLocaleString("en-PK"),
                    "Rs. " + Number(item.outstanding).toLocaleString("en-PK")
                ].forEach(value => {
                    const cell = document.createElement("td");
                    cell.textContent = value;
                    row.appendChild(cell);
                });

                tableBody.appendChild(row);
            });
        }
    } catch (error) {
        console.error("Reports Error:", error);

        if (message) {
            message.textContent =
                "Unable to load reports. Please check backend connection.";
        }
    }
}

// Load Reports
loadReports();
// Admin Profile
const adminProfilePageForm = document.getElementById("adminProfileForm");

async function loadAdminProfile() {
    if (!adminProfilePageForm) return;

    const message = document.getElementById("adminProfileMessage");

    try {
        const response = await fetch("https://dawar-clinic-backend.vercel.app/api/admin/profile");
        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Failed to load profile");
        }

        document.getElementById("adminProfileName").value = data.admin_name;
        document.getElementById("adminProfileEmail").value = data.email;

        document.getElementById("adminProfileCreatedAt").value =
            data.created_at
                ? new Date(data.created_at).toLocaleString("en-PK")
                : "N/A";

    } catch (error) {
        message.textContent = error.message;
        message.className = "text-danger mb-3";
        console.log(error.message);
    }
}

if (adminProfilePageForm) {
    loadAdminProfile();

    adminProfilePageForm.addEventListener("submit", async function(event) {
        event.preventDefault();

        const message = document.getElementById("adminProfileMessage");

        const profileData = {
            admin_name: document.getElementById("adminProfileName").value.trim(),
            email: document.getElementById("adminProfileEmail").value.trim()
        };

        try {
            const response = await fetch(
                "https://dawar-clinic-backend.vercel.app/api/admin/profile",
                {
                    method: "PUT",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify(profileData)
                }
            );

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || result.error || "Profile update failed");
            }

            message.textContent = result.message;
            message.className = "text-success mb-3";

            const updatedAdmin = {
                ...(JSON.parse(localStorage.getItem("admin")) || {}),
                ...result.admin
            };

            localStorage.setItem("admin", JSON.stringify(updatedAdmin));

            await loadAdminProfile();

            message.textContent = "Profile updated successfully!";
            message.className = "text-success mb-3";

        } catch (error) {
            message.textContent = error.message;
            message.className = "text-danger mb-3";
            console.log(error.message);
        }
    });
}
// Change Password Functionality

const changePasswordForm = document.getElementById("changePasswordForm");

if (changePasswordForm) {
    changePasswordForm.addEventListener("submit", async function(event) {
        event.preventDefault();

        const message = document.getElementById("changePasswordMessage");

        const passwordData = {
            current_password: document.getElementById("currentPassword").value,
            new_password: document.getElementById("newPassword").value,
            confirm_password: document.getElementById("confirmPassword").value
        };

        if (passwordData.new_password.length < 8) {
            message.textContent = "New password must be at least 8 characters.";
            message.className = "text-danger mb-3";
            return;
        }

        if (passwordData.new_password !== passwordData.confirm_password) {
            message.textContent = "New passwords do not match.";
            message.className = "text-danger mb-3";
            return;
        }

        try {
            const response = await fetch(
                "https://dawar-clinic-backend.vercel.app/api/admin/change-password",
                {
                    method: "PUT",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify(passwordData)
                }
            );

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || "Password change failed");
            }

            message.textContent = "Password changed successfully!";
            message.className = "text-success mb-3";

            changePasswordForm.reset();

        } catch (error) {
            message.textContent = error.message;
            message.className = "text-danger mb-3";
            console.log(error.message);
        }
    });
}
// Clinic Settings
const settingsForm = document.getElementById("settingsForm");

if (settingsForm) {

    const settingsMessage = document.getElementById("settingsMessage");

    // Load Clinic Settings
    async function loadClinicSettings() {
        try {
            const response = await fetch("https://dawar-clinic-backend.vercel.app/api/settings");

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || "Failed to load settings");
            }

            document.getElementById("clinicName").value = result.clinic_name || "";
            document.getElementById("clinicPhone").value = result.phone || "";
            document.getElementById("clinicEmail").value = result.email || "";
            document.getElementById("clinicAddress").value = result.address || "";
            document.getElementById("clinicHours").value = result.opening_hours || "";

        } catch (error) {
            settingsMessage.textContent = error.message;
            settingsMessage.className = "text-danger mb-3";
            console.log(error);
        }
    }

    // Save Clinic Settings
    settingsForm.addEventListener("submit", async function(event) {
        event.preventDefault();

        const settingsData = {
            clinic_name: document.getElementById("clinicName").value,
            phone: document.getElementById("clinicPhone").value,
            email: document.getElementById("clinicEmail").value,
            address: document.getElementById("clinicAddress").value,
            opening_hours: document.getElementById("clinicHours").value
        };

        try {
            const response = await fetch("https://dawar-clinic-backend.vercel.app/api/settings", {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(settingsData)
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || "Failed to update settings");
            }

            settingsMessage.textContent = result.message;
            settingsMessage.className = "text-success mb-3";

        } catch (error) {
            settingsMessage.textContent = error.message;
            settingsMessage.className = "text-danger mb-3";
            console.log(error);
        }
    });

    loadClinicSettings();
}