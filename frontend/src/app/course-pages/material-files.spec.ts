import { MaterialItemBo } from '../material/bo/material-item.bo';
import { getFileType, isViewable, searchMaterials } from './material-files';

const material = (values: Partial<MaterialItemBo>) => values as MaterialItemBo;

describe('material files', () => {
  it.each([
    ['application/pdf', 'a.pdf', 'PDF', true],
    ['application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'a', 'WORD', false],
    ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'a', 'EXCEL', false],
    ['application/vnd.openxmlformats-officedocument.presentationml.presentation', 'a', 'POWERPOINT', false],
    ['text/csv', 'a.csv', 'EXCEL', false],
    ['text/html', 'a.html', 'HTML', false],
    ['image/png', 'a.png', 'IMAGE', true],
    ['', 'a.MP4', 'MP4 VIDEO', true],
    ['', 'a.bin', 'FILE', false]
  ])('%s %s is %s', (mimeType, originalFilename, type, viewable) => {
    expect(getFileType(material({ mimeType, originalFilename }))).toBe(type);
    expect(isViewable(material({ mimeType, originalFilename }))).toBe(viewable);
  });

  it('searches titles, uploaders and courses', () => {
    const items = [material({ title: 'Algebra' }), material({ title: 'x', uploadedByName: 'Alice' })];

    expect(searchMaterials(items, ' ALG ')).toEqual([items[0]]);
    expect(searchMaterials(items, 'alice')).toEqual([items[1]]);
    expect(searchMaterials(items, '')).toEqual(items);
  });
});
