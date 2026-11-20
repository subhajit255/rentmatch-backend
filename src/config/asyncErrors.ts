// Express 4 ignores promises returned by route handlers, so a rejected async
// handler becomes an unhandledRejection instead of reaching the error middleware.
// Forward those rejections to next() (same approach as express-async-errors).
// eslint-disable-next-line @typescript-eslint/no-require-imports
const Layer = require("express/lib/router/layer");

const originalHandle = Layer.prototype.handle_request;

Layer.prototype.handle_request = function (req: any, res: any, next: (err?: any) => void) {
	const fn = this.handle;
	// error-handling middleware (err, req, res, next) keeps the original behaviour
	if (fn.length > 3) {
		return originalHandle.call(this, req, res, next);
	}
	try {
		const result = fn(req, res, next);
		if (result && typeof result.catch === "function") {
			result.catch(next);
		}
	} catch (err) {
		next(err);
	}
};

export {};
