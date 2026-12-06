# API Documentation

Base URL (local): `http://localhost:5000`

All JSON responses follow a standard envelope:

### Success

```json
{
  "success": true,
  "data": {}
}
```

### Error

```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable message"
  }
}
```

---

## Endpoints

### Health Check

- **GET** `/api/health`
- **Response (`200 OK`)**:
  ```json
  {
    "success": true,
    "data": {
      "status": "ok",
      "service": "lab-equipment-borrowing-api",
      "environment": "development",
      "timestamp": "2026-12-06T14:21:04.000Z",
      "uptimeSeconds": 12
    }
  }
  ```

### Authentication (Better Auth)

- **ALL** `/api/auth/*` — Handled by Better Auth (`toNodeHandler(auth)`).
