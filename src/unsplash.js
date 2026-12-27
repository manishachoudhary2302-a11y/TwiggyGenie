import "dotenv/config";

const ACCESS_KEY = process.env.UNSPLASH_ACCESS_KEY;

const imageCache = new Map();

// More specific search keywords for Indian food.
const foodSearchTerms = {
  "paneer tikka": "Indian paneer tikka grilled cubes food photography",
  "veg biryani": "Indian vegetable biryani rice food photography",
  "masala dosa": "South Indian masala dosa potato filling",
  "dal makhani": "Indian dal makhani black lentil curry",
  "hakka noodles": "Indian Chinese vegetable hakka noodles",
  "margherita pizza": "Margherita pizza mozzarella basil",
  "chole bhature": "Indian chole bhature chickpea curry fried bhatura",
  "idli sambar": "South Indian idli sambar chutney",
  "aloo paratha": "Indian aloo paratha stuffed potato flatbread",
  "mushroom pepper fry": "Indian mushroom pepper fry masala",
  "chicken biryani": "Indian chicken biryani rice",
  "egg curry": "Indian egg curry masala",
  "jain thali": "Indian vegetarian Jain thali meal",
  "veg pulao": "Indian vegetable pulao rice",
  "schezwan rice": "Indo Chinese schezwan fried rice",
  "butter naan": "Indian butter naan bread",
  "gobi manchurian": "Indian gobi manchurian cauliflower",
  "rajma chawal": "Indian rajma chawal kidney bean curry rice",
  "fish curry": "Indian fish curry food photography",
  "pav bhaji": "Mumbai street food pav bhaji",
  "kadai paneer": "Indian kadai paneer curry",
  "lemon rice": "South Indian lemon rice",
  "veg momos": "Indian steamed vegetable momos dumplings",
  "palak paneer": "Indian palak paneer spinach curry",
  "tandoori chicken": "Indian tandoori chicken grilled food"
};

export async function searchFoodImages(query, count = 10) {
  if (!ACCESS_KEY) {
    throw new Error("UNSPLASH_ACCESS_KEY is missing in .env");
  }

  const normalizedQuery = query.toLowerCase().trim();

  const searchTerm =
    foodSearchTerms[normalizedQuery] ||
    `${query} Indian food photography`;

  const cacheKey = normalizedQuery;

  if (imageCache.has(cacheKey)) {
    return imageCache.get(cacheKey);
  }

  const url = new URL("https://api.unsplash.com/search/photos");

  url.searchParams.set("query", searchTerm);
  url.searchParams.set("per_page", String(Math.min(count, 10)));
  url.searchParams.set("orientation", "landscape");
  url.searchParams.set("content_filter", "high");
  url.searchParams.set("order_by", "relevant");

  const response = await fetch(url, {
    headers: {
      Authorization: `Client-ID ${ACCESS_KEY}`
    }
  });

  if (!response.ok) {
    throw new Error(`Unsplash API error: ${response.status}`);
  }

  const data = await response.json();

  const seen = new Set();

  const images = data.results
    .filter(photo => {
      if (!photo.urls?.regular || seen.has(photo.id)) {
        return false;
      }

      seen.add(photo.id);
      return true;
    })
    .map(photo => ({
      imageUrl: photo.urls.regular,
      photographer: photo.user?.name || null,
      photographerUrl: photo.user?.links?.html || null,
      photoUrl: photo.links?.html || null
    }));

  imageCache.set(cacheKey, images);

  return images;
}