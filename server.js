const dns = require('dns');
dns.setDefaultResultOrder('ipv4first');
dns.setServers(['8.8.8.8', '8.8.4.4', '1.1.1.1']);

const express = require("express");
const mongoose = require("mongoose");
const helmet = require('helmet');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
require('dotenv').config();
const Book = require('./book');
const { createBookSchema, updateBookSchema } = require('./validation');
const { features } = require('process');
const { timeStamp } = require('console');
const { uptime } = require('os');

const app = express();
const PORT = process.env.PORT || 3000;

// Security Middleware
app.use(helmet()); // Adds security headers
app.use(cors()); // Enable CORS for all routes

// Rate limiting - prevent brute force attacks
const limiter = rateLimit({
    windowsMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // Limit each IP to 100 requests per windowMs
    message: 'Too many requests from this IP, please try again after 15 minutes',
    standardHeaders: true,
    legacyHeaders: false,
});

// Apply rate limiter to all routes
app.use(limiter);

// Middleware to parse JSON
app.use(express.json());

// MongoDB Connection
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/bookstore';

mongoose.connect(MONGODB_URI)
    .then(() => {
        console.log('✅ Connected to MongoDB successfully!');
        console.log(`📍 Database: ${mongoose.connection.name}`);
    })
    .catch((error) => {
        console.error('❌ MongoDB connection error:', error.message);
        console.log('💡 Tip: Make sure MongoDB is running or check your connection string');
    });

// Error handling for MongoDB connection
mongoose.connection.on('error', (err) => {
    console.error('MongoDB connection error:', err);
});

mongoose.connection.on('disconnected', () => {
    console.log('MongoDB disconnected');
});

// Basic route to test server
app.get('/', (req, res) => {
    res.json({
        message: 'Welcome to Book CRUD API with MongoDB!',
        version: '2.0',
        features: ['CRUD operations', 'Validation', 'Error Handling', 'Security'],
        endpoints: {
            'GET /books': 'Get all books',
            'GET /books/:id': 'Get a single book',
            'POST /books': 'Create a new book',
            'PUT /books/:id': 'Update a book',
            'DELETE /books/:id': 'Delete a book',
            'GET /health': 'Check API health'
        }
    })
});

// Health check endpoint
app.get('/health', (req, res) => {
    const health = {
        status: 'OK',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        database: mongoose.connection.readyState === 1 ? 'Connected' : 'Disconnected' 
    };
    res.status(200).json(health);
});

// CREATE: Add a new book with Joi validation (POST /books)
app.post('/books', async (req, res) => {
    try {
        // Validate request body with Joi
        const { error, value } = createBookSchema.validate(req.body, {
            abortEarly: false // Return all errors, not just the first one
        });

        if (error) {
            const errors = error.details.map(detail => detail.message);
            return res.status(400).json({
                success: false,
                error: 'Validation failed',
                details: errors
            });
        }

        // Create new book in database
        const newBook = new Book(value);
        await newBook.save();

        // Return the created book with 201 status
        res.status(201).json({
            success: true,
            message: 'Book created succesfully',
            data: newBook
        });

    } catch (error) {
        // Handle Mongoose validation errors
        if (error.name === 'ValidationError') {
            const errors = Object.values(error.errors).map(err => err.message);
            return res.status(400).json({
                success: false,
                error: 'validation failed',
                details: errors
            });
        }

        // Handle duplicate key errors
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                error: 'Book already exists',
                details: 'A book with this information already exists'
            });
        }

        // Generic server error
        console.error('Error creating book:', error);
        res.status(500).json({
            success: false,
            error: 'Internal server error',
            details: 'An error occurred while creating the book'
        });
    }
});

// READ: Get all books with pagination and filtering (GET /books)
app.get('/books', async (req, res) => {
    try {
        // Pagination parameters
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const skip = (page - 1) * limit;

        // Filtering parameters
        const filter = {};
        if (req.query.author) {
            filter.author = new RegExp(req.query.author, 'i'); // Case-insensitive search
        }
        if (req.query.genre) {
            filter.genre = new RegExp(req.query.genre, 'i');
        }
        if (req.query.year) {
            filter.year = parseInt(req.query.year);
        }

        // Fetch books from database with pagination
        const books = await Book.find(filter)
            .limit(limit)
            .skip(skip)
            .sort({ createdAt: -1 }); // Sort by newest first
        
        const total = await Book.countDocuments(filter);

        res.json({
            success: true,
            data: books,
            pagination: {
                page,
                limit,
                total,
                pages: Math.ceil(total / limit)
            }
        });

    } catch (error) {
        console.error('Error fetching books:', error);
        res.status(500).json({
            success: false,
            error: 'Internal server error',
            details: 'An error occurred while fetching books'
        });
    }
});

