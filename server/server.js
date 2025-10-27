import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import financeRoutes from "./routes/financeRoutes.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
    res.send("Smart Finance API running ✅");
});

app.use("/api/finance", financeRoutes);

app.listen(PORT, () =>
    console.log(`✅ Server running on http://localhost:${PORT}`)
);
