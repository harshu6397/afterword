# yt-notes Backend-24

## Prerequisites
- Install conda environment manager
- Python 3.11

## Installation

### Setting up the Conda environment
To run this project, you need to create a Conda environment named "yt-notes" with Python 3.11. You can do this by running the following command:

**Set Up Conda Environment**:
- Create a new Conda environment:
  ```
  conda create -n yt-notes python=3.11 -y
  ```
- Activate the environment:
  ```
  conda activate yt-notes
  ```

### Installing dependencies
Ensure you are in the project's root directory, and install the required dependencies by running:

```
    pip install -r requirements.txt
```

### Modify File:
- Replace .env.example with .env file and add the used environment variables.
```
    mv .env.example .env
```

## Start the development server for api
To start the application, ensure your `yt-notes` Conda environment is activated

- Run the FastApi App:

```
    uvicorn main:app --reload --port 5000
```

### Setting up the mysql database and alembic migration (optional)
- Create a database name yt-notes in mysql shell
```
    create database community_chatbot;
```

- modify the .env file and paste the below
```
    MYSQL_HOST=localhost
    MYSQL_DATABASE=community_chatbot
    MYSQL_USER=root
    MYSQL_PASSWORD=your-mysql-password
```

- Run the migration to create all table
```
    alembic upgrade head
```

Features to add:
1. login/signup with email and password with email verification, google
2. Integarte firebase for the user authentication and authorization
3. Use firebase for the storage of the notes/blogs/articles
4. imporve the UI/UX of the application and add rate limiting

After this we'll work on the below premium features

Premium Featurws:

- GPU generated notes/blogs/articles (Speed)
- translation of notes/blogs/articles to different languages
- Unlimenited notes/blogs/articles generation
- Customized notes/blogs/articles generation (By providing the custom persona to the model)
- Medium api post notes/blogs/articles to medium, dev.to, hashnode, etc
- Public and private notes/blogs/articles
- Share notes/blogs/articles with friends
- Collaborate with friends on notes/blogs/articles
- multiple youtube video notes/blogs/articles generation in parallel
- complete youtube playlist notes/blogs/articles generation
- Notes/blogs/articles editor


Tier 0 – Free
Price: $0/month

Content Generation Model: Uses the Ollama model only.
Rate Limiting: Up to 5 video/day content generations.
Core Editor Access: A simplified built-in editor for basic note/blog/article creation.
Limitations: No translation, customization, or advanced integrations.
Upgrade Notice: To access advanced features (such as GPU-accelerated processing, multiple languages, and higher video limits), users must upgrade to a paid plan.

Tier 1 – Essential
Price: $5/month

GPU-Accelerated Generation: Fast note/blog/article creation powered by GPUs.
Unlimited Content Generation: Generate as many notes, blogs, or articles as you need.
Public & Private Modes: Control the visibility of your content.
Integrated Editor: A full-featured editor for formatting and quick revisions.

Tier 2 – Advanced
Price: $10/month

All Tier 1 Features, Plus:
Translation Capabilities: Automatically translate your content into multiple languages.
Customized Content Generation: Create content tailored to a custom persona provided by you.
Content Sharing: Easily share your notes/blogs/articles with friends or colleagues.
Note: Advanced content generation beyond the basic Ollama model is available only in the paid plans, encouraging free users to upgrade as their needs grow.

Tier 3 – Premium
Price: $15/month

All Tier 1 & Tier 2 Features, Plus:
Medium API Posting Integration: Automatically post your content to Medium, dev.to, Hashnode, and similar platforms.
Collaborative Editing: Work in real time with friends or team members on shared content.
Parallel YouTube Video Content Generation: Generate notes/blogs/articles for multiple YouTube videos simultaneously.
Complete YouTube Playlist Generation: Process an entire playlist to create comprehensive notes or articles.