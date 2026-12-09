import type { Request, Response } from 'express';
import type { Project } from '../types/index.js';

const projects: Project[] = [];

export function getProjects(_req: Request, res: Response): void {
  res.json({
    success: true,
    data: projects,
  });
}
