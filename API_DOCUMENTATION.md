# ColdGuard Backend API - Documentation

## Server Configuration
- **const BASE_URL = import.meta.env.VITE_API_URL | Pointe vers la base de donnée**

- **Base URL**: `http://localhost:3001`
- **Authentication**: JWT Bearer Token (in Authorization header)
- **Database**: PostgreSQL (localhost:5432)

---

## Authentication Endpoints

### 1. Register User
**POST** `/auth/register`

Create a new user account. User is automatically assigned the "user" role.

**Request Body:**
```json
{
  "nom": "Ahmed Brahim",
  "email": "ahmed@example.com",
  "password": "SecurePass123"
}
```

**Response (201):**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": 1,
    "nom": "Ahmed Brahim",
    "email": "ahmed@example.com",
    "created_at": "2026-05-09T02:47:57.503Z",
    "updated_at": "2026-05-09T02:47:57.503Z"
  },
  "roles": ["user"]
}
```

---

### 2. Login
**POST** `/auth/login`

Authenticate and get JWT token.

**Request Body:**
```json
{
  "email": "ahmed@example.com",
  "password": "SecurePass123"
}
```

**Response (200):**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": 1,
    "nom": "Ahmed Brahim",
    "email": "ahmed@example.com"
  },
  "roles": ["user", "admin"]
}
```

---

### 3. Get Current User Profile
**GET** `/auth/me`

Get authenticated user's profile. Requires JWT token.

**Headers:**
```
Authorization: Bearer <JWT_TOKEN>
```

**Response (200):**
```json
{
  "user": {
    "id": 1,
    "nom": "Ahmed Brahim",
    "email": "ahmed@example.com",
    "created_at": "2026-05-09T02:47:57.503Z",
    "updated_at": "2026-05-09T02:47:57.503Z"
  },
  "roles": ["user", "admin"]
}
```

---

## User Management (Admin Only)

### 4. Get All Users
**GET** `/utilisateurs`

List all users in the system. **Requires admin role**.

**Headers:**
```
Authorization: Bearer <ADMIN_JWT_TOKEN>
```

**Response (200):**
```json
[
  {
    "id": 1,
    "nom": "Ahmed Brahim",
    "email": "ahmed@example.com",
    "created_at": "2026-05-09T02:47:57.503Z",
    "updated_at": "2026-05-09T02:47:57.503Z"
  }
]
```

---

### 5. Get User by ID
**GET** `/utilisateurs/:id`

Get user profile. **Authenticated users can view their own profile; admins can view any user**.

**Response (200):**
```json
{
  "id": 1,
  "nom": "Ahmed Brahim",
  "email": "ahmed@example.com",
  "created_at": "2026-05-09T02:47:57.503Z",
  "updated_at": "2026-05-09T02:47:57.503Z"
}
```

---

### 6. Create User (Admin)
**POST** `/utilisateurs`

Create a new user with specified role. **Requires admin role**.

**Request Body:**
```json
{
  "nom": "John Doe",
  "email": "john@example.com",
  "password": "SecurePass123",
  "role": "manager"
}
```

**Valid Roles:** `admin`, `manager`, `user` (defaults to "user" if not specified)

**Response (201):**
```json
{
  "id": 2,
  "nom": "John Doe",
  "email": "john@example.com",
  "created_at": "2026-05-09T02:50:00.000Z",
  "updated_at": "2026-05-09T02:50:00.000Z",
  "role": "manager"
}
```

---

### 7. Update User
**PUT** `/utilisateurs/:id`

Update user details. **Authenticated users can update their own profile; admins can update any user**.

**Request Body (all fields optional):**
```json
{
  "nom": "Ahmed Ibrahim",
  "email": "newemail@example.com",
  "password": "NewSecurePass123"
}
```

**Response (200):**
```json
{
  "id": 1,
  "nom": "Ahmed Ibrahim",
  "email": "newemail@example.com",
  "created_at": "2026-05-09T02:47:57.503Z",
  "updated_at": "2026-05-09T02:51:00.000Z"
}
```

---

### 8. Delete User (Admin)
**DELETE** `/utilisateurs/:id`

Delete a user. **Requires admin role**.

**Response:** 204 No Content

---

## User Roles Management (Admin Only)

### 9. Get User Roles
**GET** `/user_roles`

Get roles. Admins see all roles, regular users see only their own. **Requires authentication**.

