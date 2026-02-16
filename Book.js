const mongoose = require('mongoose');

// Define the schema for a book with validation
const bookSchema = new mongoose.Schema({
    title: {
        type: String,
        required: [true, 'Title is required'],
        trim: true,
        minlength: [1, 'Title must be at least 1 character long'],
        maxlength: [200, 'Title cannot exceed 200 characters']
    },
    author: {
        type: String,
        required: [true, 'Author is required'],
        trim: true,
        minlength: [1, 'Author name must be at least 1 character long'],
        maxlength: [100, 'Author name cannot exceed 100 characters']
    },
    year: {
        type: Number,
        min: [1000, 'Year must be after 1000'],
        max: [new Date().getFullYear(), `Year cannot be in the future`]
    },
    genre: {
        type: String,
        trim: true,
        maxlength: [50, 'Genre cannot exceed 50 characters']
    }
}, {
    timestamps: true  // Automatically adds createdAt and updatedAt fields
});

// Create and export the model
const Book = mongoose.model('Book', bookSchema);

module.exports = Book;