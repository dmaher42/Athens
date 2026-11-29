// The undisturbed ground beside the workshop falls from about 9.9 m on
// the west to 8.4 m on the east. Use one floor datum between those shoulders.
export const floor = 9.2;
const earth = floor - 0.03;
const threshold = floor + 0.05;
const roadJoin = { x: -190, z: 36.25, y: 8.31 };
const terraceSouth = 56;

export const extent = { west: -242, east: -173, south: 29, north: 108 };
export const xCuts = [extent.west, -236, -197.5, -193, -187, -182.5, -179, extent.east];
export const zCuts = [36.25, 44, terraceSouth, 99, 104, 105, 106, 107, extent.north];

function smooth(start, end, value) {
  const t = Math.max(0, Math.min(1, (value - start) / (end - start)));
  return t * t * (3 - 2 * t);
}

function branchHeight(z) {
  const t = smooth(roadJoin.z, terraceSouth, z);
  return roadJoin.y + (threshold - roadJoin.y) * t;
}

export function grade(x, z, original, previousGrade) {
  const influence = smooth(extent.west, -236, x) * (1 - smooth(-179, extent.east, x))
    * smooth(44, terraceSouth, z) * (1 - smooth(99, extent.north, z));
  let y = original + (earth - original) * influence;
  const distance = Math.abs(x - roadJoin.x);
  const shoulder = 1 - smooth(3, 7.5, distance);
  if (z < terraceSouth) {
    // Continue the road into the new forecourt without cutting a new trench.
    y += (branchHeight(z) - (threshold - earth) - y) * shoulder;
  }
  if (z < roadJoin.z) {
    y += (previousGrade(x, z, original) - y) * (1 - smooth(33, roadJoin.z, z));
  }
  return y;
}

export function levelSite(site) {
  const levelPoint = point => ({ ...point, y: threshold });
  const levelPath = path => ({ ...path, points: path.points.map(levelPoint) });
  const branch = levelPath(site.branch);
  const count = Math.ceil(terraceSouth - roadJoin.z);
  branch.points = [
    ...site.branch.points.filter(point => point.z < roadJoin.z),
    ...Array.from({ length: count + 1 }, (_, index) => {
      const z = roadJoin.z + (terraceSouth - roadJoin.z) * index / count;
      return { x: roadJoin.x, z, y: branchHeight(z) };
    }),
    ...branch.points.filter(point => point.z > terraceSouth),
  ];
  const doorway = stair => ({
    ...stair,
    bottom: levelPoint(stair.bottom),
    top: { ...stair.top, y: threshold + stair.top.y - (site.workCourt.floor + 0.05) },
  });
  return {
    ...site,
    anchor: { ...site.anchor, y: floor },
    standingY: threshold,
    home: { ...site.home, floor },
    showroom: { ...site.showroom, floor },
    workCourt: { ...site.workCourt, floor },
    firingYard: { ...site.firingYard, floor },
    forecourt: { ...site.forecourt, top: floor },
    publicStairs: doorway(site.publicStairs),
    publicRamp: doorway(site.publicRamp),
    publicSteps: doorway(site.publicSteps),
    privateSteps: {
      ...site.privateSteps,
      bottom: levelPoint(site.privateSteps.bottom),
      top: { ...site.privateSteps.top, y: floor + 0.07 },
    },
    publicEntryBridge: {
      ...site.publicEntryBridge,
      from: levelPoint(site.publicEntryBridge.from),
      to: levelPoint(site.publicEntryBridge.to),
    },
    publicApproach: levelPath(site.publicApproach),
    serviceApproach: levelPath(site.serviceApproach),
    visitorApproach: levelPath(site.visitorApproach),
    branch,
  };
}
