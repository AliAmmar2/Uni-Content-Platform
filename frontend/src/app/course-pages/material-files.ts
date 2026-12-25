import { inject, Injectable } from '@angular/core';
import { ToastrService } from 'ngx-toastr';

import { MaterialItemBo } from '../material/bo/material-item.bo';
import { MaterialService } from '../material/service/material.service';

interface FileKind {
  label: string;
  mime: string[];
  extensions: string[];
}

// Checked in order: the first match wins.
const FILE_KINDS: FileKind[] = [
  { label: 'PDF', mime: ['pdf'], extensions: ['.pdf'] },
  { label: 'WORD', mime: ['word'], extensions: ['.doc', '.docx'] },
  { label: 'EXCEL', mime: ['excel', 'spreadsheet'], extensions: ['.xls', '.xlsx', '.csv'] },
  { label: 'POWERPOINT', mime: ['presentation', 'powerpoint'], extensions: ['.ppt', '.pptx'] },
  { label: 'HTML', mime: ['html'], extensions: ['.html', '.htm'] },
  { label: 'IMAGE', mime: ['image/'], extensions: [] },
  { label: 'VIDEO', mime: ['video/'], extensions: [] },
  { label: 'AUDIO', mime: ['audio/'], extensions: [] },
  { label: 'MP4 VIDEO', mime: [], extensions: ['.mp4'] },
  { label: 'MP3 AUDIO', mime: [], extensions: ['.mp3'] }
];

const VIEWABLE = ['PDF', 'IMAGE', 'VIDEO', 'AUDIO', 'MP4 VIDEO', 'MP3 AUDIO'];

export function getFileType(material: MaterialItemBo): string {
  const mimeType = material.mimeType?.toLowerCase() ?? '';
  const filename = material.originalFilename?.toLowerCase() ?? '';

  return FILE_KINDS.find(kind =>
    kind.mime.some(part => mimeType.includes(part)) ||
    kind.extensions.some(extension => filename.endsWith(extension))
  )?.label ?? 'FILE';
}

export function isViewable(material: MaterialItemBo): boolean {
  return VIEWABLE.includes(getFileType(material));
}

export function searchMaterials(materials: MaterialItemBo[], search: string): MaterialItemBo[] {
  const term = search.toLowerCase().trim();

  return materials.filter(({ title, description, uploadedByName, courseCode, courseName }) =>
    !term || [title, description, uploadedByName, courseCode, courseName]
      .some(text => text?.toLowerCase().includes(term))
  );
}

@Injectable({ providedIn: 'root' })
export class MaterialFiles {
  private readonly materialService = inject(MaterialService);
  private readonly toastr = inject(ToastrService);

  public open(material: MaterialItemBo): void {
    if (!isViewable(material)) {
      return;
    }

    this.materialService.getMaterialAccessUrl(material.id, 'view').subscribe({
      next: ({ url }) => window.open(url, '_blank', 'noopener,noreferrer'),
      error: () => this.toastr.error('Failed to open file', 'Error')
    });
  }

  public download(material: MaterialItemBo): void {
    this.toastr.clear();

    const loading = this.toastr.info('Preparing download...', 'Download in Progress', {
      disableTimeOut: true,
      closeButton: false
    });

    this.materialService.getMaterialAccessUrl(material.id, 'download').subscribe({
      next: ({ url }) => {
        window.location.href = url;
        this.toastr.remove(loading.toastId);
        this.toastr.success('Download started successfully', 'Success');
      },
      error: () => {
        this.toastr.remove(loading.toastId);
        this.toastr.error('Failed to start download', 'Error');
      }
    });
  }
}
