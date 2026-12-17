import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import healthRouter from "./routes/health";
import authRouter from "./routes/auth";
import masterRouter from "./routes/master";
import galleriesRouter from "./routes/galleries";
import settingsRouter from "./routes/settings";
import clientRouter from "./routes/client";
import filesRouter from "./routes/files";

const app = express();
app.set("trust proxy", 1);
const port = Number(process.env.BACKEND_PORT || process.env.PORT || 4000);

app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:3000",
    credentials: true,
  })
);
app.use(express.json({ limit: "25mb" }));
app.use(cookieParser());

app.use("/api/health", healthRouter);
app.use("/api/auth", authRouter);
app.use("/api/master", masterRouter);
app.use("/api/galleries", galleriesRouter);
app.use("/api/settings", settingsRouter);
app.use("/api/client", clientRouter);
app.use("/api/files", filesRouter);

app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error("Unhandled backend error:", err);
  res.status(500).json({ error: "Erro interno no servidor", details: String(err) });
});

app.listen(port, () => {
  console.log(`Atalaia Fotos Backend listening on port ${port}`);
});
