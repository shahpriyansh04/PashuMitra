const path = require("path");
const express = require("express");
const routes = require("./routes/router.js");
const morgan = require("morgan");
const cors = require("cors");
const cookieParser = require('cookie-parser');
const swaggerUi = require('swagger-ui-express');
const YAML = require('yamljs');
const corsOptions = require('./config/cors');
const swaggerDocument = YAML.load(path.join(__dirname, 'swagger.yaml'));

const app = express();
app.set('trust proxy', 1);
app.use(cors(corsOptions));
app.use(morgan("dev"));
//To access the data user inputs in form.
app.use(express.urlencoded({ extended: false }));
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());

app.get('/health', (req, res) => res.json({ status: 'ok' }));

// Swagger UI
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));
app.use("/", routes);
module.exports = app;
