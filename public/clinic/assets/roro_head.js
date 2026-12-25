// Dr. Roro: photo-derived 3D face mesh and a hijab cap stitched to its facial rim.
export async function fillRoroHead(T, head, neck, hijabMat, base, targets) {
  const response = await fetch(new URL('roro_face3d.json', base));
  if (!response.ok) throw new Error(`Face mesh request failed (${response.status})`);
  const d = await response.json();

  const vertexCount = Array.isArray(d?.pos) ? d.pos.length / 3 : 0;
  if (!Number.isInteger(vertexCount) || vertexCount < 100 ||
      !Array.isArray(d.uv) || d.uv.length !== vertexCount * 2 ||
      !Array.isArray(d.idx) || d.idx.length < 300 || d.idx.length % 3 !== 0 ||
      !Array.isArray(d.rim) || d.rim.length < 12) {
    throw new Error('Invalid roro_face3d.json structure');
  }
  if (![...d.pos, ...d.uv].every(Number.isFinite) ||
      !d.idx.every(i => Number.isInteger(i) && i >= 0 && i < vertexCount) ||
      !d.rim.every(i => Number.isInteger(i) && i >= 0 && i < vertexCount)) {
    throw new Error('The 3D face mesh contains invalid coordinates or indices');
  }

  const texture = await new Promise((resolve, reject) => {
    new T.TextureLoader().load(
      new URL('roro_face3d.jpg', base).href,
      resolve,
      undefined,
      reject
    );
  });
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 8;

  const add = (parent, mesh, name) => {
    mesh.name = name;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    mesh.userData.roroInteractive = true;
    targets.push(mesh);
    parent.add(mesh);
    return mesh;
  };
  const geometry = (positions, indices, uvs) => {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
    if (uvs) g.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
    g.setIndex(indices);
    g.computeVertexNormals();
    g.computeBoundingSphere();
    return g;
  };

  // The supplied UV-mapped portrait is clipped to the actual facial silhouette.
  const facePositions = d.pos.map((value, index) => index % 3 === 2 ? value + 0.018 : value);
  const skin = new T.MeshStandardMaterial({
    map: texture,
    color: '#8c8c8c',
    emissive: '#ffffff',
    emissiveMap: texture,
    emissiveIntensity: 0.42,
    roughness: 0.7,
    metalness: 0,
    side: T.DoubleSide
  });
  add(head, new T.Mesh(geometry(facePositions, d.idx, d.uv), skin), 'RoroReferenceFacePatch');

  // Stitch one continuous fabric cap from the face rim around the back of the skull.
  const rim = d.rim.map(index => new T.Vector3(
    facePositions[index * 3],
    facePositions[index * 3 + 1],
    facePositions[index * 3 + 2]
  ));
  const count = rim.length;
  const rows = 18;
  const capPositions = [];
  const capIndices = [];
  const rx = 0.104, ry = 0.132, rz = 0.116;
  for (let row = 0; row <= rows; row++) {
    for (const point of rim) {
      const angle = Math.atan2(point.y / ry, point.x / rx);
      const start = Math.asin(Math.min(0.97, Math.hypot(point.x / rx, point.y / ry) * 1.08));
      let vertex;
      if (row === 0) {
        vertex = point.clone();
      } else {
        const t = (row - 1) / (rows - 1);
        const phi = start + (Math.PI - start) * t;
        const fold = 1 + 0.035 * Math.sin(t * 22 + angle * 2) * Math.sin(Math.PI * t);
        vertex = new T.Vector3(
          rx * Math.sin(phi) * Math.cos(angle) * fold,
          ry * Math.sin(phi) * Math.sin(angle) * fold,
          rz * Math.cos(phi) * fold
        );
        if (row === 1) vertex.z = Math.max(vertex.z, point.z + 0.004);
      }
      capPositions.push(vertex.x, vertex.y, vertex.z);
    }
  }
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < count; column++) {
      const a = row * count + column;
      const b = row * count + (column + 1) % count;
      const c = a + count;
      const e = b + count;
      capIndices.push(a, c, b, b, c, e);
    }
  }
  add(head, new T.Mesh(geometry(capPositions, capIndices), hijabMat), 'RoroHijabCap');

  // A rippled wrap continues from beneath the chin down around the neck and shoulders.
  const widthSegments = 64;
  const heightSegments = 30;
  const wrapPositions = [];
  const wrapIndices = [];
  for (let row = 0; row <= heightSegments; row++) {
    const v = row / heightSegments;
    for (let column = 0; column <= widthSegments; column++) {
      const angle = column / widthSegments * Math.PI * 2;
      const front = Math.max(0, Math.cos(angle));
      const ripple = 0.007 * Math.sin(v * 30 + 2.2 * Math.sin(angle)) * Math.sin(Math.PI * v * 0.9 + 0.15);
      const wide = 0.062 + 0.085 * v * v + ripple;
      const deep = 0.070 + 0.035 * v * v + ripple;
      wrapPositions.push(
        Math.sin(angle) * wide,
        0.085 - 0.155 * v - 0.035 * front * v,
        Math.cos(angle) * deep + 0.008
      );
    }
  }
  for (let row = 0; row < heightSegments; row++) {
    for (let column = 0; column < widthSegments; column++) {
      const a = row * (widthSegments + 1) + column;
      const b = a + 1;
      const c = a + widthSegments + 1;
      const e = c + 1;
      wrapIndices.push(a, c, b, b, c, e);
    }
  }
  add(neck, new T.Mesh(geometry(wrapPositions, wrapIndices), hijabMat), 'RoroHijabWrap');
}
