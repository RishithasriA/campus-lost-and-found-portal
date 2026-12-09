# SAI UNIVERSITY
## CAMPUS LOST AND FOUND PORTAL
### Individual Project Report

**Student Name:** [Student Name]
**Register Number:** [Register Number]
**Course:** [Course Name]
**Programme:** [Programme]
**Academic Year:** 2026-2027
**Submission Date:** 30 November 2026

---

# Chapter 1: Introduction

## 1.1 Overview
The Campus Lost and Found Portal is a responsive web application that helps a university community report lost belongings and reconnect them with their owners. It provides a central place to publish lost and found reports instead of relying on informal messages or notice boards.

## 1.2 Problem Statement
Lost items are difficult to track across departments, hostels, libraries, and common areas. Students and staff need a searchable platform with clear item details and verified contact information.

## 1.3 Objectives
- Allow users to report lost or found items.
- Provide search and category filtering.
- Display location and date information.
- Maintain item status and contact details.
- Provide REST API operations for CRUD functionality.

## 1.4 Scope
The project includes a responsive frontend, REST API, JSON-based storage, sample records, report submission, search/filter functions, and deployment configuration.

# Chapter 2: System Analysis

## 2.1 Existing System
Existing notice boards and informal group chats are fragmented and do not offer reliable search or status tracking.

## 2.2 Proposed System
The proposed system uses a web interface connected to a Node.js API. Submitted reports are stored as JSON records and can be retrieved, modified, or deleted through API endpoints.

## 2.3 Functional Requirements
- Submit lost or found reports.
- Search reports by keywords.
- Filter reports by type and category.
- View item descriptions and contact details.
- Retrieve summary statistics.

## 2.4 Non-Functional Requirements
- Responsive interface
- Simple deployment
- Input validation
- Clear error responses
- No third-party runtime dependencies

# Chapter 3: System Design

## 3.1 Architecture
The browser sends HTTP requests to a Node.js server. The server serves static frontend files and handles REST API requests. JSON file storage persists records.

## 3.2 Entity Structure
Each item contains an ID, type, title, category, location, date, description, contact, status, image URL, and creation timestamp.

## 3.3 API Design
The API supports GET, POST, PUT, and DELETE methods. JSON is used for request and response bodies.

# Chapter 4: Implementation

## 4.1 Frontend
The frontend uses semantic HTML, responsive CSS, and JavaScript fetch calls. It includes an item board, modal report forms, search, category filtering, and status information.

## 4.2 Backend
The backend uses Node.js core modules to provide HTTP routing, static file delivery, validation, persistent storage, and REST endpoints.

## 4.3 Key Features
- Lost/found report workflow
- Live search
- Type and category filters
- Dynamic result count
- Empty-state handling
- Contact reveal notifications
- CRUD API

# Chapter 5: Testing

## 5.1 Testing Approach
The application was tested using a browser and Postman. API tests cover successful creation, retrieval, filtering, update, deletion, and invalid input.

## 5.2 Test Cases
| Test Case | Input/Action | Expected Result |
|---|---|---|
| Load portal | Open homepage | Reports and navigation are displayed |
| Submit valid lost item | Complete required fields | Item is created and shown in the board |
| Submit incomplete item | Leave required field blank | Validation error is shown |
| Search | Enter a matching keyword | Matching item cards are shown |
| Filter | Select Found | Only found items are displayed |
| Update status | PUT status `Resolved` | Item status is updated |
| Delete item | DELETE item ID | Item is removed |

# Chapter 6: Deployment and Results

## 6.1 Local Deployment
Run `npm start` and access `http://localhost:3000`.

## 6.2 Cloud Deployment
Deploy the repository to a Node.js hosting platform. Add the repository URL and deployed URL below.

**GitHub Repository:** [Repository URL]
**Deployed Application:** [Deployed URL]

# Chapter 7: Conclusion

The Campus Lost and Found Portal provides a simple, accessible, and centralized solution for campus item reporting and retrieval. The project demonstrates frontend development, backend API development, data persistence, validation, responsive design, and API testing.

# References
- Node.js Documentation: https://nodejs.org/docs/
- MDN Web Docs: https://developer.mozilla.org/
- Postman Documentation: https://learning.postman.com/docs/

# Appendices
## Appendix A: Source Structure
- `public/index.html` — User interface
- `public/styles.css` — Responsive styling
- `public/app.js` — Browser logic
- `server.js` — API and server
- `data/items.json` — Persistent records
- `CampusLostFound.postman_collection.json` — API tests
