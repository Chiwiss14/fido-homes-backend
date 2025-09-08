const mongoose = require("mongoose");

const propertySchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  description: { type: String, required: true },
  price: { type: Number, required: true },
  currency: { type: String, default: "NGN" },
  pricePeriod: { type: String, enum: ["MONTH","YEAR","ONE_TIME"], default: "ONE_TIME" },

  type: { type: String, enum: ["rent","sale"], required: true },
  category: { type: String, enum: ["apartment","house","land","commercial"], required: true },

  location: { type: String, required: true }, // free-text
  address: { type: String },
  city: { type: String },
  state: { type: String },
  country: { type: String },

  bedrooms: { type: Number, default: 0 },
  bathrooms: { type: Number, default: 0 },
  area: { type: Number },

  images: [{ type: String }], // simple URL array for now

  listedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },

  status: { type: String, enum: ["available","sold","rented"], default: "available" },
  featured: { type: Boolean, default: false },

}, { timestamps: true });

module.exports = mongoose.model("Property", propertySchema);
