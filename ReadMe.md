Book CRUD API - Step by Step Guide
📋 What You'll Build
A simple REST API to manage books with Create, Read, Update, and Delete operations.
🚀 Setup Instructions
Step 1: Install Node.js

Download from nodejs.org
Choose the LTS version
Verify installation:

bash  node --version
  npm --version
Step 2: Set Up Project

Create a new folder and open terminal there
Place package.json and server.js in the folder
Install dependencies:

bash   npm install
Step 3: Start the Server
bashnpm start
You should see: Server is running on http://localhost:3000
🧪 Testing Your API
Option 1: Using Browser (for GET requests only)

Visit: http://localhost:3000
Visit: http://localhost:3000/books

Option 2: Using cURL (Command Line)
Create a book:
bashcurl -X POST http://localhost:3000/books \
  -H "Content-Type: application/json" \
  -d '{"title": "1984", "author": "George Orwell"}'
Get all books:
bashcurl http://localhost:3000/books
Get one book (replace 1 with book ID):
bashcurl http://localhost:3000/books/1
Update a book:
bashcurl -X PUT http://localhost:3000/books/1 \
  -H "Content-Type: application/json" \
  -d '{"title": "Animal Farm", "author": "George Orwell"}'
Delete a book:
bashcurl -X DELETE http://localhost:3000/books/1
Option 3: Using Postman (Recommended for Beginners)

Download Postman
Create requests for each endpoint:

POST http://localhost:3000/books

Body → raw → JSON
Add: {"title": "Book Title", "author": "Author Name"}

GET http://localhost:3000/books
GET http://localhost:3000/books/1
PUT http://localhost:3000/books/1

Body → raw → JSON
Add: {"title": "Updated Title", "author": "Updated Author"}

DELETE http://localhost:3000/books/1
📚 Understanding the Code
The Endpoints:

POST /books - Create a new book
GET /books - Get all books
GET /books/:id - Get one specific book
PUT /books/:id - Update a book
DELETE /books/:id - Delete a book

How It Works:

Server Setup: Express creates a web server on port 3000
In-Memory Storage: Books are stored in an array (lost when server restarts)
JSON Parsing: express.json() lets us receive JSON data
CRUD Operations: Each endpoint handles one type of operation