**Response (200):**
```json
[
  {
    "id": 1,
    "user_id": 1,
    "role": "admin",
    "created_at": "2026-05-09T02:47:57.503Z"
  },
  {
    "id": 2,
    "user_id": 1,
    "role": "user",
    "created_at": "2026-05-09T02:47:57.503Z"
  }
]
```

---

### 10. Add Role to User (Admin)
**POST** `/user_roles`

Assign a role to a user. **Requires admin role**.

**Request Body:**
```json
{
  "user_id": 2,
  "role": "manager"
}
```

**Valid Roles:** `admin`, `manager`, `user`

**Response (201):**
```json
{
  "id": 3,
  "user_id": 2,
  "role": "manager",
  "created_at": "2026-05-09T02:52:00.000Z"
}
```

---

### 11. Remove Role from User (Admin)
**DELETE** `/user_roles`

Remove a role from a user. **Requires admin role**.

**Request Body:**
```json
{
  "user_id": 2,
  "role": "manager"
}
```

**Response:** 204 No Content

---

## Sites Management

### 12. Get All Sites
**GET** `/sites`

List all monitoring sites.

**Response (200):**
```json
[
  {
    "id": 1,
    "nom": "Site Principale",
    "adresse": "123 Rue de la Paix",
    "created_at": "2026-05-09T02:48:42.89Z",
    "updated_at": "2026-05-09T02:48:42.89Z"
  }
]
```

---

### 13. Get Site by ID
**GET** `/sites/:id`

Get details of a specific site.

**Response (200):**
```json
{
  "id": 1,
  "nom": "Site Principale",
  "adresse": "123 Rue de la Paix",
  "created_at": "2026-05-09T02:48:42.89Z",
  "updated_at": "2026-05-09T02:48:42.89Z"
}
```

---

### 14. Create Site (Admin)
**POST** `/sites`

Create a new monitoring site. **Requires admin role**.

**Request Body:**
```json
{
  "nom": "Site Secondaire",
  "adresse": "456 Avenue des Fleurs"
}
```

**Response (201):**
```json
{
  "id": 2,
  "nom": "Site Secondaire",
  "adresse": "456 Avenue des Fleurs",
  "created_at": "2026-05-09T02:53:00.000Z",
  "updated_at": "2026-05-09T02:53:00.000Z"
}
```

---

### 15. Update Site (Admin)
**PUT** `/sites/:id`

Update site details. **Requires admin role**.

**Request Body (all fields optional):**
```json
{
  "nom": "Site Principale Modifiée",
  "adresse": "789 Rue Nouvelle"
}
```

**Response (200):**
```json
{
  "id": 1,
  "nom": "Site Principale Modifiée",
  "adresse": "789 Rue Nouvelle",
  "created_at": "2026-05-09T02:48:42.89Z",
  "updated_at": "2026-05-09T02:54:00.000Z"
}
```

---

### 16. Delete Site (Admin)
**DELETE** `/sites/:id`

Delete a site. **Requires admin role**.

**Response:** 204 No Content

---

## Sensors (Capteurs) Management

### 17. Get All Sensors
**GET** `/capteurs`

List all sensors.

**Query Parameters:**
- `site_id` (optional): Filter sensors by site ID

**Response (200):**
```json
[
  {
    "id": 1,
    "site_id": 1,
    "nom": "Capteur Entrée A",
    "type": "temperature",
    "temp_min": 15.5,
    "temp_max": 25.5,
    "actif": true,
    "created_at": "2026-05-09T02:55:00.000Z",
    "updated_at": "2026-05-09T02:55:00.000Z"
  }
]
```

---

### 18. Get Sensor by ID
**GET** `/capteurs/:id`

Get details of a specific sensor.

**Response (200):**
```json
{
  "id": 1,
  "site_id": 1,
  "nom": "Capteur Entrée A",
  "type": "temperature",
  "temp_min": 15.5,
  "temp_max": 25.5,
  "actif": true,
  "created_at": "2026-05-09T02:55:00.000Z",
  "updated_at": "2026-05-09T02:55:00.000Z"
}
```

---

### 19. Create Sensor (Admin)
**POST** `/capteurs`

Create a new sensor. **Requires admin role**.

**Request Body:**
```json
{
  "site_id": 1,
  "nom": "Capteur Entrée B",
  "type": "temperature",
  "temp_min": 14.0,
  "temp_max": 26.0,
  "actif": true
}
```

