# Customer Support CRM

A web application for managing customer support tickets, assigning support agents and tracking customer issues.

## Features

- Admin, Agent and Customer login
- Customer and agent management
- Ticket creation and tracking
- Automatic ticket assignment
- Real-time messaging
- Private internal notes
- SLA monitoring and escalation
- Customer feedback
- Dashboard and analytics

## Tech Stack

### Frontend
- React.js
- JavaScript
- CSS
- Vite

### Backend
- Node.js
- Express.js
- TypeScript
- Socket.IO
- JWT and bcrypt
- Node-cron

### Database
- PostgreSQL
- Prisma ORM

## Project Structure

    Customer-support-CRM/
    ├── frontend/
    ├── backend/
    ├── shared/
    ├── package.json
    └── README.md

## Installation

1. Clone the repository

    git clone https://github.com/akilan590/Customer-support-CRM-.git

2. Open the project folder

    cd Customer-support-CRM-

3. Install dependencies

    npm install

4. Create a .env file using .env.example and configure your PostgreSQL database credentials.

5. Set up the database

    npm run db:setup

6. Start the application

    npm run dev

## Running the Application

- Frontend: http://localhost:5173
- Backend: http://localhost:4000

## User Roles

- Admin – Manages customers, agents, tickets and reports.
- Agent – Handles assigned tickets and resolves customer issues.
- Customer – Creates tickets, tracks progress and submits feedback.

## Author

Akilan
