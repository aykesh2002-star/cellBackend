
import { phones } from "../data/phones.js";

// ============================================
// GET ALL PHONES
// ============================================

export async function getAllPhones(req, res) {
  try {
    return res.status(200).json({
      success: true,
      total: phones.length,
      phones,
    });
  } catch (error) {
    console.error("Get all phones error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load phones.",
    });
  }
}

// ============================================
// GET A SINGLE PHONE
// ============================================

export async function getPhoneById(req, res) {
  try {
    const { id } = req.params;

    const phone = phones.find((item) => item.id === id);

    if (!phone) {
      return res.status(404).json({
        success: false,
        message: "Phone not found.",
      });
    }

    return res.status(200).json({
      success: true,
      phone,
    });
  } catch (error) {
    console.error("Get phone error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load phone details.",
    });
  }
}

// ============================================
// GET FEATURED PHONES
// ============================================

export async function getFeaturedPhones(req, res) {
  try {
    const featuredPhones = phones.filter(
      (phone) => phone.featured === true
    );

    return res.status(200).json({
      success: true,
      total: featuredPhones.length,
      phones: featuredPhones,
    });
  } catch (error) {
    console.error("Get featured phones error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load featured phones.",
    });
  }
}

// ============================================
// GET PHONE BRANDS AND CATEGORIES
// ============================================

export async function getPhoneFilters(req, res) {
  try {
    const brands = [
      ...new Set(phones.map((phone) => phone.brand)),
    ];

    const categories = [
      ...new Set(phones.map((phone) => phone.category)),
    ];

    return res.status(200).json({
      success: true,
      brands,
      categories,
    });
  } catch (error) {
    console.error("Get phone filters error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load phone filters.",
    });
  }
}

// ============================================
// SEARCH AND FILTER PHONES
// ============================================

export async function searchPhones(req, res) {
  try {
    const {
      search,
      brand,
      category,
      minPrice,
      maxPrice,
      sort,
    } = req.query;

    let results = [...phones];

    // SEARCH BY NAME, BRAND, PROCESSOR, OS, CATEGORY AND TAGS
    if (search) {
      const searchTerm = search.toLowerCase();

      results = results.filter((phone) => {
        const searchableText = [
          phone.name,
          phone.brand,
          phone.processor,
          phone.operatingSystem,
          phone.category,
          ...(phone.tags || []),
        ]
          .join(" ")
          .toLowerCase();

        return searchableText.includes(searchTerm);
      });
    }

    // FILTER BY BRAND
    if (brand) {
      results = results.filter(
        (phone) =>
          phone.brand.toLowerCase() === brand.toLowerCase()
      );
    }

    // FILTER BY CATEGORY
    if (category) {
      results = results.filter(
        (phone) =>
          phone.category.toLowerCase() === category.toLowerCase()
      );
    }

    // FILTER BY MINIMUM PRICE
    if (minPrice !== undefined) {
      const minimum = Number(minPrice);

      if (!Number.isFinite(minimum) || minimum < 0) {
        return res.status(400).json({
          success: false,
          message: "Invalid minimum price.",
        });
      }

      results = results.filter(
        (phone) => phone.price >= minimum
      );
    }

    // FILTER BY MAXIMUM PRICE
    if (maxPrice !== undefined) {
      const maximum = Number(maxPrice);

      if (!Number.isFinite(maximum) || maximum < 0) {
        return res.status(400).json({
          success: false,
          message: "Invalid maximum price.",
        });
      }

      results = results.filter(
        (phone) => phone.price <= maximum
      );
    }

    // VALIDATE PRICE RANGE
    if (
      minPrice !== undefined &&
      maxPrice !== undefined &&
      Number(minPrice) > Number(maxPrice)
    ) {
      return res.status(400).json({
        success: false,
        message: "Minimum price cannot exceed maximum price.",
      });
    }

    // SORT RESULTS
    switch (sort) {
      case "price-low":
        results.sort((a, b) => a.price - b.price);
        break;

      case "price-high":
        results.sort((a, b) => b.price - a.price);
        break;

      case "rating":
        results.sort((a, b) => b.rating - a.rating);
        break;

      case "newest":
        results.sort((a, b) => b.releaseYear - a.releaseYear);
        break;

      default:
        break;
    }

    return res.status(200).json({
      success: true,
      total: results.length,
      phones: results,
    });
  } catch (error) {
    console.error("Search phones error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to search phones.",
    });
  }
}

// ============================================
// COMPARE TWO PHONES
// ============================================

export async function comparePhones(req, res) {
  try {
    const { phone1, phone2 } = req.query;

    // CHECK REQUIRED PHONE IDS
    if (!phone1 || !phone2) {
      return res.status(400).json({
        success: false,
        message: "Please provide two phone IDs to compare.",
      });
    }

    // PREVENT COMPARING THE SAME PHONE
    if (phone1 === phone2) {
      return res.status(400).json({
        success: false,
        message: "Please select two different phones.",
      });
    }

    // FIND FIRST PHONE
    const firstPhone = phones.find(
      (phone) => phone.id === phone1
    );

    // FIND SECOND PHONE
    const secondPhone = phones.find(
      (phone) => phone.id === phone2
    );

    // CHECK IF BOTH PHONES EXIST
    if (!firstPhone || !secondPhone) {
      return res.status(404).json({
        success: false,
        message: "One or both phones could not be found.",
      });
    }

    // RETURN COMPARISON DATA
    return res.status(200).json({
      success: true,
      comparison: {
        phone1: firstPhone,
        phone2: secondPhone,
      },
    });
  } catch (error) {
    console.error("Compare phones error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to compare phones.",
    });
  }
}
