require('dotenv').config();
const fs = require('fs');
const glob = require('glob');
const OpenAI = require('openai');
const path = require('path');

const openai = new OpenAI({
    apiKey: process.env.GROQ_API_KEY, 
    baseURL: "https://api.groq.com/openai/v1"
});

// The prompt that creates the "Search Fingerprint"
const DESCRIPTION_PROMPT = `
Analyze this UI screenshot. Describe its **Structural Layout** in 10 words or less.
CRITICAL: 
- If you see left/right navigation arrows or dots, use the word "Carousel" or "Slider".
- If items are cut off at the edge (indicating scrolling), use "Scrollable".
- Otherwise, use "Grid" or "List".
`;

async function index() {
    console.log("Building Knowledge Base...");
    const db = [];
    const images = glob.sync('./knowledge-base/images/*.{png,jpg,jpeg}');

    for (const imgPath of images) {
        console.log(`image path:: ${imgPath}`)
        // 1. Load Image
        const bitmap = fs.readFileSync(imgPath);
        const base64Img = Buffer.from(bitmap).toString('base64');
        const filename = path.parse(imgPath).name;
        
        // 2. Load Matching HTML
        const htmlPath = path.join('knowledge-base', 'code', `${filename}.html`);
        console.log(`htmlPath:: ${htmlPath}`)
        if (!fs.existsSync(htmlPath)) {
            console.warn(`Skipping ${filename}: No matching .html file found.`);
            continue;
        }
        const htmlCode = fs.readFileSync(htmlPath, 'utf-8');

        // 3. Generate Fingerprint (Description)
        console.log(`Fingerprinting ${filename}...`);
        const completion = await openai.chat.completions.create({
            messages: [
                { role: "user", content: [
                    { type: "text", text: DESCRIPTION_PROMPT },
                    { type: "image_url", image_url: { url: `data:image/png;base64,${base64Img}` } }
                ]}
            ],
            model: "meta-llama/llama-4-scout-17b-16e-instruct", 
        });

        const fingerprint = completion.choices[0].message.content;

        // 4. Save to DB Entry
        db.push({
            id: filename,
            fingerprint: fingerprint, // e.g., "Vertical list image left"
            html: htmlCode
        });
    }

    fs.writeFileSync('vector-store.json', JSON.stringify(db, null, 2));
    console.log(`Index complete! Saved ${db.length} examples to vector-store.json`);
}

index();