**Response (201):**
```json
{
  "id": 2,
  "site_id": 1,
  "nom": "Capteur Entrée B",
  "type": "temperature",
  "temp_min": 14.0,
  "temp_max": 26.0,
  "actif": true,
  "created_at": "2026-05-09T02:56:00.000Z",
  "updated_at": "2026-05-09T02:56:00.000Z"
}
```

---

### 20. Update Sensor (Admin)
**PUT** `/capteurs/:id`

Update sensor details. **Requires admin role**.

**Request Body (all fields optional):**
```json
{
  "nom": "Capteur Entrée B Modifié",
  "temp_min": 13.0,
  "temp_max": 27.0
}
```

**Response (200):**
```json
{
  "id": 2,
  "site_id": 1,
  "nom": "Capteur Entrée B Modifié",
  "type": "temperature",
  "temp_min": 13.0,
  "temp_max": 27.0,
  "actif": true,
  "created_at": "2026-05-09T02:56:00.000Z",
  "updated_at": "2026-05-09T02:57:00.000Z"
}
```

---

### 21. Delete Sensor (Admin)
**DELETE** `/capteurs/:id`

Delete a sensor. **Requires admin role**.

**Response:** 204 No Content

---

## Measurements (Mesures) Management

### 22. Get All Measurements
**GET** `/mesures`

List all measurements.

**Query Parameters:**
- `capteur_id` (optional): Filter measurements by sensor ID

**Response (200):**
```json
[
  {
    "id": 1,
    "capteur_id": 1,
    "temperature": 18.5,
    "humidite": 65.2,
    "timestamp": "2026-05-09T02:58:00.000Z"
  }
]
```

---

### 23. Get Measurement by ID
**GET** `/mesures/:id`

Get details of a specific measurement.

**Response (200):**
```json
{
  "id": 1,
  "capteur_id": 1,
  "temperature": 18.5,
  "humidite": 65.2,
  "timestamp": "2026-05-09T02:58:00.000Z"
}
```

---

### 24. Create Measurement (Admin)
**POST** `/mesures`

Record a new measurement. **Requires admin role**.

**Request Body:**
```json
{
  "capteur_id": 1,
  "temperature": 19.2,
  "humidite": 68.5,
  "timestamp": "2026-05-09T02:59:00.000Z"
}
```

**Note:** If `timestamp` is not provided, current time is used.

**Response (201):**
```json
{
  "id": 2,
  "capteur_id": 1,
  "temperature": 19.2,
  "humidite": 68.5,
  "timestamp": "2026-05-09T02:59:00.000Z"
}
```

---

### 25. Update Measurement (Admin)
**PUT** `/mesures/:id`

Update measurement data. **Requires admin role**.

**Request Body (all fields optional):**
```json
{
  "temperature": 20.5,
  "humidite": 70.0
}
```

**Response (200):**
```json
{
  "id": 2,
  "capteur_id": 1,
  "temperature": 20.5,
  "humidite": 70.0,
  "timestamp": "2026-05-09T02:59:00.000Z"
}
```

---

### 26. Delete Measurement (Admin)
**DELETE** `/mesures/:id`

Delete a measurement. **Requires admin role**.

**Response:** 204 No Content

---

## Alerts (Alertes) Management

### 27. Get All Alerts
**GET** `/alertes`

List all alerts.

**Query Parameters:**
- `capteur_id` (optional): Filter alerts by sensor ID

**Response (200):**
```json
[
  {
    "id": 1,
    "capteur_id": 1,
    "type": "temperature_haute",
    "message": "Température anormalement élevée détectée",
    "criticite": "haute",
    "acquittee": false,
    "created_at": "2026-05-09T03:00:00.000Z",
    "updated_at": "2026-05-09T03:00:00.000Z"
  }
]
```

---

### 28. Get Alert by ID
**GET** `/alertes/:id`

Get details of a specific alert.

**Response (200):**
```json
{
  "id": 1,
  "capteur_id": 1,
  "type": "temperature_haute",
  "message": "Température anormalement élevée détectée",
  "criticite": "haute",
  "acquittee": false,
  "created_at": "2026-05-09T03:00:00.000Z",
  "updated_at": "2026-05-09T03:00:00.000Z"
}
```

---

### 29. Create Alert (Admin)
**POST** `/alertes`

Create a new alert. **Requires admin role**.

**Request Body:**
```json
{
  "capteur_id": 1,
  "type": "temperature_haute",
  "message": "Température a dépassé 26°C",
  "criticite": "haute",
  "acquittee": false
}
```

