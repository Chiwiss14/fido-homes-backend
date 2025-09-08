const Joi = require("joi");
const express = require("express");

exports.registerSchema = Joi.object({
  name: Joi.string().min(3).max(30).required(),
  email: Joi.string()
    .min(6)
    .max(60)
    .required()
    .email({
      tlds: { allow: ["com", "net"] }, // Only allow 'com' and 'net' TLDs for email validation
    }),

  password: Joi.string().required().pattern(new RegExp("^[a-zA-Z0-9]{3,30}$")), // At least 8 characters, 1 uppercase, 1 lowercase, 1 number
  confirmPassword: Joi.ref("password"),
});

exports.loginSchema = Joi.object({
  name: Joi.string().min(3).max(30).optional(),
  email: Joi.string()
    .min(6)
    .max(60)
    .required()
    .email({
      tlds: { allow: ["com", "net"] }, // Only allow 'com' and 'net' TLDs for email validation
    }),

  password: Joi.string().required().pattern(new RegExp("^[a-zA-Z0-9]{3,30}$")), // At least 8 characters, 1 uppercase, 1 lowercase, 1 number
});

exports.verifyCodeSchema = Joi.object({
  email: Joi.string()
    .min(6)
    .max(60)
    .required()
    .email({
      tlds: { allow: ["com", "net"] }, // Only allow 'com' and 'net' TLDs for email validation
    }),
  code: Joi.number().required(),
});

exports.changePasswordSchema = Joi.object({
  newPassword: Joi.string()
    .required()
    .pattern(new RegExp("^[a-zA-Z0-9]{3,30}$")), // At least 8 characters, 1 uppercase, 1 lowercase, 1 number

  oldPassword: Joi.string()
    .required()
    .pattern(new RegExp("^[a-zA-Z0-9]{3,30}$")), // At least 8 characters, 1 uppercase, 1 lowercase, 1 number
});

exports.resetPasswordSchema = Joi.object({
  email: Joi.string()
    .min(6)
    .max(60)
    .required()
    .email({
      tlds: { allow: ["com", "net"] },
    }),
  code: Joi.string() // The 6-digit code received via email
    .length(6)
    .pattern(/^[0-9]+$/)
    .required(),
  newPassword: Joi.string()
    .required()
    .pattern(new RegExp("^[a-zA-Z0-9]{3,30}$")), // Your desired password pattern
});

exports.createPropertySchema = Joi.object({
  title: Joi.string().min(3).max(200).required(),
  description: Joi.string().min(10).required(),
  price: Joi.number().positive().required(),
  currency: Joi.string().length(3).default("NGN"),
  pricePeriod: Joi.string().valid("MONTH","YEAR","ONE_TIME").optional(),
  type: Joi.string().valid("rent","sale").required(),
  category: Joi.string().valid("apartment","house","land","commercial").required(),
  location: Joi.string().min(3).required(), // human readable
  address: Joi.string().optional(),
  city: Joi.string().optional(),
  state: Joi.string().optional(),
  country: Joi.string().optional(),
  bedrooms: Joi.number().min(0).optional(),
  bathrooms: Joi.number().min(0).optional(),
  area: Joi.number().min(0).optional(),
  images: Joi.array().items(Joi.string().uri()).optional(), // URLs
  featured: Joi.boolean().optional()
});