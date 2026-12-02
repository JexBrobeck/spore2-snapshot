/* Browser-side capture. Pagination and export occur within one event-loop task. */
async function capture() {
  const THREE = await import('/vendor/three/three.module.min.js');
  const api = window.__live;
  const originBefore = api.origin();
  const keys = [], pages = [];
  let after = null;
  do {
    const page = api.listTileKeys({ after, limit: 7 });
    pages.push(page);
    keys.push(...page.keys);
    after = page.nextAfter;
    if (pages.length > 100 || new Set(keys).size !== keys.length) throw Error('Pagination repeated a key or cursor');
  } while (after !== null);
  const original = THREE.Object3D.prototype.updateMatrixWorld;
  let group;
  THREE.Object3D.prototype.updateMatrixWorld = function (...args) {
    const result = Reflect.apply(original, this, args);
    if (this.isGroup && this.children.some(mesh => mesh.userData.owned === true)) group = this;
    return result;
  };
  const tiles = [];
  let metadata;
  try {
    for (const key of keys) {
      group = null;
      const batch = api.exportRegion([key]);
      if (!metadata) metadata = { origin: batch.origin, projection: batch.projection, terrain: batch.terrain };
      if (batch.missing.length || batch.truncatedTiles || batch.tiles.length !== 1 || !group) {
        throw Error('Could not independently inspect exported group ' + key);
      }
      const tile = batch.tiles[0];
      const terrain = group.children.find(mesh => mesh.userData.owned === true);
      const direct = {
        groupId: group.uuid,
        world: Array.from(terrain.matrixWorld.elements),
        position: Array.from(terrain.geometry.attributes.position.array),
        index: Array.from(terrain.geometry.index.array),
        instances: group.children.filter(mesh => mesh.isInstancedMesh).map(mesh => ({
          model: mesh.userData.kind, count: mesh.count, matrixWorld: Array.from(mesh.matrixWorld.elements),
          matrices: Array.from(mesh.instanceMatrix.array)
        }))
      };
      // Sample the declared generated field at geographic points computed from key identity.
      const [, ci, cj, lx, ly, si, sj] = /^c(\d+):(\d+):L(\d+)(?:x(\d+))?:(\d+):(\d+)$/.exec(key);
      const [nx, ny] = tile.segment, { W, H } = metadata.terrain;
      const lon = u => -Math.PI + 2 * Math.PI * (+ci + (+si + u) / 2**(+lx)) / W;
      const lat = v => Math.PI / 2 - Math.PI * (+cj + (+sj + v) / 2**(+(ly ?? lx))) / H;
      const uv = index => [(index % (nx + 1)) / nx, Math.floor(index / (nx + 1)) / ny];
      const sample = (u,v) => api.sampleTerrain(lon(u),lat(v));
      const vertices = Array.from({length: tile.geometry.positionCount}, (_, i) => sample(...uv(i)));
      const centroids = [];
      for (let i=0;i<direct.index.length;i+=3) {
        const ij = direct.index.slice(i,i+3).map(uv);
        centroids.push(sample(ij.reduce((a,b)=>a+b[0],0)/3,ij.reduce((a,b)=>a+b[1],0)/3));
      }
      const instanceHeights = tile.instances.map(instance => sample(instance.u, instance.v));
      tiles.push({ tile, direct, field: { vertices, centroids, instanceHeights } });
    }
  } finally { THREE.Object3D.prototype.updateMatrixWorld = original; }
  return { ...metadata, keys, pages, tiles, originBefore, originAfter: api.origin(),
    keysAfter: api.listTileKeys({limit:60}), site:api.site(), live:api.live(), ownershipReported:api.ownershipGuard(),
    edgeReport:api.edgeReport(), disposalBeforeShutdown:api.disposalEvents() };
}
module.exports = capture;

