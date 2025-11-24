const fs = require("fs");
const models = require("../config/gemini");

async function extractAadharFields(filePath) {
  try {
    const imageBuffer = fs.readFileSync(filePath);
    const imageBase64 = imageBuffer.toString("base64");

  const prompt = `Extract Aadhaar card details from this image.
Return ONLY a JSON object with no markdown formatting, no code blocks, no explanation.
Format:
{"name":"","aadhaar_number":"","phone":"","district":"","state":"","pincode":""}`;

    const result = await models.generateContent({
      model: "gemini-2.5-flash",
      contents: [
        {
          parts: [
            { text: prompt },
            {
              inlineData: {
                mimeType: "image/jpeg",
                data: imageBase64,
              },
            },
          ],
        },
      ],
    });

    const text = result.text || result.output_text;

    // Clean JSON - remove markdown code blocks and extra text
    const cleaned = text
      .replace(/```json\n?/gi, "")
      .replace(/```\n?/g, "")
      .trim();

    // Extract JSON object
    const jsonStart = cleaned.indexOf("{");
    const jsonEnd = cleaned.lastIndexOf("}");

    if (jsonStart === -1 || jsonEnd === -1) {
      throw new Error("No valid JSON found in response");
    }

    const jsonString = cleaned.substring(jsonStart, jsonEnd + 1);
    const data = JSON.parse(jsonString);
    console.log("Extracted Aadhaar data:", data);
    // Ensure all fields exist, support common name keys
    const name = data.name || data.full_name || data.fullname || data.aadhaar_name || "";
    return {
      name: name,
      aadhaar_number: data.aadhaar_number || "",
      phone: data.phone || "",
      district: data.district || "",
      state: data.state || "",
      pincode: data.pincode || "",
    };
  } catch (error) {
    throw new Error(`Aadhaar extraction failed: ${error.message}`);
  }
}

module.exports = { extractAadharFields };