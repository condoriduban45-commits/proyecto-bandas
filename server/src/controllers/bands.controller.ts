import { Request, Response } from 'express';
import * as bandsService from '../services/bands.service.js';
import { asyncHandler, getParam } from '../utils/asyncHandler.js';

export const getBands = asyncHandler(async (_req: Request, res: Response) => {
  const bandas = await bandsService.listBands();
  res.json({ ok: true, data: bandas });
});

export const createBand = asyncHandler(async (req: Request, res: Response) => {
  const banda = await bandsService.createBand(req.body, req.user!);
  res.status(201).json({ ok: true, data: banda });
});

export const updateBand = asyncHandler(async (req: Request, res: Response) => {
  const banda = await bandsService.updateBand(getParam(req), req.body, req.user!);
  res.json({ ok: true, data: banda });
});

export const removeBand = asyncHandler(async (req: Request, res: Response) => {
  await bandsService.deleteBand(getParam(req), req.user!);
  res.json({ ok: true });
});

export const getSections = asyncHandler(async (_req: Request, res: Response) => {
  const sections = await bandsService.listSections();
  res.json({ ok: true, data: sections });
});

export const createSection = asyncHandler(async (req: Request, res: Response) => {
  const section = await bandsService.createSection(req.body, req.user!);
  res.status(201).json({ ok: true, data: section });
});

export const getInstructors = asyncHandler(async (_req: Request, res: Response) => {
  const instructors = await bandsService.listInstructors();
  res.json({ ok: true, data: instructors });
});

export const getBandInstructors = asyncHandler(async (req: Request, res: Response) => {
  const list = await bandsService.listBandInstructors(getParam(req));
  res.json({ ok: true, data: list });
});

export const assignBandInstructor = asyncHandler(async (req: Request, res: Response) => {
  const assigned = await bandsService.assignBandInstructor(getParam(req), req.body, req.user!);
  res.status(201).json({ ok: true, data: assigned });
});
