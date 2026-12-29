import { randomUUID } from 'node:crypto';
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { can, ledDepartmentIds, memberFor } from '../../common/access/access';
import { PrismaService } from '../../database/prisma.service';
import type { FileAsset, FilePurpose } from '../../generated/prisma/client';
import { AnnouncementsService } from '../announcements/announcements.service';
import type { CurrentAuth } from '../auth/guards';
import { StorageService } from './storage';

export const MAX_BYTES = 5 * 1024 * 1024;
/** One current file each; a new upload replaces the last. */
const SINGLE: FilePurpose[] = ['MEMBER_PHOTO', 'EVENT_IMAGE', 'CHURCH_LOGO'];

/** The type is decided by the file's own first bytes, never by its name or declared type. */
export function sniff(data: Buffer): string | null {
  const hex = data.subarray(0, 8).toString('hex');
  if (hex.startsWith('ffd8ff')) return 'image/jpeg';
  if (hex === '89504e470d0a1a0a') return 'image/png';
  if (data.subarray(0, 4).toString() === 'RIFF' && data.subarray(8, 12).toString() === 'WEBP') {
    return 'image/webp';
  }
  if (data.subarray(0, 5).toString() === '%PDF-') return 'application/pdf';
  return null;
}

@Injectable()
export class FilesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
    private readonly announcements: AnnouncementsService,
  ) {}

  /** Every read and write is decided by the record the file belongs to. */
  private async allow(
    auth: CurrentAuth,
    purpose: FilePurpose,
    ownerId: string,
    write: boolean,
  ): Promise<void> {
    const { churchId } = auth;
    const deny = () => {
      // Not found rather than forbidden: a file's existence can be sensitive.
      throw new NotFoundException('That file or record was not found.');
    };
    if (purpose === 'CHURCH_LOGO') {
      if (ownerId !== churchId || (write && !can(auth, 'settings.manage'))) deny();
      return;
    }
    if (purpose === 'MEMBER_PHOTO') {
      if (!(await this.prisma.member.count({ where: { id: ownerId, churchId } }))) deny();
      const own = (await memberFor(this.prisma, auth))?.id === ownerId;
      if (!own && !can(auth, write ? 'members.update' : 'members.read')) deny();
      return;
    }
    if (purpose === 'EVENT_IMAGE') {
      const event = await this.prisma.event.findFirst({ where: { id: ownerId, churchId } });
      if (!event) return deny();
      if (can(auth, 'events.manage')) return;
      if (write || event.status === 'DRAFT') deny();
      return;
    }
    if (purpose === 'ANNOUNCEMENT_ATTACHMENT') {
      const item = await this.prisma.announcement.findFirst({ where: { id: ownerId, churchId } });
      if (!item) return deny();
      if (write) {
        const leads =
          item.departmentId !== null &&
          (await ledDepartmentIds(this.prisma, auth)).includes(item.departmentId);
        if (!can(auth, 'announcements.manage') && !leads) deny();
        return;
      }
      if (!(await this.announcements.list(auth)).some((a) => a.id === ownerId)) deny();
      return;
    }
    const request = await this.prisma.welfareRequest.findFirst({
      where: { id: ownerId, churchId },
    });
    if (!request) return deny();
    const staff =
      can(auth, 'welfare.approve') ||
      (can(auth, 'welfare.manage') && request.officerId === auth.id);
    if (request.requesterId !== auth.id && !staff) deny();
  }

  private view({ id, name, mime, size, createdAt }: FileAsset) {
    return { id, name, mime, size, createdAt };
  }

  async list(auth: CurrentAuth, purpose: FilePurpose, ownerId: string) {
    await this.allow(auth, purpose, ownerId, false);
    const rows = await this.prisma.fileAsset.findMany({
      where: { churchId: auth.churchId, purpose, ownerId },
      orderBy: { createdAt: 'desc' },
    });
    return rows.map((r) => this.view(r));
  }

  async upload(
    auth: CurrentAuth,
    purpose: FilePurpose,
    ownerId: string,
    file: { buffer: Buffer; originalname: string; size: number } | undefined,
  ) {
    await this.allow(auth, purpose, ownerId, true);
    if (!file?.size) throw new BadRequestException('Choose a file.');
    const mime = sniff(file.buffer);
    const imagesOnly = SINGLE.includes(purpose);
    if (!mime || (imagesOnly && mime === 'application/pdf')) {
      throw new BadRequestException(
        imagesOnly ? 'Use a JPEG, PNG or WebP image.' : 'Use a PDF, JPEG, PNG or WebP file.',
      );
    }
    const replaced = SINGLE.includes(purpose)
      ? await this.prisma.fileAsset.findMany({ where: { purpose, ownerId } })
      : [];
    if (
      !SINGLE.includes(purpose) &&
      (await this.prisma.fileAsset.count({ where: { purpose, ownerId } })) >= 5
    ) {
      throw new BadRequestException('There is a limit of five files here. Delete one first.');
    }
    const key = `${auth.churchId}/${randomUUID()}`;
    const name = file.originalname.replace(/[^\p{L}\p{N} ._-]/gu, '').slice(-100) || 'file';
    await this.storage.put(key, file.buffer, mime);
    const [, created] = await this.prisma.$transaction([
      this.prisma.fileAsset.deleteMany({ where: { id: { in: replaced.map((r) => r.id) } } }),
      this.prisma.fileAsset.create({
        data: {
          churchId: auth.churchId,
          purpose,
          ownerId,
          name,
          mime,
          size: file.size,
          key,
          uploadedById: auth.id,
        },
      }),
    ]);
    for (const old of replaced) await this.storage.remove(old.key);
    return this.view(created);
  }

  private async find(auth: CurrentAuth, id: string, write: boolean) {
    const file = await this.prisma.fileAsset.findFirst({ where: { id, churchId: auth.churchId } });
    if (!file) throw new NotFoundException('That file or record was not found.');
    await this.allow(auth, file.purpose, file.ownerId, write);
    return file;
  }

  private async log(auth: CurrentAuth, action: string, targetId: string) {
    await this.prisma.auditLog.create({
      data: { churchId: auth.churchId, actorId: auth.id, action, targetId },
    });
  }

  async download(auth: CurrentAuth, id: string) {
    const file = await this.find(auth, id, false);
    if (file.purpose === 'WELFARE_DOCUMENT') await this.log(auth, 'welfare.viewed', file.ownerId);
    return { file, data: await this.storage.get(file.key) };
  }

  /** Only the church logo and the pictures of published events are public. */
  async publicDownload(id: string) {
    const file = await this.prisma.fileAsset.findUnique({ where: { id } });
    const open =
      file?.purpose === 'CHURCH_LOGO' ||
      (file?.purpose === 'EVENT_IMAGE' &&
        (await this.prisma.event.count({ where: { id: file.ownerId, status: 'PUBLISHED' } })));
    if (!file || !open) throw new NotFoundException('That file was not found.');
    return { file, data: await this.storage.get(file.key) };
  }

  async remove(auth: CurrentAuth, id: string) {
    const file = await this.find(auth, id, true);
    // Evidence on a welfare case is not removed by the person it concerns once staff hold it.
    if (file.purpose === 'WELFARE_DOCUMENT' && file.uploadedById !== auth.id) {
      if (!can(auth, 'welfare.approve')) {
        throw new ForbiddenException('Only the person who added this document can remove it.');
      }
    }
    await this.prisma.fileAsset.delete({ where: { id } });
    await this.storage.remove(file.key);
    await this.log(auth, 'files.deleted', id);
  }
}
