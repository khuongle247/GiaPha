# Data Model

## Entities

### User

Fields

- id
- username
- password
- fullName
- email
- role

Relationships

- One Role
- One Member

---

### Member

Fields

- id
- fullName
- gender
- birthDate
- deathDate
- biography

Relationships

- Father
- Mother
- Children
- Spouse

---

### News

Fields

- id
- title
- content
- createdAt

Relationships

- Author

---

### Event

Fields

- id
- title
- description
- eventDate

Relationships

- Created By