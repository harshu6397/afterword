# YT Notes Backend-24

YT Notes is a full-stack application designed to help users manage and organize their YouTube-related notes, tasks, and activities. It includes a **FastAPI backend** and a **React frontend**, with features like content generation, collaboration, and premium-tier functionalities.

---

## Prerequisites

- **Conda Environment Manager** (for managing Python environments)
- **Python 3.11**
- **Docker** (optional, for containerized development and deployment)

---

## Installation

### 1. Setting up the Conda Environment
To run this project, create a Conda environment named `yt-notes` with Python 3.11:

```bash
# Create a new Conda environment
conda create -n yt-notes python=3.11 -y

# Activate the environment
conda activate yt-notes
```

### 2. Installing Dependencies
Ensure you are in the project's root directory, then install the required dependencies:

```bash
pip install -r requirements.txt
```

### 3. Setting up Environment Variables
- Copy the example `.env` file and rename it to `.env`:
  ```bash
  mv .env.example .env
  ```
- Update the `.env` file with your environment-specific variables (e.g., database credentials, API keys).

---

## Running the Application

### 1. Start the Development Server
To start the FastAPI backend, ensure your `yt-notes` Conda environment is activated, then run:

```bash
uvicorn main:app --reload --port 5000
```

The backend will be available at: [http://localhost:5000](http://localhost:5000)

### 2. Setting up the Database (Optional)
If you are using MySQL as the database, follow these steps:

- Create a database named `yt-notes` in MySQL:
  ```sql
  CREATE DATABASE yt-notes;
  ```
- Update the `.env` file with the following:
  ```env
  MYSQL_HOST=localhost
  MYSQL_DATABASE=yt-notes
  MYSQL_USER=root
  MYSQL_PASSWORD=your-mysql-password
  ```
- Run Alembic migrations to create the necessary tables:
  ```bash
  alembic upgrade head
  ```

---

## Features

### Current Features
1. **Login/Signup** with email and password (includes email verification).
2. **Google Authentication** integration.
3. **Firebase Integration** for user authentication and authorization.
4. **Storage** of notes/blogs/articles using Firebase.
5. **Improved UI/UX** with rate limiting for better user experience.

### Premium Features (Planned)
1. **GPU-Accelerated Content Generation** for faster processing.
2. **Translation** of notes/blogs/articles into multiple languages.
3. **Unlimited Content Generation** for premium users.
4. **Custom Persona-Based Content** tailored to user preferences.
5. **Integration with Platforms** like Medium, dev.to, and Hashnode.
6. **Public and Private Modes** for content visibility.
7. **Collaboration** with friends on shared content.
8. **Batch Processing** for multiple YouTube videos or playlists.
9. **Rich Content Editor** for advanced formatting.

---

## Pricing Tiers

### Tier 0 – Free
- **Price:** $0/month
- **Features:**
  - Up to 5 video/day content generations.
  - Basic editor for note/blog/article creation.
  - No translation, customization, or advanced integrations.

### Tier 1 – Essential
- **Price:** $5/month
- **Features:**
  - GPU-accelerated content generation.
  - Unlimited content generation.
  - Public & private modes for content visibility.
  - Full-featured editor for formatting and revisions.

### Tier 2 – Advanced
- **Price:** $10/month
- **Features:**
  - All Tier 1 features.
  - Translation capabilities.
  - Customized content generation.
  - Content sharing with friends or colleagues.

### Tier 3 – Premium
- **Price:** $15/month
- **Features:**
  - All Tier 1 & Tier 2 features.
  - Integration with Medium, dev.to, and Hashnode.
  - Collaborative editing with friends or team members.
  - Parallel YouTube video content generation.
  - Complete YouTube playlist processing.

---

## Development with Docker (Optional)

### 1. Build and Run the Application
To run the application in a containerized environment, use Docker Compose:

```bash
docker-compose up --build
```

### 2. Access the Application
- **Frontend:** [http://localhost:3000](http://localhost:3000)
- **Backend API:** [http://localhost:8000](http://localhost:8000)
- **API Documentation:** [http://localhost:8000/docs](http://localhost:8000/docs)

---

## Contribution Guidelines

We welcome contributions to improve YT Notes! Please follow these steps:

1. Fork the repository.
2. Create a new branch for your feature or bug fix.
3. Submit a pull request with a detailed description of your changes.

---

## License

This project is licensed under the MIT License. See the `LICENSE` file for details.