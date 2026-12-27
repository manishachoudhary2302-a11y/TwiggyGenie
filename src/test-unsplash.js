import { searchFoodImages } from "./unsplash.js";

try {
  console.log("Testing Unsplash API...");

  const images = await searchFoodImages("Indian veg biryani", 2);

  console.log("Images received:", images.length);

  images.forEach((image, index) => {
    console.log(`Image ${index + 1}:`);
    console.log("URL:", image.imageUrl);
    console.log("Photographer:", image.photographer);
  });

} catch (error) {
  console.error("Unsplash test failed:", error.message);
}