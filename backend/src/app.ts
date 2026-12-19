import express, { type ErrorRequestHandler } from "express";
import { Prisma } from "@prisma/client";
import { ZodError } from "zod";
import { Problem } from "./core";
import { api } from "./auth";
import { tickets } from "./tickets";
api.use("/tickets", tickets);
export const app = express();
app.disable("x-powered-by");
app.use(express.json({ limit: "48kb" }));
app.use("/api", api);
app.use("/api", (req, res) => {
  res.sendStatus(404);
});
app.use(express.static("frontend/dist"));
const errors: ErrorRequestHandler = (error, req, res, next) => {
  let status = 500,
    message = "Unexpected server error.";
  if (error instanceof Problem) {
    status = error.status;
    message = error.message;
  } else if (error instanceof ZodError) {
    status = 400;
    const issue = error.issues[0];
    message = issue.path.join(".") + " " + issue.message;
  } else if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  ) {
    status = 409;
    message = "Email already registered.";
  } else if (error.code === "P2025") {
    status = 404;
    message = "Record not found.";
  } else if ([400, 413].includes(error.status)) {
    status = error.status;
    message = "Invalid request body.";
  } else console.error(error);
  res.status(status).json({ message });
};
app.use(errors);
