import { Router } from "express";
import { listTracks } from "../controllers/trackController.js";

const router = Router();

router.get("/", listTracks);

export default router;