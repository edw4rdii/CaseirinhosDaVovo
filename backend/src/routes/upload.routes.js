import { Router } from "express";
import { controllerUploadCreate, controllerUploadPorId } from "../controllers/upload.controller.js";
import { receberArquivo } from "../middlewares/upload.middleware.js";
import { validarId } from "../middlewares/validacao.middleware.js";

const router = Router();

router.post("/", receberArquivo, controllerUploadCreate);   // POST /api/uploads      (multipart, campo "arquivo")
router.get("/:id", validarId, controllerUploadPorId);       // GET  /api/uploads/:id  (devolve a imagem)

export default router;
