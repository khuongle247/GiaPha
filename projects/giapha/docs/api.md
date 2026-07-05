# API Contract

## Authentication

### Login

Request

```json
{
  "username": "",
  "password": ""
}
```

Response

```json
{
  "token": "",
  "user": {}
}
```

Errors

401 Unauthorized

---

## User APIs

GET /users

GET /users/{id}

POST /users

PUT /users/{id}

DELETE /users/{id}

---

## Member APIs

GET /members

GET /members/{id}

POST /members

PUT /members/{id}

DELETE /members/{id}

---

## Family Tree APIs

GET /family-tree

GET /family-tree/{memberId}