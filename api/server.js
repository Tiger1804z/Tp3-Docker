import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import dotenv from "dotenv";
import Item from "./models/Item.js";

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

mongoose
  .connect(process.env.MONGO_URL)
  .then(() => console.log("Mongo connected"))
  .catch((err) => console.log(err));

app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    message: "API fonctionnelle",
  });
});

app.get("/api/items", async (req, res) => {
  try {
    const items = await Item.find().sort({ createdAt: -1 });

    res.json(items);
  } catch (error) {
    res.status(500).json({
      error: "Erreur serveur",
    });
  }
});

app.post("/api/items", async (req, res) => {
  try {
    const { title } = req.body;

    const item = await Item.create({
      title,
    });

    res.status(201).json(item);
  } catch (error) {
    res.status(500).json({
      error: "Erreur serveur",
    });
  }
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});