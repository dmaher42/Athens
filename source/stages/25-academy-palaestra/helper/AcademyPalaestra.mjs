const courtHalf = 3.6;
const columnLine = 3.83;
const roomLine = 6.55;
const doorWidth = 1.9;
const studyCenters = [-3.85, 0, 3.85];
const serviceCenters = [-4.25, -1.42, 1.42, 4.25];
const roomLimit = 5.64;

function drawIvoryLimewash(makeCanvasTexture) {
  const size = 256;
  const map = makeCanvasTexture('Academy hand-trowelled limewash', size);
  const context = map.getContext();
  const image = context.createImageData(size, size);
  const smooth = t => t * t * (3 - 2 * t);
  const sample = (x, y, repeat) => {
    const key = Math.imul(x % repeat + 17, 0x45d9f3b) ^ Math.imul(y % repeat + 37, 0x119de1f3);
    return (Math.imul(key ^ (key >>> 16), 0x45d9f3b) & 255) / 255;
  };
  const variation = (x, y, repeat) => {
    const column = Math.floor(x * repeat / size), row = Math.floor(y * repeat / size);
    const u = smooth(x * repeat / size - column), v = smooth(y * repeat / size - row);
    const top = sample(column, row, repeat) * (1 - u) + sample(column + 1, row, repeat) * u;
    const bottom = sample(column, row + 1, repeat) * (1 - u) + sample(column + 1, row + 1, repeat) * u;
    return top * (1 - v) + bottom * v - .5;
  };
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const mottling = 28 * variation(x, y, 5) + 16 * variation(x, y, 19) + 6 * variation(x, y, 53);
      image.data.set([225 + mottling, 215 + mottling, 197 + mottling, 255], (y * size + x) * 4);
    }
  }
  context.putImageData(image, 0, 0);
  map.update();
  return map;
}

export function makeFinishes(material, texture, makeCanvasTexture) {
  const plaster = material('ivory', [.96, .92, .86], undefined, .95);
  plaster.albedoTexture ??= drawIvoryLimewash(makeCanvasTexture);
  plaster.bumpTexture ??= texture('painted-stoa/poikile-v2/white-plaster-normal-dx-1k.jpg');
  plaster.bumpTexture.level = .24;
  plaster.invertNormalMapY = true;

  return {
    plaster,
    earth: material('packed-earth', [1.40, 1.48, 1.62], 'sand/albedo.jpg', .98),
    sand: material('loose-sand', [1.53, 1.56, 1.65], 'sand/albedo.jpg', .98),
    stone: material('buff-limestone', [.96, .89, .77], 'stone_rough.jpg', .94),
    paving: material('walkway-limestone', [.88, .83, .75], 'agora-b2/Agora_B2_BaseColor_1024.png', .94),
    roof: material('terracotta', [.93, .88, .83], 'roof_tiles_terracotta.jpg'),
    timber: material('weathered-timber', [.48, .34, .22], 'wood_weathered.jpg'),
    darkTimber: material('dark-timber', [.25, .17, .105], 'wood_weathered.jpg'),
    red: material('red-ochre', [.41, .108, .065]),
    clay: material('fired-clay', [.56, .30, .17]),
  };
}

// Colour the foot of each shaft where dust gathers on the plaster.
export function limewashVertexColor(part, y, floorY) {
  if (part !== 'fluted Doric shaft') return [1, 1, 1, 1];
  const dust = Math.max(0, 1 - (y - floorY - .088) / .66);
  return [1 - .07 * dust, 1 - .13 * dust, 1 - .22 * dust, 1];
}

