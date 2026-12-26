// Dr. Roro: photo-derived 3D face shell with one continuous, three-bone skinned hijab.
export async function fillRoroHead(T, head, neckBone, hijabMat, base, targets, model, bones) {
  if (!head || !neckBone || !model || !bones?.Head || !bones?.Neck || !bones?.Spine2) {
    throw new Error('The Dr. Roro head, neck, or torso rig is missing');
  }

  const response = await fetch(new URL('roro_face3d.json', base));
  if (!response.ok) throw new Error(`Face mesh request failed (${response.status})`);
  const data = await response.json();
  const vertexCount = Array.isArray(data?.pos) ? data.pos.length / 3 : 0;
  if (!Number.isInteger(vertexCount) || vertexCount < 100 ||
      !Array.isArray(data.uv) || data.uv.length !== vertexCount * 2 ||
      !Array.isArray(data.idx) || data.idx.length < 300 || data.idx.length % 3 !== 0 ||
      !Array.isArray(data.rim) || data.rim.length < 24) {
    throw new Error('Invalid roro_face3d.json structure');
  }
  if (![...data.pos, ...data.uv].every(Number.isFinite) ||
      !data.idx.every(i => Number.isInteger(i) && i >= 0 && i < vertexCount) ||
      !data.rim.every(i => Number.isInteger(i) && i >= 0 && i < vertexCount)) {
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

  const headScale = 1.17;
  let chinY = Infinity;
  for (let i = 1; i < data.pos.length; i += 3) chinY = Math.min(chinY, data.pos[i]);
  // Scale around the chin, not the centre of the skull, so the jaw stays seated on the neck.
  head.scale.setScalar(headScale);
  head.position.y += (1 - headScale) * chinY;
  head.updateWorldMatrix(true, true);
  model.updateWorldMatrix(true, true);

  // Use the existing GLB skeleton as the source of truth for both the face patch and the cloth.
  let sourceSkinnedMesh = null;
  model.traverse(node => {
    if (!sourceSkinnedMesh && node.isSkinnedMesh && node.skeleton) sourceSkinnedMesh = node;
  });
  if (!sourceSkinnedMesh) throw new Error('The Dr. Roro GLB has no skinned mesh to bind the face and hijab');
  sourceSkinnedMesh.updateWorldMatrix(true, true);
  const skeleton = sourceSkinnedMesh.skeleton;
  const headIndex = skeleton.bones.indexOf(bones.Head);
  const jawIndex = skeleton.bones.indexOf(bones.MJaw);
  if (headIndex < 0) throw new Error('The Head bone is not in the Dr. Roro skeleton');
  const toSourceLocalFromHead = point => {
    const world = head.localToWorld(point.clone());
    return sourceSkinnedMesh.worldToLocal(world);
  };
  const toSourceLocalFromWorld = point => sourceSkinnedMesh.worldToLocal(point.clone());

  const addHeadMesh = (mesh, name) => {
    mesh.name = name;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    mesh.userData.roroInteractive = true;
    targets.push(mesh);
    head.add(mesh);
    return mesh;
  };
  const makeGeometry = (positions, indices, uvs) => {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
    if (uvs) g.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
    g.setIndex(indices);
    g.computeVertexNormals();
    g.computeBoundingSphere();
    return g;
  };
  const makeSkinnedHeadMesh = (headLocalPositions, indices, uvs, material, name, renderOrder = 2, speechMorph = false) => {
    const sourcePositions = [];
    const skinIndices = [];
    const skinWeights = [];
    const mouthMorph = [];
    for (let i = 0; i < headLocalPositions.length; i += 3) {
      const x = headLocalPositions[i], y = headLocalPositions[i + 1], z = headLocalPositions[i + 2];
      const sourceLocal = toSourceLocalFromHead(new T.Vector3(x, y, z));
      sourcePositions.push(sourceLocal.x, sourceLocal.y, sourceLocal.z);

      // The current Rocketbox GLB has no MJaw joint. Build a small, photo-aligned
      // mouth morph on the textured face so speech still moves the lips naturally.
      if (speechMorph && uvs) {
        const u = uvs[(i / 3) * 2], v = uvs[(i / 3) * 2 + 1];
        const width = 1 - T.MathUtils.smoothstep(Math.abs(u - 0.5), 0.028, 0.082);
        const upperLip = T.MathUtils.smoothstep(v, 0.265, 0.285) *
          (1 - T.MathUtils.smoothstep(v, 0.295, 0.315)) * width;
        const lowerLip = T.MathUtils.smoothstep(v, 0.205, 0.225) *
          (1 - T.MathUtils.smoothstep(v, 0.255, 0.28)) * width;
        const targetY = y + upperLip * 0.0024 - lowerLip * 0.0052;
        const opened = toSourceLocalFromHead(new T.Vector3(x, targetY, z));
        mouthMorph.push(opened.x - sourceLocal.x, opened.y - sourceLocal.y, opened.z - sourceLocal.z);
      } else {
        mouthMorph.push(0, 0, 0);
      }

      // Lower-face vertices follow MJaw when a compatible rig provides it;
      // otherwise the speech morph above animates the lips directly.
      const lowerFace = T.MathUtils.smoothstep(-y, 0.032, 0.078);
      const centerFace = 1 - T.MathUtils.smoothstep(Math.abs(x), 0.036, 0.072);
      const jawWeight = jawIndex >= 0 ? Math.min(0.88, lowerFace * (0.24 + 0.76 * centerFace)) : 0;
      skinIndices.push(headIndex, jawIndex >= 0 ? jawIndex : headIndex, headIndex, headIndex);
      skinWeights.push(1 - jawWeight, jawWeight, 0, 0);
    }

    const geometry = makeGeometry(sourcePositions, indices, uvs);
    geometry.setAttribute('skinIndex', new T.Uint16BufferAttribute(skinIndices, 4));
    geometry.setAttribute('skinWeight', new T.Float32BufferAttribute(skinWeights, 4));
    if (speechMorph) {
      geometry.morphAttributes.position = [new T.Float32BufferAttribute(mouthMorph, 3)];
      geometry.morphTargetsRelative = true;
    }
    const mesh = new T.SkinnedMesh(geometry, material);
    mesh.name = name;
    mesh.renderOrder = renderOrder;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    mesh.userData.roroInteractive = true;
    mesh.position.copy(sourceSkinnedMesh.position);
    mesh.quaternion.copy(sourceSkinnedMesh.quaternion);
    mesh.scale.copy(sourceSkinnedMesh.scale);
    mesh.matrix.copy(sourceSkinnedMesh.matrix);
    mesh.matrixAutoUpdate = sourceSkinnedMesh.matrixAutoUpdate;
    sourceSkinnedMesh.parent.add(mesh);
    sourceSkinnedMesh.parent.updateWorldMatrix(true, true);
    mesh.bind(skeleton, sourceSkinnedMesh.bindMatrix.clone());
    mesh.normalizeSkinWeights();
    if (speechMorph) mesh.updateMorphTargets();
    targets.push(mesh);
    return mesh;
  };

  // Keep the submitted facial topology and identity; the GLB skull supplies the missing head volume.
  const facePositions = data.pos.slice();
  for (let i = 2; i < facePositions.length; i += 3) facePositions[i] += 0.005;
  const faceMaterial = new T.MeshPhysicalMaterial({
    map: texture,
    color: '#ffffff',
    roughness: 0.76,
    metalness: 0,
    clearcoat: 0.025,
    clearcoatRoughness: 0.9,
    sheen: 0.045,
    emissive: new T.Color('#3b2925'),
    emissiveIntensity: 0.025,
    side: T.DoubleSide
  });
  const faceMesh = makeSkinnedHeadMesh(facePositions, data.idx, data.uv, faceMaterial, 'RoroReferenceFacePatch', 2, true);

  // Add a discreet inner-mouth cavity. The lips above morph around it while
  // speaking; at rest the cavity is hidden so the reference smile stays intact.
  const mouthCavity = new T.Mesh(
    new T.SphereGeometry(1, 24, 16),
    new T.MeshBasicMaterial({ color: '#3b2024', transparent: true, opacity: 0.94, depthWrite: false, side: T.DoubleSide })
  );
  mouthCavity.name = 'RoroSpeechMouth';
  mouthCavity.position.set(0, -0.036, 0.094);
  mouthCavity.scale.set(0.0105, 0.00045, 0.0011);
  mouthCavity.visible = false;
  mouthCavity.renderOrder = 4;
  head.add(mouthCavity);

  faceMesh.userData.speechAmount = 0;
  faceMesh.userData.setSpeechAmount = amount => {
    const value = T.MathUtils.clamp(Number.isFinite(amount) ? amount : 0, 0, 1);
    faceMesh.userData.speechAmount = value;
    if (faceMesh.morphTargetInfluences?.length) faceMesh.morphTargetInfluences[0] = value;
    mouthCavity.visible = value > 0.16;
    mouthCavity.scale.y = 0.00045 + value * 0.0038;
  };

  // Add a shallow skin backing and a closed rim. This gives the cheek and jaw a real side profile.
  const backPositions = facePositions.map((value, index) => {
    const axis = index % 3;
    if (axis === 0) return value * 0.982;
    if (axis === 1) return value * 0.99;
    return value - 0.034;
  });
  const reverseIndices = [];
  for (let i = 0; i < data.idx.length; i += 3) {
    reverseIndices.push(data.idx[i], data.idx[i + 2], data.idx[i + 1]);
  }
  const faceBackMaterial = new T.MeshStandardMaterial({
    color: '#9b746a',
    roughness: 0.86,
    metalness: 0,
    side: T.DoubleSide
  });
  makeSkinnedHeadMesh(backPositions, reverseIndices, data.uv, faceBackMaterial, 'RoroFaceDepthBack', 1);

  const rimCount = data.rim.length;
  const edgePositions = [];
  const edgeIndices = [];
  for (let i = 0; i < rimCount; i++) {
    const current = data.rim[i];
    const next = data.rim[(i + 1) % rimCount];
    const currentOffset = current * 3;
    const nextOffset = next * 3;
    const a = edgePositions.length / 3;
    edgePositions.push(
      facePositions[currentOffset], facePositions[currentOffset + 1], facePositions[currentOffset + 2],
      facePositions[nextOffset], facePositions[nextOffset + 1], facePositions[nextOffset + 2],
      backPositions[currentOffset], backPositions[currentOffset + 1], backPositions[currentOffset + 2],
      backPositions[nextOffset], backPositions[nextOffset + 1], backPositions[nextOffset + 2]
    );
    edgeIndices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
  }
  const faceEdgeMaterial = new T.MeshStandardMaterial({
    color: '#a17a6d',
    roughness: 0.88,
    metalness: 0,
    side: T.DoubleSide
  });
  makeSkinnedHeadMesh(edgePositions, edgeIndices, null, faceEdgeMaterial, 'RoroFaceJawEdge', 3);

  // Two fine dark wisps expose a restrained centre part under the front edge of the hijab.
  const hairMaterial = new T.MeshStandardMaterial({ color: '#21191b', roughness: 0.97, metalness: 0, side: T.DoubleSide });
  const addHairWisp = (points, name) => {
    const vertices = [];
    const indices = [];
    for (let i = 0; i < points.length; i++) {
      const point = points[i];
      const previous = points[Math.max(0, i - 1)];
      const next = points[Math.min(points.length - 1, i + 1)];
      const tangent = new T.Vector2(next[0] - previous[0], next[1] - previous[1]).normalize();
      const normalX = -tangent.y;
      const normalY = tangent.x;
      const width = point[3];
      vertices.push(
        point[0] + normalX * width, point[1] + normalY * width, point[2],
        point[0] - normalX * width, point[1] - normalY * width, point[2]
      );
      if (i < points.length - 1) {
        const a = i * 2;
        indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
      }
    }
    const strand = new T.Mesh(makeGeometry(vertices, indices), hairMaterial);
    strand.renderOrder = 3;
    addHeadMesh(strand, name);
  };
  addHairWisp([
    [0, 0.101, 0.081, 0.0012],
    [-0.006, 0.099, 0.084, 0.0015],
    [-0.014, 0.096, 0.087, 0.0012],
    [-0.023, 0.091, 0.087, 0.00065]
  ], 'RoroHairPartLeft');
  addHairWisp([
    [0, 0.101, 0.081, 0.0012],
    [0.006, 0.099, 0.084, 0.0015],
    [0.014, 0.096, 0.087, 0.0012],
    [0.023, 0.091, 0.087, 0.00065]
  ], 'RoroHairPartRight');

  // A subtle woven canvas texture gives the black scarf matte fibres instead of a plastic shine.
  const weaveCanvas = document.createElement('canvas');
  weaveCanvas.width = 64;
  weaveCanvas.height = 64;
  const weaveContext = weaveCanvas.getContext('2d');
  if (!weaveContext) throw new Error('Unable to create the hijab fabric texture');
  weaveContext.fillStyle = '#111319';
  weaveContext.fillRect(0, 0, 64, 64);
  for (let y = 0; y < 64; y += 4) {
    weaveContext.fillStyle = y % 8 === 0 ? 'rgba(255,255,255,.055)' : 'rgba(0,0,0,.16)';
    weaveContext.fillRect(0, y, 64, 1);
  }
  for (let x = 0; x < 64; x += 4) {
    weaveContext.fillStyle = x % 8 === 0 ? 'rgba(255,255,255,.04)' : 'rgba(0,0,0,.14)';
    weaveContext.fillRect(x, 0, 1, 64);
  }
  for (let y = 2; y < 64; y += 8) {
    for (let x = 2 + ((y / 8) % 2) * 4; x < 64; x += 8) {
      weaveContext.fillStyle = 'rgba(255,255,255,.045)';
      weaveContext.fillRect(x, y, 2, 1);
    }
  }
  const weaveTexture = new T.CanvasTexture(weaveCanvas);
  weaveTexture.colorSpace = T.SRGBColorSpace;
  weaveTexture.wrapS = weaveTexture.wrapT = T.RepeatWrapping;
  weaveTexture.repeat.set(3, 4);
  weaveTexture.anisotropy = 4;
  hijabMat.map = weaveTexture;
  hijabMat.color.set('#ffffff');
  hijabMat.roughness = 0.88;
  hijabMat.metalness = 0;
  hijabMat.sheen = 0.17;
  hijabMat.sheenRoughness = 0.9;
  hijabMat.sheenColor.set('#45434b');
  hijabMat.clearcoat = 0.035;
  hijabMat.clearcoatRoughness = 0.96;
  hijabMat.emissive.set('#000000');
  hijabMat.emissiveIntensity = 0;
  hijabMat.side = T.DoubleSide;
  hijabMat.needsUpdate = true;

  // Bind the cloth to the exact character skeleton and mesh transform used by the GLB.
  const neckIndex = skeleton.bones.indexOf(bones.Neck);
  const spineIndex = skeleton.bones.indexOf(bones.Spine2);
  if ([headIndex, neckIndex, spineIndex].some(index => index < 0)) {
    throw new Error('The Head, Neck, and Spine2 bones are not in the Dr. Roro skeleton');
  }

  const clothPositions = [];
  const clothIndices = [];
  const clothSkinIndices = [];
  const clothSkinWeights = [];
  const pushClothVertex = (sourceLocalPosition, headWeight, neckWeight, spineWeight) => {
    const id = clothPositions.length / 3;
    clothPositions.push(sourceLocalPosition.x, sourceLocalPosition.y, sourceLocalPosition.z);
    const total = Math.max(0.000001, headWeight + neckWeight + spineWeight);
    clothSkinIndices.push(headIndex, neckIndex, spineIndex, headIndex);
    clothSkinWeights.push(headWeight / total, neckWeight / total, spineWeight / total, 0);
    return id;
  };
  // Cap starts exactly at the face rim and wraps over the crown and rear skull.
  const faceRim = data.rim.map(index => new T.Vector3(
    facePositions[index * 3],
    facePositions[index * 3 + 1],
    facePositions[index * 3 + 2]
  ));
  const capRows = 20;
  const capGrid = [];
  const rimVertexBySourceIndex = new Map();
  const rx = 0.112;
  const ry = 0.142;
  const rz = 0.126;
  for (let row = 0; row <= capRows; row++) {
    const rowIds = [];
    for (let column = 0; column < rimCount; column++) {
      const point = faceRim[column];
      let vertex;
      if (row === 0) {
        vertex = point.clone().add(new T.Vector3(0, 0, 0.002));
      } else {
        const angle = Math.atan2(point.y / ry, point.x / rx);
        // Match the cap start to the face-rim depth, then sweep the fabric behind the face.
        const start = Math.acos(T.MathUtils.clamp(point.z / rz, -0.98, 0.98));
        const t = row / capRows;
        const phi = start + (Math.PI - start) * t;
        const asymmetry = Math.sin(angle * 2.1 + 0.35) * 0.012;
        const fold = 1 + (0.018 * Math.sin(t * 19 + angle * 2.7) +
          0.009 * Math.sin(t * 31 - angle * 3.4)) * Math.sin(Math.PI * t);
        vertex = new T.Vector3(
          rx * Math.sin(phi) * Math.cos(angle) * fold,
          ry * Math.sin(phi) * Math.sin(angle) * fold + asymmetry * Math.sin(Math.PI * t),
          rz * Math.cos(phi) * fold
        );
        if (row === 1) vertex.z = Math.min(vertex.z, point.z - 0.002);
      }
      const id = pushClothVertex(toSourceLocalFromHead(vertex), 1, 0, 0);
      rowIds.push(id);
      if (row === 0) rimVertexBySourceIndex.set(data.rim[column], id);
    }
    capGrid.push(rowIds);
  }
  for (let row = 0; row < capRows; row++) {
    for (let column = 0; column < rimCount; column++) {
      const a = capGrid[row][column];
      const b = capGrid[row][(column + 1) % rimCount];
      const c = capGrid[row + 1][column];
      const d = capGrid[row + 1][(column + 1) % rimCount];
      clothIndices.push(a, c, b, b, c, d);
    }
  }

  // The chest panel reuses the jaw-rim vertices above, so cap and drape are one joined surface.
  const jawSourceIndices = data.rim.slice(5, 31).reverse();
  // The rim list runs right cheek -> chin -> left cheek; reverse it for left-to-right cloth columns.
  const drapeColumns = jawSourceIndices.length;
  const drapeRows = 24;
  const drapeGrid = [];
  const up = new T.Vector3(0, 1, 0).transformDirection(model.matrixWorld);
  const right = new T.Vector3(1, 0, 0).transformDirection(model.matrixWorld);
  const forward = new T.Vector3(0, 0, 1).transformDirection(model.matrixWorld);
  const spineWorld = bones.Spine2.getWorldPosition(new T.Vector3());
  const chestCenter = spineWorld.clone()
    .addScaledVector(up, -0.38)
    .addScaledVector(forward, 0.18);

  for (let row = 0; row <= drapeRows; row++) {
    const t = row / drapeRows;
    const rowIds = [];
    for (let column = 0; column < drapeColumns; column++) {
      const sourceRimIndex = jawSourceIndices[column];
      let id;
      if (row === 0) {
        id = rimVertexBySourceIndex.get(sourceRimIndex);
        if (id === undefined) throw new Error('The jaw edge could not be stitched to the hijab cap');
      } else {
        const s = (column / (drapeColumns - 1)) * 2 - 1;
        const topVertexId = rimVertexBySourceIndex.get(sourceRimIndex);
        const topLocal = new T.Vector3(
          clothPositions[topVertexId * 3],
          clothPositions[topVertexId * 3 + 1],
          clothPositions[topVertexId * 3 + 2]
        );
        const topWorld = sourceSkinnedMesh.localToWorld(topLocal);
        const bottomWorld = chestCenter.clone()
           .addScaledVector(right, s * 0.36)
          .addScaledVector(up, -0.018 + 0.034 * Math.abs(s))
          .addScaledVector(forward, 0.018 * (1 - Math.abs(s)));

        const point = topWorld.lerp(bottomWorld, t);
        const envelope = Math.sin(Math.PI * t);
        const asymmetry = s < 0 ? 1.18 : 0.82;
        const foldA = Math.sin(t * 15.7 + s * 8.9 + 0.65) * 0.009;
        const foldB = Math.sin(t * 27.3 - s * 5.7 + 1.8) * 0.0045;
        const foldC = Math.sin(t * 8.2 + s * 13.1 + 0.3) * 0.0032;
        point.addScaledVector(forward, (foldA + foldB) * envelope * asymmetry);
        point.addScaledVector(right, foldC * envelope);
        point.addScaledVector(up, Math.sin(t * 10.8 + s * 6.2) * 0.0018 * envelope);

        const smoothHead = T.MathUtils.smoothstep(t, 0, 0.34);
        const headWeight = 1 - smoothHead;
        const spineWeight = 0.72 * T.MathUtils.smoothstep(t, 0.48, 1);
        const neckWeight = Math.max(0, 1 - headWeight - spineWeight);
        id = pushClothVertex(toSourceLocalFromWorld(point), headWeight, neckWeight, spineWeight);
      }
      rowIds.push(id);
    }
    drapeGrid.push(rowIds);
  }
  for (let row = 0; row < drapeRows; row++) {
    for (let column = 0; column < drapeColumns - 1; column++) {
      const a = drapeGrid[row][column];
      const b = drapeGrid[row][column + 1];
      const c = drapeGrid[row + 1][column];
      const d = drapeGrid[row + 1][column + 1];
      clothIndices.push(a, c, b, b, c, d);
    }
  }

  const fabricGeometry = new T.BufferGeometry();
  fabricGeometry.setAttribute('position', new T.Float32BufferAttribute(clothPositions, 3));
  fabricGeometry.setAttribute('skinIndex', new T.Uint16BufferAttribute(clothSkinIndices, 4));
  fabricGeometry.setAttribute('skinWeight', new T.Float32BufferAttribute(clothSkinWeights, 4));
  fabricGeometry.setIndex(clothIndices);
  fabricGeometry.computeVertexNormals();
  fabricGeometry.computeBoundingSphere();

  const fabric = new T.SkinnedMesh(fabricGeometry, hijabMat);
  fabric.name = 'RoroContinuousHijab';
  fabric.castShadow = true;
  fabric.receiveShadow = true;
  fabric.frustumCulled = false;
  fabric.userData.roroInteractive = true;
  fabric.position.copy(sourceSkinnedMesh.position);
  fabric.quaternion.copy(sourceSkinnedMesh.quaternion);
  fabric.scale.copy(sourceSkinnedMesh.scale);
  fabric.matrix.copy(sourceSkinnedMesh.matrix);
  fabric.matrixAutoUpdate = sourceSkinnedMesh.matrixAutoUpdate;
  sourceSkinnedMesh.parent.add(fabric);
  sourceSkinnedMesh.parent.updateWorldMatrix(true, true);
  fabric.bind(skeleton, sourceSkinnedMesh.bindMatrix.clone());
  fabric.normalizeSkinWeights();
  targets.push(fabric);

  return {
    headScale,
    vertices: vertexCount,
    hijabVertices: clothPositions.length / 3,
    hijabTriangles: clothIndices.length / 3,
    weightedBones: ['Head', 'Neck', 'Spine2']
  };
}
