import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  Res,
  StreamableFile,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiConsumes, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { IsEnum, IsUUID } from 'class-validator';
import type { Response } from 'express';
import { Result } from '../../common/interceptors/response.interceptor';
import { type FileAsset, FilePurpose } from '../../generated/prisma/client';
import { Auth, type CurrentAuth, Public } from '../auth/guards';
import { FilesService, MAX_BYTES } from './files.service';

/** The parts of an uploaded file this API reads. */
interface UploadedDocument {
  buffer: Buffer;
  originalname: string;
  size: number;
}

export class FileOwnerDto {
  @IsEnum(FilePurpose) purpose: FilePurpose;
  @IsUUID() ownerId: string;
}

function send(res: Response, { file, data }: { file: FileAsset; data: Buffer }) {
  const kind = file.mime.startsWith('image/') ? 'inline' : 'attachment';
  res.setHeader('Cache-Control', 'private, no-store');
  return new StreamableFile(data, {
    type: file.mime,
    disposition: `${kind}; filename*=UTF-8''${encodeURIComponent(file.name)}`,
  });
}

@ApiTags('files')
@Controller('files')
export class FilesController {
  constructor(private readonly files: FilesService) {}

  @Get()
  list(@Auth() auth: CurrentAuth, @Query() query: FileOwnerDto) {
    return this.files.list(auth, query.purpose, query.ownerId);
  }

  @ApiConsumes('multipart/form-data')
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: MAX_BYTES, files: 1 } }))
  @Post()
  async upload(
    @Auth() auth: CurrentAuth,
    @Body() dto: FileOwnerDto,
    @UploadedFile() file?: UploadedDocument,
  ) {
    const saved = await this.files.upload(auth, dto.purpose, dto.ownerId, file);
    return new Result(saved, 'File uploaded.');
  }

  @Public()
  @Get('public/:id')
  async publicFile(
    @Param('id', ParseUUIDPipe) id: string,
    @Res({ passthrough: true }) res: Response,
  ) {
    // These are shown on the web app's own pages, which are another origin.
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    return send(res, await this.files.publicDownload(id));
  }

  @Get(':id')
  async download(
    @Auth() auth: CurrentAuth,
    @Param('id', ParseUUIDPipe) id: string,
    @Res({ passthrough: true }) res: Response,
  ) {
    return send(res, await this.files.download(auth, id));
  }

  @Delete(':id')
  async remove(@Auth() auth: CurrentAuth, @Param('id', ParseUUIDPipe) id: string) {
    await this.files.remove(auth, id);
    return new Result(null, 'File deleted.');
  }
}