// In building coordinates the approach is on the negative-z side.
export function makeAcademy(builder, footprint, heightAt, fitFloor, fitFoundation, fitApproach) {
  const { x, z, w, d } = footprint;
  const terrain = fitFloor(x, z, w, d, heightAt);
  const floorY = terrain.floor;
  const palette = builder.palette;
  const halfWidth = w / 2;
  const halfDepth = d / 2;
  const longEave = halfWidth + .38;
  const shortEave = halfDepth + .38;
  const innerEave = courtHalf - .14;
  const roofLow = 3.28;
  const roofHigh = 4.85;

  const point = (px, py, pz) => [x + px, floorY + py, z + pz];
  const box = (name, px, py, pz, width, height, depth, material, solid = false) =>
    builder.box('Academy ' + name, ...point(px, py, pz), width, height, depth, material, solid);
  const pole = (name, from, to, radius, material) =>
    builder.pole('Academy ' + name, point(...from), point(...to), radius, material);

  builder.wallDatums.push({ x, z, y: floorY, height: roofHigh });
  fitFoundation(builder, x, z, w, d, floorY, heightAt, () => {
    box('packed-earth court', 0, -.065, 0, courtHalf * 2, .13, courtHalf * 2, palette.earth, true);
    const sideWidth = halfWidth - courtHalf;
    const endDepth = halfDepth - courtHalf;
    for (const side of [-1, 1]) {
      box('limestone side floor', side * (courtHalf + sideWidth / 2), -.065, 0,
        sideWidth, .13, d, palette.paving, true);
      box('limestone end floor', 0, -.065, side * (courtHalf + endDepth / 2),
        courtHalf * 2, .13, endDepth, palette.paving, true);
    }
  });

  function wall(name, px, pz, width, depth, height, footing = .42) {
    box(name + ' limestone footing', px, footing / 2, pz, width, footing, depth, palette.stone, true);
    box(name + ' lime-plastered mudbrick', px, (height + footing) / 2, pz,
      width, height - footing, depth, palette.plaster, true);
  }

  const outerWall = 4.36;
  const exteriorThickness = .36;
  const southWall = -halfDepth + exteriorThickness / 2;
  const northWall = -southWall;
  wall('rear wall', 0, northWall, w, exteriorThickness, outerWall);
  for (const side of [-1, 1]) {
    wall('end wall', side * (halfWidth - exteriorThickness / 2), 0,
      exteriorThickness, d - exteriorThickness * 2, 4.52);
  }

  const entrance = 3.12;
  const southWing = halfWidth - entrance / 2;
  for (const side of [-1, 1]) {
    wall('entrance wing', side * (entrance / 2 + southWing / 2), southWall,
      southWing, exteriorThickness, outerWall);
    box('entrance jamb', side * (entrance / 2 + .055), 1.26, southWall,
      .17, 2.52, .51, palette.darkTimber);
    const leafX = side * (entrance / 2 + .74);
    box('open entrance leaf', leafX, 1.24, southWall + .25,
      1.48, 2.43, .10, palette.darkTimber, true);
    for (const y of [.48, 1.95]) {
      box('entrance door brace', leafX, y, southWall + .25,
        1.43, .09, .14, palette.timber);
    }
  }
  box('entrance lintel', 0, 2.62, southWall, entrance + .42, .26, .51, palette.darkTimber, true);
  box('plaster over entrance', 0, (outerWall + 2.75) / 2, southWall,
    entrance, outerWall - 2.75, exteriorThickness, palette.plaster, true);

  // The limestone course is low enough to walk over, with a level break on the entrance axis.
  const beamY = 3.16;
  const beamDepth = .78;
  for (const side of [-1, 1]) {
    box('side stylobate', side * columnLine, .044, 0, .84, .088, columnLine * 2 + .84,
      palette.stone, true);
    const endBase = side < 0 ? (columnLine * 2 - entrance) / 2 : columnLine * 2;
    const baseCenters = side < 0 ? [-entrance / 2 - endBase / 2, entrance / 2 + endBase / 2] : [0];
    for (const px of baseCenters) {
      box('end stylobate', px, .044, side * columnLine, endBase, .088, .84, palette.stone, true);
    }

    for (const px of [-columnLine, -1.91, 1.91, columnLine]) {
      builder.column(...point(px, .088, side * columnLine), 2.69, .56, palette.plaster);
    }
    for (const pz of [-1.91, 0, 1.91]) {
      builder.column(...point(side * columnLine, .088, pz), 2.69, .56, palette.plaster);
    }
    box('side timber architrave', side * columnLine, beamY, 0, beamDepth, .24,
      columnLine * 2 + beamDepth, palette.timber);
    box('end timber architrave', 0, beamY, side * columnLine,
      columnLine * 2 - beamDepth, .24, beamDepth, palette.timber);
    const paintedFace = columnLine - beamDepth / 2 - .007;
    box('side red ochre band', side * paintedFace, beamY + .033, 0,
      .014, .086, paintedFace * 2, palette.red);
    box('end red ochre band', 0, beamY + .033, side * paintedFace,
      paintedFace * 2, .086, .014, palette.red);
  }

  // Four mitred roof planes fall from the outside walls towards the courtyard.
  for (const [turns, outerAcross, outerRun] of [
    [0, longEave, shortEave], [1, shortEave, longEave],
    [2, longEave, shortEave], [3, shortEave, longEave],
  ]) {
    const orient = (across, y, run) => [
      [across, y, run], [run, y, -across], [-across, y, -run], [-run, y, across],
    ][turns];
    const roofPoint = (across, offset, along) => orient(across,
      roofLow + (roofHigh - roofLow) * along + offset, innerEave + (outerRun - innerEave) * along);
    const roofWidth = along => innerEave + (outerAcross - innerEave) * along;
    const panel = (name, from, to, left, right, offset, thickness, material) => {
      const corners = [
        roofPoint(right(from), offset, from), roofPoint(left(from), offset, from),
        roofPoint(left(to), offset, to), roofPoint(right(to), offset, to),
      ];
      builder.wedge('Academy ' + name, corners.map(p => point(...p)), thickness, material);
    };
    const left = along => -roofWidth(along);
    panel('terracotta roof plane', 0, 1, left, roofWidth, 0, .12, palette.roof);
    panel('roof timber boarding', 0, 1, left, roofWidth, -.12, .085, palette.timber);
    panel('courtyard eave fascia', 0, .03, left, roofWidth, -.10, .15, palette.timber);
    panel('outer eave fascia', .98, 1, left, roofWidth, -.10, .15, palette.timber);

    const clipStart = across => Math.max(0, (Math.abs(across) - innerEave) / (outerAcross - innerEave));
    for (let across = -.28 * Math.floor((outerAcross - .1) / .28);
      across < outerAcross - .1; across += .28) {
      pole('terracotta cover tile', roofPoint(across, .035, clipStart(across)), roofPoint(across, .035, 1),
        .037, palette.roof);
      builder.roofTiles++;
    }
    for (let across = -.70 * Math.floor((outerAcross - .1) / .70);
      across < outerAcross - .1; across += .70) {
      panel('exposed rectangular rafter', clipStart(Math.abs(across) + .062), 1,
        () => across - .062, () => across + .062, -.18, .13, palette.timber);
    }
    // A cover line seals each diagonal where two roof planes meet.
    pole('terracotta roof corner caps', roofPoint(innerEave, .055, 0),
      roofPoint(outerAcross, .055, 1), .083, palette.clay);
  }

  function roomWing(side, centers, names) {
    let near = -roomLimit;
    const wingWidth = halfWidth - exteriorThickness - roomLine;
    const wingCenter = side * (roomLine + wingWidth / 2);
    for (const [index, center] of centers.entries()) {
      const name = names[index];
      const far = index === centers.length - 1 ? roomLimit : (center + centers[index + 1]) / 2;
      for (const [from, to] of [[near, center - doorWidth / 2], [center + doorWidth / 2, far]]) {
        wall(name + ' front', side * roomLine, (from + to) / 2, .26, to - from, 3.60, .26);
      }
      if (index < centers.length - 1) {
        wall(name + ' partition', wingCenter, far, wingWidth, .19, 3.61, .26);
        const innerX = side * (roomLine - .10);
        const outerX = side * (halfWidth - exteriorThickness);
        const roofUnder = location => roofLow + (roofHigh - roofLow) *
          (Math.abs(location) - innerEave) / (longEave - innerEave) - .20;
        const left = Math.min(innerX, outerX);
        const right = Math.max(innerX, outerX);
        builder.wedge('Academy ' + name + ' partition head', [
          point(right, roofUnder(right), far - .09), point(left, roofUnder(left), far - .09),
          point(left, roofUnder(left), far + .09), point(right, roofUnder(right), far + .09),
        ], .97, palette.plaster);
      }
      box(name + ' lintel', side * roomLine, 2.43, center, .36, .22, doorWidth + .28,
        palette.darkTimber, true);
      box(name + ' plaster over door', side * roomLine, 3.065, center,
        .26, 1.05, doorWidth, palette.plaster, true);
      for (const edge of [-1, 1]) {
        box(name + ' timber jamb', side * roomLine, 1.16, center + edge * (doorWidth / 2 + .025),
          .35, 2.32, .12, palette.darkTimber);
      }
      const hinge = index === centers.length - 1 ? -1 : 1;
      const leafZ = center + hinge * (doorWidth / 2 - .016);
      box(name + ' open timber leaf', side * (roomLine + .91), 1.13, leafZ,
        1.73, 2.24, .085, palette.darkTimber, true);
      for (const y of [.45, 1.81]) {
        box(name + ' door brace', side * (roomLine + .91), y, leafZ,
          1.66, .08, .12, palette.timber);
      }
      near = far;
    }
  }

  roomWing(-1, studyCenters, ['south study', 'central study', 'north study']);
  roomWing(1, serviceCenters, ['changing room', 'washing room', 'oil store', 'dust room']);

  for (const pz of studyCenters) builder.table(...point(-9.44, 0, pz), 2.3, 1.03);

  // The north bay remains open to the covered walk and faces the court.
  for (const side of [-1, 1]) {
    wall('exedra return', side * 2.83, 5.28, .25, .72, 3.86);
    builder.bench(...point(side * 1.38, 0, 5.23), 2.72);
  }

  const [changing, washing, oil, dust] = serviceCenters;
  builder.bench(...point(10.54, 0, changing), 2.15, Math.PI / 2);
  for (const offset of [-.91, -.46, 0, .46, .91]) {
    box('changing room peg', 11.05, 1.52, changing + offset, .24, .055, .065, palette.darkTimber);
  }

  const basinX = 9.47;
  const basinZ = washing - .25;
  box('washing basin pedestal', basinX, .27, basinZ, .91, .54, .68, palette.stone, true);
  box('washing basin bowl floor', basinX, .58, basinZ, 1.48, .14, 1.10, palette.stone, true);
  for (const side of [-1, 1]) {
    box('washing basin long rim', basinX, .72, basinZ + side * .48,
      1.48, .18, .14, palette.stone, true);
    box('washing basin short rim', basinX + side * .67, .72, basinZ,
      .14, .18, .82, palette.stone, true);
  }
  box('washing basin water', basinX, .675, basinZ, 1.19, .018, .81, palette.water);
  box('washing room drain surround', 7.39, .011, washing + .54, .39, .022, .39, palette.stone);
  box('washing room drain channel', 7.39, .023, washing + .54, .24, .005, .24, palette.darkTimber);
  for (const offset of [-.075, 0, .075]) {
    box('washing room stone drain slot divider', 7.39, .026, washing + .54 + offset,
      .24, .009, .027, palette.stone);
  }

  for (const shelfY of [.64, 1.43]) {
    box('oil and equipment shelf', 10.75, shelfY, oil, .62, .09, 2.22, palette.darkTimber, true);
  }
  for (const offset of [-.99, .99]) {
    box('oil shelf upright', 10.71, .78, oil + offset, .50, 1.56, .085, palette.timber, true);
  }
  for (const offset of [-.68, 0, .68]) {
    amphora(10.72, .69, oil + offset, .61, false);
  }
  amphora(9.77, 0, oil - .87, 1.05, true);
  amphora(9.99, 0, oil + .84, 1.12, true);
  pole('stored exercise staff', [10.42, .06, oil + .94], [10.94, 2.33, oil + .99], .025, palette.timber);
  box('folded linen on shelf', 10.66, 1.52, oil - .43, .40, .10, .65, palette.papyrus);

  function amphora(px, y, pz, scale, solid) {
    const profile = [
      [0, .15], [.08, .16], [.32, .44], [.58, .56], [.72, .46],
      [.80, .23], [.95, .20], [.99, .27], [1.02, .27],
    ];
    for (let i = 1; i < profile.length; i++) {
      const [bottom, base] = profile[i - 1];
      const [top, rim] = profile[i];
      builder.cylinder('Academy amphora', ...point(px, y + (top + bottom) * scale / 2, pz),
        (top - bottom) * scale, base * scale, palette.clay, solid, rim * scale, 16);
    }
    box('amphora mouth shadow', px, y + 1.021 * scale, pz,
      .13 * scale, .006, .13 * scale, palette.darkTimber);
    for (const side of [-1, 1]) {
      const handle = [[.10, .90], [.27, .89], [.32, .77], [.25, .66]]
        .map(([dx, dy]) => [px + side * dx * scale, y + dy * scale, pz]);
      for (let i = 1; i < handle.length; i++) {
        pole('amphora loop handle', handle[i - 1], handle[i], .024 * scale, palette.clay);
      }
    }
  }

  box('wrestlers loose sand', 9.36, .025, dust, 2.5, .05, 1.88, palette.sand, true);
  for (const side of [-1, 1]) {
    box('dust bed timber edge', 9.36, .048, dust + side * .965, 2.59, .096, .06, palette.timber);
    box('dust bed end', 9.36 + side * 1.27, .048, dust, .06, .096, 1.88, palette.timber);
  }

  const entry = [x, z - halfDepth + .04];
  const ramp = fitApproach(builder, 'Academy south approach', [x, z - 15], entry, 3.05, floorY, heightAt);
  return {
    id: 'academy', x, z, w, d, floorY, terrain, roofY: floorY + roofHigh + .14, entry, ramp,
    courtyard: { x, z, width: courtHalf * 2, depth: courtHalf * 2, surface: 'packed earth' },
    features: [
      'open square palaestra court', 'four covered Doric walks', 'three furnished study rooms',
      'changing room', 'washing room', 'oil and equipment store', 'wrestlers dust room',
      'open teaching exedra',
    ],
  };
}

export const teacherStops = [
  { x: -210, z: 220.58, wait: 18, action: 'listen', yaw: Math.PI },
  { x: -210, z: 219.02, wait: 0, action: 'walk' },
  { x: -210.85, z: 218.90, wait: 13, action: 'listen', yaw: 0 },
  { x: -210, z: 219.02, wait: 0, action: 'walk' },
];

export const studentStops = [
  { x: -217.90, z: 216, wait: 25, action: 'tend', yaw: -Math.PI / 2 },
  { x: -215.30, z: 216, wait: 0, action: 'walk' },
  { x: -215.30, z: 220.49, wait: 0, action: 'walk' },
  { x: -211.63, z: 220.49, wait: 17, action: 'listen', yaw: Math.PI / 2 },
  { x: -215.30, z: 220.49, wait: 0, action: 'walk' },
  { x: -215.30, z: 216, wait: 0, action: 'walk' },
];
