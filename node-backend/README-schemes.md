Schemes PDF & WhatsApp Sender

Required environment variables (add to `.env`):

- CLOUDINARY_CLOUD_NAME
- CLOUDINARY_API_KEY
- CLOUDINARY_API_SECRET
- TWILIO_ACCOUNT_SID
- TWILIO_AUTH_TOKEN
- TWILIO_PHONE_NUMBER (in E.164 including country code, used as the WhatsApp sender)

Node packages to install:

- pdfkit
- cloudinary
- twilio

Install with:

npm install pdfkit cloudinary twilio

How it works:

- `helper/pdfGenerator.js` creates a PDF summarizing recommended schemes for a farmer and uploads it to Cloudinary.
- `helper/cloudinaryService.js` uploads files to Cloudinary and returns a secure URL.
- `helper/whatsappService.js` uses Twilio to send the Cloudinary-hosted PDF via WhatsApp.
- Call the endpoint POST `/schemes/pdf/send-pdf` with JSON body `{ phone, toPhone, async }`.

Example request body:

{
  "phone": "+919876543210",
  "toPhone": "+919876543210",
  "async": true
}

If `async` is true (default) the message is enqueued and the endpoint returns immediately with the PDF URL; otherwise the endpoint waits for Twilio to confirm send.
