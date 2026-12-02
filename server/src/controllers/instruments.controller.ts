import { Request, Response } from 'express';
import * as instrumentsService from '../services/instruments.service.js';
import { asyncHandler, getParam } from '../utils/asyncHandler.js';

export const getInstruments = asyncHandler(async (req: Request, res: Response) => {
  const bandaId = typeof req.query.bandaId === 'string' ? req.query.bandaId : undefined;
  const list = await instrumentsService.listInstruments(bandaId);
  res.json({ ok: true, data: list });
});

export const getInstrumentLoans = asyncHandler(async (req: Request, res: Response) => {
  const instrumentoId =
    typeof req.query.instrumentoId === 'string' ? req.query.instrumentoId : undefined;
  const list = await instrumentsService.listInstrumentLoans(instrumentoId);
  res.json({ ok: true, data: list });
});

export const createInstrument = asyncHandler(async (req: Request, res: Response) => {
  const item = await instrumentsService.createInstrument(req.body, req.user!);
  res.status(201).json({ ok: true, data: item });
});

export const updateInstrument = asyncHandler(async (req: Request, res: Response) => {
  const item = await instrumentsService.updateInstrument(getParam(req), req.body, req.user!);
  res.json({ ok: true, data: item });
});

export const loanInstrument = asyncHandler(async (req: Request, res: Response) => {
  const result = await instrumentsService.loanInstrument(getParam(req), req.body, req.user!);
  res.status(201).json({ ok: true, data: result });
});

export const returnInstrument = asyncHandler(async (req: Request, res: Response) => {
  const item = await instrumentsService.returnInstrument(getParam(req), req.body, req.user!);
  res.json({ ok: true, data: item });
});

export const removeInstrument = asyncHandler(async (req: Request, res: Response) => {
  await instrumentsService.deleteInstrument(getParam(req), req.user!);
  res.json({ ok: true });
});
