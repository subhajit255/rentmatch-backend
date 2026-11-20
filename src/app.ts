export { };
import express, { Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";
import bodyParser from "body-parser";
import cors from "cors";
import "./config/asyncErrors";

const app = express();

app.use(cors());

app.use((req: Request, res: Response, next: NextFunction): any => {
	res.header("Access-Control-Allow-Origin", "*");
	res.header("Access-Control-Allow-Headers", "Origin, X-Requested-With, Content-Type, Accept, Authorization, token");
	if (req.method === "OPTIONS") {
		res.header("Access-Control-Allow-Methods", "PUT, POST, GET, PATCH, DELETE");
		res.header(
			"Access-Control-Allow-Headers",
			"Origin, X-Requested-With, Content-Type, Accept, Authorization, token"
		);
		return res.status(StatusCodes.OK).json({});
	}
	next();
});

app.use(express.json({ limit: "100000kb" }));

// Middleware
app.use(bodyParser.json());

app.use("/api/v1", require("./api/v1/routes"));

app.get("/", (req, res) => {
	res.send(`<h1>RentMatch Project Backend Connected Successful!</h1>`);
});

// Last-resort handler: anything thrown or rejected in a route ends up here
// instead of crashing the process or leaving the request hanging.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
app.use((err: any, req: Request, res: Response, next: NextFunction): any => {
	console.error(`[${req.method} ${req.originalUrl}]`, err);
	if (res.headersSent) return;
	const status = err?.name === "CastError" || err?.name === "ValidationError" ? StatusCodes.BAD_REQUEST : err?.status || StatusCodes.INTERNAL_SERVER_ERROR;
	return res.status(status).json({
		message: status === StatusCodes.INTERNAL_SERVER_ERROR ? "Something went wrong!" : err?.message || "Bad request"
	});
});

export default app;
