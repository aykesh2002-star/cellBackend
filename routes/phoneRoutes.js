
import express from "express";

import {
  getAllPhones,
  getPhoneById,
  getFeaturedPhones,
  getPhoneFilters,
  searchPhones,
  comparePhones,
} from "../controllers/phoneController.js";

const router = express.Router();

// Compare two phones.
router.get("/compare", comparePhones);

// Search and filter phones.
router.get("/search", searchPhones);

// Get brands and categories.
router.get("/filters", getPhoneFilters);

// Get featured phones.
router.get("/featured", getFeaturedPhones);

// Get all phones.
router.get("/", getAllPhones);

// Get one phone.
router.get("/:id", getPhoneById);

export default router;
