import mongoose from "mongoose";

const itemSchema = new mongoose.Schema(
  {
    title:{
        type: String,
        required: true,
    },
  },
  {
    timestamps: true,
  } 
);

export default mongoose.model("Item",itemSchema)