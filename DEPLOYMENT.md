# Deployment Guide

## Render
1. Create a GitHub repository and push this project.
2. Open Render and select **New > Blueprint**.
3. Connect the repository.
4. Render will detect `render.yaml`.
5. Copy the public `.onrender.com` URL.
6. Test the URL and `/api/health`.

## Railway
1. Create a new project from a GitHub repository.
2. Set the start command to `npm start`.
3. Add no environment variables; the server uses the platform `PORT`.
4. Generate a public domain.

## Local demonstration
```powershell
npm install
npm start
```
Open `http://localhost:3000`.

## Submission URL fields
- GitHub repository:
- Deployed application:
- Demonstration date:
