import { Request, Response } from 'express';
import * as opsService from '../services/operations.service.js';
import { asyncHandler, getParam } from '../utils/asyncHandler.js';

export const getRehearsals = asyncHandler(async (req: Request, res: Response) => {
  const bandaId = typeof req.query.bandaId === 'string' ? req.query.bandaId : undefined;
  res.json({ ok: true, data: await opsService.listRehearsals(bandaId) });
});

export const createRehearsal = asyncHandler(async (req: Request, res: Response) => {
  const item = await opsService.createRehearsal(req.body, req.user!);
  res.status(201).json({ ok: true, data: item });
});

export const updateRehearsal = asyncHandler(async (req: Request, res: Response) => {
  const item = await opsService.updateRehearsal(getParam(req), req.body, req.user!);
  res.json({ ok: true, data: item });
});

export const removeRehearsal = asyncHandler(async (req: Request, res: Response) => {
  await opsService.deleteRehearsal(getParam(req), req.user!);
  res.json({ ok: true });
});

export const saveAttendance = asyncHandler(async (req: Request, res: Response) => {
  const item = await opsService.saveRehearsalAttendance(
    getParam(req),
    req.body.asistencias,
    req.user!
  );
  res.json({ ok: true, data: item });
});

export const getEvents = asyncHandler(async (req: Request, res: Response) => {
  const bandaId = typeof req.query.bandaId === 'string' ? req.query.bandaId : undefined;
  res.json({ ok: true, data: await opsService.listEvents(bandaId) });
});

export const createEvent = asyncHandler(async (req: Request, res: Response) => {
  const item = await opsService.createEvent(req.body, req.user!);
  res.status(201).json({ ok: true, data: item });
});

export const updateEvent = asyncHandler(async (req: Request, res: Response) => {
  const item = await opsService.updateEvent(getParam(req), req.body, req.user!);
  res.json({ ok: true, data: item });
});

export const removeEvent = asyncHandler(async (req: Request, res: Response) => {
  await opsService.deleteEvent(getParam(req), req.user!);
  res.json({ ok: true });
});

export const getRepertoire = asyncHandler(async (req: Request, res: Response) => {
  const bandaId = typeof req.query.bandaId === 'string' ? req.query.bandaId : undefined;
  res.json({ ok: true, data: await opsService.listRepertoire(bandaId) });
});

export const createRepertoire = asyncHandler(async (req: Request, res: Response) => {
  const item = await opsService.createRepertoire(req.body, req.user!);
  res.status(201).json({ ok: true, data: item });
});

export const updateRepertoire = asyncHandler(async (req: Request, res: Response) => {
  const item = await opsService.updateRepertoire(getParam(req), req.body, req.user!);
  res.json({ ok: true, data: item });
});

export const removeRepertoire = asyncHandler(async (req: Request, res: Response) => {
  await opsService.deleteRepertoire(getParam(req), req.user!);
  res.json({ ok: true });
});
