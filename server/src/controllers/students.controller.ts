import { Request, Response } from 'express';
import * as studentsService from '../services/students.service.js';
import { asyncHandler, getParam } from '../utils/asyncHandler.js';

export const getStudents = asyncHandler(async (req: Request, res: Response) => {
  const bandaId = typeof req.query.bandaId === 'string' ? req.query.bandaId : undefined;
  const students = await studentsService.listStudents(bandaId);
  res.json({ ok: true, data: students });
});

export const createStudent = asyncHandler(async (req: Request, res: Response) => {
  const student = await studentsService.createStudent(req.body, req.user!);
  res.status(201).json({ ok: true, data: student });
});

export const updateStudent = asyncHandler(async (req: Request, res: Response) => {
  const student = await studentsService.updateStudent(getParam(req), req.body, req.user!);
  res.json({ ok: true, data: student });
});

export const removeStudent = asyncHandler(async (req: Request, res: Response) => {
  await studentsService.deleteStudent(getParam(req), req.user!);
  res.json({ ok: true });
});
