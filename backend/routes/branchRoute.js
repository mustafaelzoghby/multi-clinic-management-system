import express from "express";
import { getActiveBranches } from "../controllers/branchController.js";

const branchRouter = express.Router();

branchRouter.get("/list", getActiveBranches);

export default branchRouter;