// READ: Get a single book by ID (GET /books/:id)
app.get('/books/:id', async (req, res) => {
    try {
        // Validate MongoDB ObjectId format
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({
                success: false,
                error: 'Invalid book ID format'
            });
        }

        const book = await Book.findById(req.params.id);

        if (!book) {
            return res.status(404).json({
                success: false,
                error: 'Book not found',
                details: `No book found with ID: ${req.params.id}`
            });
        }

        res.json({
            success: true,
            data: book
        });

    } catch (error) {
        console.error('Error fetching book:', error);
            return res.status(500).json({
                success: false,
                error: 'Internal server error',
                details: 'An error occurred while fetching the book'
            });
    }
});

// UPDATE: Modify a book's details with Joi validation (PUT /books/:id)
app.put('/books/:id', async (req, res) => {
    try {
        // Validate MongoDB ObjectId format
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({
                success: false,
                error: 'Invalid book ID format'
            });
        }

        // Validate request body with Joi
        const { error, value } = updateBookSchema.validate(req.body, {
            abortEarly: false
        });

        if (error) {
            const errors = error.details.map(detail => detail.message);
            return res.status(400).json({
                success: false,
                error: 'Validation failed',
                details: errors
            });
        }

        // Find and update book
        const updatedBook = await Book.findByIdAndUpdate(
            req.params.id,
            value,
            {
                new: true, // Return the updated document
                runValidators: true  // Run schema validators
            }
        );

        if (!updatedBook) {
            return res.status(404).json({
                success: false,
                error: 'Book not found',
                details: `No book found with ID: ${req.params.id}`
            });
        }

        res.json({
            success: true,
            message: 'Book updated successfully',
            data: updatedBook
        });

    } catch (error) {
        // Handle Mongoose validation errors
        if (error.name === 'ValidationError') {
            const errors = Object.values(error.errors).map(err => err.message);
            return res.status(404).json({
                success: false,
                error: 'Validation failed',
                details: errors
            });
        }

        console.error('Error updating book', error);
        res.status(500).json({
            success: false,
            error: 'Internal server error',
            details: 'An error occurred while updating the book'
        });
    }
});

// DELETE: Remove a book (DELETE /books/:id)
app.delete('/books/:id', async (req, res) => {
    try {
        // Validate MongoDB ObjectId format
         if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({
                success: false,
                error: 'Invalid book ID format'
            });
        }

        const deletedBook = await Book.findByIdAndDelete(req.params.id);

        if (!deletedBook) {
            return res.status(404).json({
                success: false,
                error: 'Book not found',
                details: `No book found with ID: ${req.params.id}`
            });
        }

        res.json({
            success: true,
             message: 'Book deleted successfully',
             data: deletedBook
        });

    } catch (error) {
        console.error('Error deleting book:', error);
        res.status(500).json({
            success: false,
            error: 'Internal server error',
            details: 'An error occurred while deleting the book'
        });
    }
});

// 404 handler for undefined routes
app.use((req, res) => {
    res.status(404).json({
        success: false,
        error: 'Route not found',
        details: `Cannot ${req.method} ${req.path}`
    });
});

// Global error handler
app.use((err, req, res, next) => {
    console.error('Unhandled error:', err);
    res.status(err.status || 500).json({
        success: false,
        error: 'Internal server error',
        details: process.env.NODE_ENV === 'development' ? err.message : 'An unexpected error occurred'
    });
});

// Graceful shutdown
process.on('SIGINT', async () => {
    console.log('\n👋 Shutting down gracefully...');
    await mongoose.connection.close();
    console.log('MongoDB connection closed');
    process.exit(0);
});

process.on('SIGTERM', async () => {
    console.log('\n👋 Shutting down gracefully...');
    await mongoose.connection.close();
    console.log('MongoDB connection closed');
    process.exit(0);
});

// Start the server
app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
    console.log(`📚 API Documentation: http://localhost:${PORT}`);
    console.log(`💚 Health Check: http://localhost:${PORT}/health`);
    console.log(`\n✨ Features enabled:`);
    console.log(`   - Error Handling`);
    console.log(`   - Input Validation (Joi)`);
    console.log(`   - Security (Helmet, CORS)`);
    console.log(`   - Rate Limiting`);
    console.log(`\n💡 Press Ctrl+C to stop the server`);
})