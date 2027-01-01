# Dawar Clinic Management System

A web-based Clinic Management System designed to simplify and manage the daily administrative operations of a clinic.

## Project Overview

Dawar Clinic Management System is a full-stack web application developed as a BS Computer Science term project at Kohat University of Science and Technology (KUST).

The system provides an admin dashboard to manage clinic operations, patient records, doctors, appointments, medical records, billing, and reports.

## Features

- Admin Registration and Login
- Secure Authentication using JWT
- Dashboard with Clinic Statistics
- Patient Management
- Doctor Management
- Department Management
- Appointment Management
- Medical Records Management
- Billing and Payments
- Reports and Analytics
- Clinic Settings
- Admin Profile Management
- Change Password

## Technologies Used

### Frontend

- HTML5
- CSS3
- JavaScript
- Bootstrap 5

### Backend

- Node.js
- Express.js
- PostgreSQL
- JSON Web Token (JWT)
- bcryptjs

### Database

- Neon PostgreSQL

## Database Tables

- admins
- patients
- doctors
- departments
- appointments
- medical_records
- bills
- clinic_settings

## Project Structure

```text
Dawar-Clinic-Management-System/
│
├── backend/
│   ├── Server.js
│   ├── db.js
│   └── package.json
│
├── frontend/
│   ├── admin-profile.html
│   ├── appointments.html
│   ├── billing.html
│   ├── change-password.html
│   ├── departments.html
│   ├── doctors.html
│   ├── index.html
│   ├── login.html
│   ├── medical-records.html
│   ├── patients.html
│   ├── reports.html
│   ├── settings.html
│   ├── login.js
│   ├── script.js
│   └── style.css
│
└── README.md
```

## Installation and Setup

### 1. View the Repository

Open the project repository on GitHub:

https://github.com/adnandawar036/Dawar-Clinic-Management-System

### 2. Clone the Repository

Open PowerShell or VS Code Terminal and run:

```bash
git clone https://github.com/adnandawar036/Dawar-Clinic-Management-System.git
```

Note: This is a terminal command. Do not paste it into your web browser.

### 3. Open the Project Folder

```bash
cd Dawar-Clinic-Management-System
```

### 4. Open the Backend Folder

```bash
cd backend
```

### 5. Install Dependencies

```bash
npm install
```

### 6. Configure Environment Variables

Create a `.env` file inside the backend folder and configure your database connection and authentication settings.

Example:

```env
PORT=3001
DATABASE_URL=your_postgresql_connection_string
JWT_SECRET=your_secret_key
```

Never upload your actual `.env` file or database credentials to GitHub.

### 7. Start the Backend Server

```bash
node Server.js
```

### 8. Run the Frontend

Open the frontend folder in VS Code and run `login.html` using the Live Server extension.

## API Overview

The backend provides REST APIs for:

| Module | Endpoint |
|---|---|
| Authentication | `/api/auth/register` |
| Admin Login | `/api/auth/login` |
| Dashboard | `/api/dashboard-stats` |
| Patients | `/api/patients` |
| Doctors | `/api/doctors` |
| Departments | `/api/departments` |
| Appointments | `/api/appointments` |
| Medical Records | `/api/medical-records` |
| Billing | `/api/bills` |
| Reports | `/api/reports/summary` |
| Monthly Revenue | `/api/reports/monthly-revenue` |
| Clinic Settings | `/api/settings` |
| Admin Profile | `/api/admin/profile` |
| Change Password | `/api/admin/change-password` |

Protected API endpoints require JWT authentication.

## Security

- Password hashing using bcryptjs
- JWT-based authentication
- Protected API routes
- Environment variables for sensitive configuration
- Centralized error handling

## Future Development and Planned Enhancements

The current version of Dawar Clinic Management System primarily focuses on administrative operations.

InshaAllah, future updates will expand the system into a complete multi-user Clinic Management Platform where different types of users can access the system according to their roles and permissions.

The planned system will support four main user roles:

### 1. Admin

- Full control over the clinic management system.
- Manage doctors, receptionists, and patients.
- Manage departments and appointments.
- Manage billing, reports, and clinic settings.
- Manage user accounts and system permissions.

### 2. Doctor

- Access assigned patients and appointments.
- View and manage permitted medical records.
- Manage clinical activities.
- Access a dedicated doctor dashboard.

### 3. Receptionist

- Register new patients.
- Manage patient appointments.
- Handle patient registration and reception activities.
- Access limited administrative information.

### 4. Patient

- Create and access a personal account.
- View personal appointments.
- Access permitted medical records.
- Manage personal information.

### Planned Role-Based Access Control

The future version will include Role-Based Access Control (RBAC).

Each user will have access only to the features and information permitted for their role. For example, patients will only be able to access their own records, while doctors will access records of their assigned patients.

**Note:** These multi-user features are planned for future development. They are not part of the currently completed Admin-focused version.

## Author

**Adnan Ahmad**

BS Computer Science

Kohat University of Science and Technology (KUST)

GitHub: [adnandawar036](https://github.com/adnandawar036)

---

**Project:** Dawar Clinic Management System

**Developed for:** BSCS Term Project