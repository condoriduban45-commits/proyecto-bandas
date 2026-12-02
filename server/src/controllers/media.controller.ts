import { Request, Response } from 'express';
import * as mediaService from '../services/media.service.js';
import { asyncHandler, getParam } from '../utils/asyncHandler.js';

export const uploadMedia = asyncHandler(async (req: Request, res: Response) => {
  const categoria = typeof req.body?.categoria === 'string' ? req.body.categoria : 'archivo';
  const saved = await mediaService.saveMediaRecord(req.file, categoria, req.user!);
  res.status(201).json({ ok: true, data: saved });
});

export const listMedia = asyncHandler(async (_req: Request, res: Response) => {
  const files = await mediaService.listMediaFiles();
  res.json({ ok: true, data: files });
});

export const serveMedia = asyncHandler(async (req: Request, res: Response) => {
  const { media, fullPath } = await mediaService.getMediaFilePath(getParam(req));
  res.type(media.mimeType);
  res.sendFile(fullPath);
});

export const removeMedia = asyncHandler(async (req: Request, res: Response) => {
  await mediaService.deleteMediaFile(getParam(req), req.user!);
  res.json({ ok: true });
});
