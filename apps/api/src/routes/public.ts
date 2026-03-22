import { Router } from "express";
import { getProjectForView } from "../services/projectService.js";

const router = Router();

router.get("/projects/:id/view", (request, response) => {
  const project = getProjectForView(request.params.id);
  if (!project) {
    response.status(404).json({ message: "Projeto não encontrado." });
    return;
  }

  response.json({ project });
});

export default router;