**Response (201):**
```json
{
  "id": 2,
  "capteur_id": 1,
  "type": "temperature_haute",
  "message": "Température a dépassé 26°C",
  "criticite": "haute",
  "acquittee": false,
  "created_at": "2026-05-09T03:01:00.000Z",
  "updated_at": "2026-05-09T03:01:00.000Z"
}
```

---

### 30. Update Alert (Admin)
**PUT** `/alertes/:id`

Update alert status. **Requires admin role**.

**Request Body (all fields optional):**
```json
{
  "message": "Alerte résolue",
  "acquittee": true
}
```

**Response (200):**
```json
{
  "id": 2,
  "capteur_id": 1,
  "type": "temperature_haute",
  "message": "Alerte résolue",
  "criticite": "haute",
  "acquittee": true,
  "created_at": "2026-05-09T03:01:00.000Z",
  "updated_at": "2026-05-09T03:02:00.000Z"
}
```

---

### 31. Delete Alert (Admin)
**DELETE** `/alertes/:id`

Delete an alert. **Requires admin role**.

**Response:** 204 No Content

---

## System Health

### 32. Health Check
**GET** `/health`

Check if backend is running.

**Response (200):**
```json
{
  "status": "ok"
}
```

---

### 33. Database Connection Check
**GET** `/db`

Verify database connection.

**Response (200):**
```json
{
  "now": "2026-05-09T03:03:00.000Z"
}
```

---

## Error Responses

### 400 Bad Request
```json
{
  "error": "Nom, email et mot de passe sont obligatoires"
}
```

### 401 Unauthorized
```json
{
  "error": "Authorization header missing or invalid"
}
```

### 403 Forbidden
```json
{
  "error": "Admin access required"
}
```

### 409 Conflict
```json
{
  "error": "Cet email est déjà utilisé"
}
```

### 500 Internal Server Error
```json
{
  "error": "Database query failed"
}
```

---

## Authentication Summary

All authenticated endpoints require the `Authorization` header with a Bearer token:

```
Authorization: Bearer <JWT_TOKEN>
```

The JWT token is obtained from:
1. `/auth/register` - Create new user
2. `/auth/login` - Authenticate existing user

**Token expiration**: 8 hours (configurable via `JWT_EXPIRES` in `.env`)

**Role-based Access Control:**
- `user` - Can view/update own profile, read public data
- `manager` - Can manage assigned resources
- `admin` - Full access to all endpoints

---

## Environment Variables

```
DB_HOST=localhost
DB_PORT=5432
DB_NAME=coldguard
DB_USER=postgres
DB_PASSWORD=root
PORT=3001
JWT_SECRET=change_me_with_a_secure_random_value
JWT_EXPIRES=8h
```

---

## Database Schema

### utilisateurs
- `id` (SERIAL PRIMARY KEY)
- `nom` (VARCHAR)
- `email` (VARCHAR UNIQUE)
- `password_hash` (VARCHAR)
- `created_at` (TIMESTAMP)
- `updated_at` (TIMESTAMP)

### user_roles
- `id` (SERIAL PRIMARY KEY)
- `user_id` (FK → utilisateurs)
- `role` (VARCHAR: admin, manager, user)
- `created_at` (TIMESTAMP)
- UNIQUE(user_id, role)

### sites
- `id` (SERIAL PRIMARY KEY)
- `nom` (VARCHAR)
- `adresse` (VARCHAR)
- `created_at` (TIMESTAMP)
- `updated_at` (TIMESTAMP)

### capteurs
- `id` (SERIAL PRIMARY KEY)
- `site_id` (FK → sites)
- `nom` (VARCHAR)
- `type` (VARCHAR)
- `temp_min` (DECIMAL)
- `temp_max` (DECIMAL)
- `actif` (BOOLEAN)
- `created_at` (TIMESTAMP)
- `updated_at` (TIMESTAMP)

### mesures
- `id` (SERIAL PRIMARY KEY)
- `capteur_id` (FK → capteurs)
- `temperature` (DECIMAL)
- `humidite` (DECIMAL)
- `timestamp` (TIMESTAMP)

### alertes
- `id` (SERIAL PRIMARY KEY)
- `capteur_id` (FK → capteurs)
- `type` (VARCHAR)
- `message` (TEXT)
- `criticite` (VARCHAR)
- `acquittee` (BOOLEAN)
- `created_at` (TIMESTAMP)
- `updated_at` (TIMESTAMP)
