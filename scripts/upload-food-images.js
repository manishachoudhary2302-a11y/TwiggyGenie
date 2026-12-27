import cloudinary from "../src/cloudinary.js";
import fs from "node:fs";

const images = {
    pizza: "https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=1000&q=80",
    noodles: "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=1000&q=80"
};

async function uploadImages() {
    const uploaded = {};

    for (const [category, url] of Object.entries(images)) {
        try {
            console.log(`Uploading ${category}...`);

            const result = await cloudinary.uploader.upload(url, {
                folder: "twiggy-genie/food",
                public_id: category,
                overwrite: true,
                resource_type: "image"
            });

            uploaded[category] = result.secure_url;
            console.log(`SUCCESS: ${category}`);

        } catch (error) {
            console.error(`FAILED: ${category}: ${error.message}`);
        }
    }

    fs.writeFileSync(
        "data/food-images.json",
        JSON.stringify(uploaded, null, 2)
    );

    console.log("Uploaded images:", Object.keys(uploaded));
}

uploadImages();