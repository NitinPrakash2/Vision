import type { NextFunction, Request, Response } from 'express';
import { z } from 'zod';

const contactSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters'),
  email: z.string().trim().email('Please provide a valid email address'),
  message: z.string().trim().min(10, 'Message must be at least 10 characters'),
});

export function submitContact(req: Request, res: Response, next: NextFunction): void {
  try {
    const payload = contactSchema.parse(req.body);

    // Hook email / database provider here when ready
    res.status(201).json({
      success: true,
      message: 'Message received',
      data: {
        name: payload.name,
        email: payload.email,
        receivedAt: new Date().toISOString(),
      },
    });
  } catch (err) {
    next(err);
  }
}
