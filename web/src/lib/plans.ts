/** Room layouts traced from the published brochure plans. Units are drawing units; sizes shown are the published ones, in feet. */
export interface Room { name: string; size?: string; poly: [number, number][]; kind?: 'wet' | 'service' | 'balcony' | 'hall' }
export interface Plan { box: [number, number, number, number]; rooms: Room[] }
const r = (name: string, size: string, x: number, y: number, w: number, h: number, kind?: Room['kind']): Room => ({ name, size, kind, poly: [[x, y], [x + w, y], [x + w, y + h], [x, y + h]] });
export const plans: Record<string, Plan> = {
  'Type F+': { box: [66, 1360, 500, 470], rooms: [
    { name: 'Hall', kind: 'hall', poly: [[196, 1450], [280, 1450], [280, 1480], [398, 1480], [398, 1470], [512, 1470], [520, 1525], [372, 1525], [372, 1515], [240, 1515], [240, 1615], [200, 1615], [200, 1552], [196, 1552]] },
    { name: 'Living and dining', size: '41 x 19', poly: [[200, 1615], [525, 1615], [543, 1735], [200, 1768]] },
    r('Kitchen', '9 x 12', 240, 1515, 78, 100), r('Bathroom 2', '6 x 12', 320, 1515, 52, 100, 'wet'), { name: 'Bedroom 2', size: '18 x 12', poly: [[372, 1525], [512, 1525], [525, 1615], [372, 1615]] }, { name: 'Bedroom 3', size: '18 x 12', poly: [[398, 1375], [496, 1375], [510, 1470], [398, 1470]] },
    { name: 'Bedroom 1', size: '14 x 14', poly: [[80, 1657], [200, 1657], [200, 1768], [80, 1779]] }, r('Dressing', '8 x 5', 80, 1615, 120, 42, 'service'), r('Bathroom 1', '14 x 7', 80, 1552, 120, 63, 'wet'), r('Powder', '6 x 6', 196, 1395, 49, 55, 'wet'),
    r('Maid', '7 x 9', 245, 1375, 57, 75, 'service'), r('Bath', '5 x 9', 302, 1375, 46, 75, 'wet'), r('Bath 3', '6 x 9', 348, 1375, 50, 105, 'wet'), r('Laundry', '4 x 4', 280, 1450, 68, 30, 'service'), { name: 'Balcony', kind: 'balcony', poly: [[310, 1757], [470, 1742], [470, 1800], [310, 1815]] } ] },
  'Type C+': { box: [55, 170, 920, 660], rooms: [
    { name: 'Hall', kind: 'hall', poly: [[75, 188], [273, 188], [273, 270], [195, 270], [75, 270]] }, { name: 'Living and dining', size: '19 x 25', poly: [[195, 270], [273, 270], [273, 353], [430, 353], [430, 320], [710, 320], [710, 475], [652, 475], [652, 380], [505, 380], [505, 698], [195, 704]] },
    r('Kitchen', '14 x 8', 273, 225, 228, 128), r('Maid', '8 x 8', 503, 188, 130, 130, 'service'), r('Bath', '5 x 6', 633, 188, 77, 90, 'wet'), r('Laundry', '5 x 3', 633, 278, 77, 42, 'service'), r('Powder', '4 x 9', 710, 228, 72, 148, 'wet'), r('Bathroom 1', '9 x 9', 782, 228, 152, 148, 'wet'), r('Dressing', '9 x 5', 786, 376, 148, 87, 'service'),
    { name: 'Bedroom 1', size: '14 x 15', poly: [[710, 376], [786, 376], [786, 463], [934, 463], [934, 690], [710, 695]] }, r('Bathroom 2', '9 x 6', 505, 380, 145, 92, 'wet'), { name: 'Bedroom 2', size: '13 x 14', poly: [[505, 475], [710, 475], [710, 695], [505, 698]] }, { name: 'Balcony', kind: 'balcony', poly: [[212, 712], [497, 707], [497, 810], [212, 818]] } ] },
  'Type E+': { box: [1215, 45, 925, 860], rooms: [
    { name: 'Hall', kind: 'hall', poly: [[1495, 105], [1565, 105], [1565, 275], [1885, 275], [1885, 348], [1580, 348], [1580, 565], [1472, 565], [1472, 542], [1500, 542], [1500, 375], [1495, 375]] },
    { name: 'Bedroom 1', size: '20 x 13', poly: [[1732, 65], [2085, 65], [2045, 285], [1885, 285], [1885, 275], [1732, 275]] }, r('Bathroom 1', '9 x 12', 1565, 65, 167, 210, 'wet'), r('Maid', '7 x 8', 1370, 168, 125, 135, 'service'), r('Bath', '7 x 4', 1370, 303, 125, 72, 'wet'), r('Kitchen', '15 x 10', 1240, 375, 260, 167),
    { name: 'Bedroom 2', size: '14 x 13', poly: [[1785, 348], [1885, 348], [2036, 352], [2010, 560], [1785, 560]] }, r('Store', '6 x 5', 1580, 348, 100, 94, 'service'), r('Powder', '6 x 7', 1580, 442, 100, 118, 'wet'), r('Laundry', '6 x 3', 1684, 348, 101, 48, 'service'), r('Bathroom 2', '6 x 10', 1684, 396, 101, 164, 'wet'),
    r('Bathroom 3', '10 x 6', 1240, 542, 232, 100, 'wet'), { name: 'Bedroom 3', size: '13 x 14', poly: [[1240, 642], [1472, 642], [1472, 880], [1240, 885]] }, { name: 'Living and dining', size: '26 x 19', poly: [[1472, 565], [1932, 565], [1938, 872], [1472, 880]] }, { name: 'Balcony', kind: 'balcony', poly: [[1940, 638], [2075, 638], [2085, 562], [2115, 562], [2075, 866], [1940, 866]] } ] },
  'Type A+': { box: [700, 262, 525, 505], rooms: [
    { name: 'Bedroom 1', size: '12 x 18', poly: [[752, 372], [898, 368], [898, 556], [752, 556]] }, { name: 'Living and dining', size: '19 x 23', poly: [[898, 368], [1123, 364], [1123, 690], [1062, 690], [1062, 622], [898, 622]] },
    r('Bathroom 1', '9 x 6', 752, 556, 105, 100, 'wet'), r('Powder', '3 x 8', 857, 556, 41, 100, 'wet'), r('Store', '4 x 3', 898, 632, 52, 48, 'service'), r('Laundry', '4 x 5', 898, 680, 52, 72, 'service'), r('Kitchen', '9 x 9', 950, 622, 112, 108), r('Maid', '7 x 8', 813, 658, 85, 94, 'service'), r('Bath', '5 x 8', 752, 658, 61, 94, 'wet'),
    { name: 'Entry', kind: 'hall', poly: [[1062, 690], [1212, 690], [1212, 752], [1062, 752]] }, { name: 'Balcony', kind: 'balcony', poly: [[903, 285], [1107, 281], [1107, 362], [903, 366]] } ] },
};
export function centre(p: [number, number][]): [number, number] {
  let a = 0, x = 0, y = 0; p.forEach(([x0, y0], i) => { const [x1, y1] = p[(i + 1) % p.length], c = x0 * y1 - x1 * y0; a += c; x += (x0 + x1) * c; y += (y0 + y1) * c; }); return [x / (3 * a), y / (3 * a)];
}
