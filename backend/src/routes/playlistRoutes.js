import express from "express";
import {
  createPlaylist,
  listPlaylists,
  getPlaylist,
  addTrackToPlaylist,
  removeTrackFromPlaylist,
} from "../controllers/playlistController.js";

const router = express.Router();

router.get("/", listPlaylists);
router.post("/", createPlaylist);

router.get("/:id", getPlaylist);
router.post("/:id/tracks", addTrackToPlaylist);
router.delete("/:id/tracks/:trackId", removeTrackFromPlaylist);

export default router;