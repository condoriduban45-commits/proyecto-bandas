import { Request, Response } from 'express';
import * as musicService from '../services/music.service.js';
import { asyncHandler, getParam } from '../utils/asyncHandler.js';

export const getLibraryItems = asyncHandler(async (req: Request, res: Response) => {
  const bandaId = typeof req.query.bandaId === 'string' ? req.query.bandaId : undefined;
  res.json({ ok: true, data: await musicService.listLibraryItems(bandaId) });
});

export const createLibraryItem = asyncHandler(async (req: Request, res: Response) => {
  const item = await musicService.createLibraryItem(req.body, req.user!);
  res.status(201).json({ ok: true, data: item });
});

export const updateLibraryItem = asyncHandler(async (req: Request, res: Response) => {
  const item = await musicService.updateLibraryItem(getParam(req), req.body, req.user!);
  res.json({ ok: true, data: item });
});

export const removeLibraryItem = asyncHandler(async (req: Request, res: Response) => {
  await musicService.deleteLibraryItem(getParam(req), req.user!);
  res.json({ ok: true });
});

export const getInstrumentCatalog = asyncHandler(async (_req: Request, res: Response) => {
  res.json({ ok: true, data: await musicService.listInstrumentCatalog() });
});

export const getCompositions = asyncHandler(async (req: Request, res: Response) => {
  const bandaId = typeof req.query.bandaId === 'string' ? req.query.bandaId : undefined;
  res.json({ ok: true, data: await musicService.listCompositions(bandaId) });
});

export const createComposition = asyncHandler(async (req: Request, res: Response) => {
  const item = await musicService.createComposition(req.body, req.user!);
  res.status(201).json({ ok: true, data: item });
});

export const updateComposition = asyncHandler(async (req: Request, res: Response) => {
  const silent = req.query.silent === 'true';
  const item = await musicService.updateComposition(getParam(req), req.body, req.user!, silent);
  res.json({ ok: true, data: item });
});

export const duplicateComposition = asyncHandler(async (req: Request, res: Response) => {
  const item = await musicService.duplicateComposition(getParam(req), req.user!);
  res.status(201).json({ ok: true, data: item });
});

export const removeComposition = asyncHandler(async (req: Request, res: Response) => {
  await musicService.deleteComposition(getParam(req), req.user!);
  res.json({ ok: true });
});

export const getCompositionIoLogs = asyncHandler(async (req: Request, res: Response) => {
  const logs = await musicService.listCompositionIoLogs(getParam(req));
  res.json({ ok: true, data: logs });
});

export const addCompositionIoLog = asyncHandler(async (req: Request, res: Response) => {
  const created = await musicService.logCompositionIo(getParam(req), req.body, req.user!);
  res.status(201).json({ ok: true, data: created });
});

export const getChoreographies = asyncHandler(async (req: Request, res: Response) => {
  const bandaId = typeof req.query.bandaId === 'string' ? req.query.bandaId : undefined;
  res.json({ ok: true, data: await musicService.listChoreographies(bandaId) });
});

export const createChoreography = asyncHandler(async (req: Request, res: Response) => {
  const item = await musicService.createChoreography(req.body, req.user!);
  res.status(201).json({ ok: true, data: item });
});

export const updateChoreography = asyncHandler(async (req: Request, res: Response) => {
  const item = await musicService.updateChoreography(getParam(req), req.body, req.user!);
  res.json({ ok: true, data: item });
});

export const duplicateChoreography = asyncHandler(async (req: Request, res: Response) => {
  const item = await musicService.duplicateChoreography(getParam(req), req.user!);
  res.status(201).json({ ok: true, data: item });
});

export const removeChoreography = asyncHandler(async (req: Request, res: Response) => {
  await musicService.deleteChoreography(getParam(req), req.user!);
  res.json({ ok: true });
});
