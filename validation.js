const Joi = require('joi');

// Validation schema for creating a book
const createBookSchema = Joi.object({
    title: Joi.string()
        .min(1)
        .max(200)
        .required()
        .messages({
            'string.empty': 'Title cannot be empty',
            'string.min': 'Title must be at least 1 character long',
            'string.max': 'Title cannot exceed 200 characters',
            'any.required': 'Title is required'
        }),
    
    author: Joi.string()
        .min(1)
        .max(100)
        .required()
        .messages({
            'string.empty': 'Author cannot be empty',
            'string.min': 'Author must be at least 1 character long',
            'string.max': 'Author cannot exceed 100 characters',
            'any.required': 'Author is required'
        }),
    
    year: Joi.number()
        .integer()
        .min(1000)
        .max(new Date().getFullYear())
        .optional()
        .messages({
            'number.base': 'Year must be a number',
            'number.min': 'Year must be after 1000',
            'number.max': 'Year cannot be in the future'
        }),

    genre: Joi.string()
        .max(50)
        .optional()
        .messages({
            'string.max': 'Genre cannot exceed 50 characters'
        })
});

// Validation schema for updating a book (all fields optional)
const updateBookSchema = Joi.object({
   title: Joi.string()
        .min(1)
        .max(200)
        .optional()
        .messages({
            'string.empty': 'Title cannot be empty',
            'string.min': 'Title must be at least 1 character long',
            'string.max': 'Title cannot exceed 200 characters'
        }),
    
    author: Joi.string()
        .min(1)
        .max(100)
        .optional()
        .messages({
            'string.empty': 'Author cannot be empty',
            'string.min': 'Author name must be at least 1 character long',
            'string.max': 'Author name cannot exceed 100 characters'
        }),
    
    year: Joi.number()
        .integer()
        .min(1000)
        .max(new Date().getFullYear())
        .optional()
        .messages({
            'number.base': 'Year must be a number',
            'number.min': 'Year must be after 1000',
            'number.max': 'Year cannot be in the future'
        }),
    
    genre: Joi.string()
        .max(50)
        .optional()
        .messages({
            'string.max': 'Genre cannot exceed 50 characters'
        })
}).min(1); // At least one field must be provided for update

module.exports = {
    createBookSchema,
    updateBookSchema
};