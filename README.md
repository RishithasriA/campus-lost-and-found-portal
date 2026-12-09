# Campus Lost and Found Portal

## Project overview
Campus Lost and Found Portal is a responsive web application for reporting lost items, reporting found items, searching reports, filtering items, viewing contact information, and updating item records through a REST API.

## Technology stack
- Frontend: HTML5, CSS3, JavaScript
- Backend: Node.js HTTP server
- Storage: JSON file (`data/items.json`)
- API testing: Postman

## Run locally
1. Install Node.js 18 or newer.
2. Open a terminal in the project folder.
3. Run `npm start`.
4. Open `http://localhost:3000`.

No third-party npm dependencies are required.

## REST API endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/items` | List all items |
| GET | `/api/items?type=lost` | Filter by lost items |
| GET | `/api/items?type=found` | Filter by found items |
| GET | `/api/items?category=Electronics` | Filter by category |
| GET | `/api/items?search=library` | Search reports |
| POST | `/api/items` | Create an item |
| GET | `/api/items/:id` | Get one item |
| PUT | `/api/items/:id` | Update an item |
| DELETE | `/api/items/:id` | Delete an item |
| GET | `/api/stats` | Retrieve summary statistics |
| GET | `/api/health` | Check application health |

## Deployment
The application can be deployed to Render, Railway, Cyclic, or any Node.js hosting service. Set the start command to `npm start` and expose port `3000` or the platform-provided `PORT`.

For Render, use the included `render.yaml` blueprint. Push the repository to GitHub, choose **New > Blueprint**, and connect the repository.
