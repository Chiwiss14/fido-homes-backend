const express = require("express");
const router = express.Router();
const propertyController = require("../controllers/propertyController");
const { identifier } = require("../middleware/identification"); // Protect routes

// CRUD Routes
router.post("/", identifier, propertyController.createProperty); // Create new property
router.get("/", propertyController.getAllProperties); // Get all properties (with filters later)
router.get("/:id", propertyController.getPropertyById); // Get single property
router.put("/:id", identifier, propertyController.updateProperty); // Update property
router.delete("/:id", identifier, propertyController.deleteProperty); // Delete property

module.exports = router;
