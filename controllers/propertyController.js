const Property = require("../models/propertyModel");

// Create property
exports.createProperty = async (req, res) => {
  try {
    // Ensure user is authenticated
    if (!req.user || !req.user.userId) {
      return res.status(401).json({ success: false, message: "Unauthorized: User not authenticated" });
    }

    const {
      title,
      description,
      price,
      location,
      propertyType,
      category,
      type,
      bedrooms,
      bathrooms,
      area,
      images
    } = req.body;

    const newProperty = new Property({
      title,
      description,
      price,
      location,
      propertyType,
      category,
      type,
      bedrooms,
      bathrooms,
      area,
      images,
      listedBy: req.user.userId, // 🔑 Automatically set from token
    });

    await newProperty.save();

    res.status(201).json({
      success: true,
      message: "Property created successfully",
      property: newProperty,
    });
  } catch (error) {
    console.error("Error creating property:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};


// Get all properties
exports.getAllProperties = async (req, res) => {
  try {
    const properties = await Property.find().populate("listedBy", "email name");
    res.status(200).json({ success: true, properties });
  } catch (err) {
    console.error("Error fetching properties:", err);
    res.status(500).json({ success: false, error: "Server error" });
  }
};

// Get single property
exports.getPropertyById = async (req, res) => {
  try {
    const property = await Property.findById(req.params.id).populate(
      "listedBy",
      "email name"
    );
    if (!property) {
      return res
        .status(404)
        .json({ success: false, error: "Property not found" });
    }
    res.status(200).json({ success: true, property });
  } catch (err) {
    console.error("Error fetching property:", err);
    res.status(500).json({ success: false, error: "Server error" });
  }
};

// Update property
exports.updateProperty = async (req, res) => {
  try {
    const property = await Property.findById(req.params.id);

    if (!property) {
      return res
        .status(404)
        .json({ success: false, error: "Property not found" });
    }

    // Check if user owns this property
    if (property.listedBy.toString() !== req.user.userId) {
      return res.status(403).json({ success: false, error: "Not authorized" });
    }

    Object.assign(property, req.body);
    await property.save();
    res.status(200).json({ success: true, property });
  } catch (err) {
    console.error("Error updating property:", err);
    res.status(500).json({ success: false, error: "Server error" });
  }
};

// Delete property
exports.deleteProperty = async (req, res) => {
  try {
    const property = await Property.findById(req.params.id);

    if (!property) {
      return res
        .status(404)
        .json({ success: false, error: "Property not found" });
    }

    if (property.listedBy.toString() !== req.user.userId) {
      return res.status(403).json({ success: false, error: "Not authorized" });
    }

    await property.deleteOne();
    res
      .status(200)
      .json({ success: true, message: "Property deleted successfully" });
  } catch (err) {
    console.error("Error deleting property:", err);
    res.status(500).json({ success: false, error: "Server error" });
  }
};
