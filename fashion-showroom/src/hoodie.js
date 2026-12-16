import * as THREE from 'three';

const tau = Math.PI * 2;
const { sin, cos, pow, abs, exp, sign, PI } = Math;
const mix = THREE.MathUtils.lerp;
const smooth = (start, end, value) => THREE.MathUtils.smoothstep(value, start, end);
const point = (x, y, z) => new THREE.Vector3(x, y, z);
const power = (value, exponent) => sign(value) * pow(abs(value), exponent);
const crease = (value, center, spread) => exp(-pow((value - center) / spread, 2));

function textile(ribbed = false) {
  const size = 256;
  const canvases = Array.from({ length: 3 }, () => Object.assign(document.createElement('canvas'), { width: size, height: size }));
  const contexts = canvases.map(canvas => canvas.getContext('2d'));
  const pixels = contexts.map(context => context.createImageData(size, size));
  let seed = 4958;
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296 - .5);
  for (let row = 0; row < size; row++) {
    for (let column = 0; column < size; column++) {
      const horizontal = column / size * tau;
      const vertical = row / size * tau;
      const wale = cos(horizontal * (ribbed ? 12 : 32) + .37 * cos(vertical * 32));
      const loops = wale * .62 + cos(vertical * 64 + .8 * wale) * .38;
      const fleck = sin(horizontal * 37 + vertical * 19) * cos(horizontal * 13 - vertical * 33);
      const grain = random();
      const marl = sin(horizontal * 7 + sin(vertical * 11)) * cos(vertical * 9 + sin(horizontal * 13));
      const values = [188 + 18 * fleck + 7 * loops + 13 * marl + 57 * grain, 128 + 69 * loops + 19 * grain, 224 + 21 * loops + 15 * grain];
      const offset = (row * size + column) * 4;
      pixels.forEach(({ data }, index) => data.set([values[index], values[index], values[index], 255], offset));
    }
  }
  const [map, bumpMap, roughnessMap] = contexts.map((context, index) => {
    context.putImageData(pixels[index], 0, 0);
    const texture = new THREE.CanvasTexture(canvases[index]);
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.anisotropy = 4;
    return texture;
  });
  map.colorSpace = THREE.SRGBColorSpace;
  return { map, bumpMap, roughnessMap };
}

function surface(group, material, sample, { columns = 72, rows = 48, tiles = [1, 1], closed = true, reverse = false } = {}) {
  const positions = [], uv = [], indices = [];
  for (let row = 0; row <= rows; row++) {
    for (let column = 0; column <= columns; column++) {
      const vertex = sample(column / columns, row / rows);
      positions.push(vertex.x, vertex.y, vertex.z);
      uv.push(column / columns * tiles[0], row / rows * tiles[1]);
      if (row === rows || column === columns) continue;
      const start = row * (columns + 1) + column;
      const next = start + columns + 1;
      if (reverse) indices.push(start, next, start + 1, start + 1, next, next + 1);
      else indices.push(start, start + 1, next, start + 1, next + 1, next);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  if (closed) {
    const normals = geometry.attributes.normal;
    for (let row = 0; row <= rows; row++) {
      const start = row * (columns + 1);
      const end = start + columns;
      const normal = new THREE.Vector3().fromBufferAttribute(normals, start)
        .add(new THREE.Vector3().fromBufferAttribute(normals, end)).normalize();
      normals.setXYZ(start, normal.x, normal.y, normal.z);
      normals.setXYZ(end, normal.x, normal.y, normal.z);
    }
  }
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

function profile(rows) {
  const curve = new THREE.CatmullRomCurve3(rows.map(row => point(...row)), false, 'catmullrom', .28);
  return value => curve.getPoint(value);
}

export function createHoodie() {
  const garment = new THREE.Group();
  const jersey = new THREE.MeshPhysicalMaterial({ ...textile(), color: 0xddddda, roughness: 1, bumpScale: .012,
    sheen: .59, sheenColor: 0x8f8e88, sheenRoughness: .91, specularIntensity: .27, side: THREE.DoubleSide });
  const rib = new THREE.MeshPhysicalMaterial({ ...textile(true), color: 0xc7c6c3, roughness: 1, bumpScale: .018,
    sheen: .4, sheenColor: 0x797875, specularIntensity: .23, side: THREE.DoubleSide });
  const lining = jersey.clone();
  lining.color.setHex(0xa19f9a);
  const thread = new THREE.MeshStandardMaterial({ color: 0x858481, roughness: .94 });
  const binding = new THREE.MeshStandardMaterial({ color: 0x92918e, roughness: .94 });
  const tape = new THREE.MeshStandardMaterial({ color: 0x464745, roughness: .95 });
  const metal = new THREE.MeshStandardMaterial({ color: 0x96938c, roughness: .37, metalness: .63 });

  function seam(sample, radius = .005, material = thread, closed = false) {
    const count = 48;
    const points = Array.from({ length: closed ? count : count + 1 }, (_, index) => sample(index / count));
    const curve = new THREE.CatmullRomCurve3(points, closed);
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, count * 2, radius, 6, closed), material);
    garment.add(mesh);
    return mesh;
  }

  const bodyProfile = profile([
    [.615, -.115, .244], [.691, -.045, .285], [.711, .13, .304], [.702, .39, .276],
    [.694, .67, .268], [.705, .92, .281], [.702, 1.115, .287], [.643, 1.285, .265],
    [.478, 1.416, .235], [.256, 1.489, .187],
  ]);
  const torso = (angle, height, offset = 0) => {
    const shape = bodyProfile(height);
    const drape = (1 - smooth(.53, .94, height)) * smooth(0, .15, height);
    const hemFolds = crease(height, .19, .17);
    const hanging = crease(height, .49, .34) * (.016 * sin(7 * angle + height * 3) - .02 * crease(abs(sin(angle)), .75, .09));
    const wave = hanging + drape * (.022 * cos(5 * angle + height * 6) + .012 * sin(angle * 9 - height * 7))
      + hemFolds * .018 * sin(angle * 12 + height * 18);
    const front = cos(angle);
    return point(power(sin(angle), .86) * (shape.x + wave + offset),
      shape.y + .019 * drape * sin(angle * 3 + height * 4) + .022 * smooth(.7, 1, height) * (1 - abs(front)),
      power(front, .86) * (shape.z + wave + offset) - .018 + .011 * sin(angle * 2) * drape);
  };
  surface(garment, jersey, (u, v) => torso(u * tau, v), { tiles: [8, 5] });

  const hemProfile = profile([[.567, -.078, .194], [.573, -.232, .215], [.598, -.242, .24], [.616, -.204, .258], [.626, -.113, .251]]);
  const hem = (angle, height) => {
    const shape = hemProfile(height);
    const gather = .007 * sin(angle * 10 + height * 2);
    return point(power(sin(angle), .87) * (shape.x + gather), shape.y + .012 * cos(angle * 3),
      power(cos(angle), .87) * (shape.z + gather) - .018);
  };
  surface(garment, rib, (u, v) => hem(u * tau, v), { tiles: [15, .5] });
  seam(u => hem(u * tau, .96), .006, binding, true);

  for (const side of [-1, 1]) {
    const sleeveCenter = profile([[.403, 1.177, -.019], [.642, 1.086, -.028], [.813, .899, -.03],
      [.895, .628, -.045], [.949, .341, -.018], [.995, .061, .051], [1.023, -.112, .085]]);
    const sleeveProfile = profile([[.153, .158, 0], [.241, .236, 0], [.254, .224, 0], [.235, .205, 0],
      [.224, .196, 0], [.182, .163, 0], [.132, .125, 0]]);
    const sleeve = (angle, length, offset = 0) => {
      const center = sleeveCenter(length);
      const shape = sleeveProfile(length);
      const tilt = mix(.98, .12, smooth(0, .65, length));
      const creaseLength = length + .045 * sin(angle * 2 + side);
      const fold = .016 * sin(angle * 5 - length * 8 + side) * smooth(.05, .68, length)
        + .026 * (crease(creaseLength, .64, .037) - .68 * crease(creaseLength, .70, .029)) * (.5 + .5 * cos(angle + .5))
        + .023 * (crease(creaseLength, .86, .032) - .7 * crease(creaseLength, .91, .024)) * cos(angle * 2 + .5);
      const across = sin(angle) * (shape.x + fold + offset);
      return point(side * (center.x + across * cos(tilt)), center.y + across * sin(tilt),
        center.z + cos(angle) * (shape.y + fold + offset));
    };
    surface(garment, jersey, (u, v) => sleeve(u * tau, v), { reverse: side === 1, tiles: [4, 4] });
    seam(u => sleeve(u * tau, .248, .002), .0045, binding, true);
    seam(u => sleeve(u * tau, .263, .0015), .0018, thread, true);
    seam(v => sleeve(-1.18, mix(.32, .99, v), .002), .003);

    const cuffProfile = profile([[.136, -.104, .13], [.133, -.143, .126], [.117, -.267, .109],
      [.106, -.277, .098], [.09, -.265, .083], [.092, -.172, .086]]);
    const cuff = (angle, length) => {
      const shape = cuffProfile(length);
      return point(side * (1.023 + (-shape.y - .112) * .1 + sin(angle) * shape.x),
        shape.y + .11 * sin(angle) * shape.x, .085 + cos(angle) * shape.z);
    };
    surface(garment, rib, (u, v) => cuff(u * tau, v), { reverse: side === 1, tiles: [5, .67] });
    seam(u => cuff(u * tau, .14), .004, binding, true);
  }

  function onChest(x, y) {
    let low = 0, high = 1;
    for (let iteration = 0; iteration < 13; iteration++) {
      const height = (low + high) / 2;
      if (torso(0, height).y < y) low = height;
      else high = height;
    }
    const height = (low + high) / 2;
    low = -PI / 2;
    high = PI / 2;
    for (let iteration = 0; iteration < 13; iteration++) {
      const angle = (low + high) / 2;
      if (torso(angle, height).x < x) low = angle;
      else high = angle;
    }
    return point(x, y, torso((low + high) / 2, height).z);
  }

  const pocket = (u, v) => {
    const across = u * 2 - 1;
    const width = mix(.547, .328, pow(v, 1.36));
    const y = mix(.002 + .055 * pow(abs(across), 3), .448 - .039 * across * across, v);
    const vertex = onChest(across * width, y);
    const opening = pow(abs(across), 9) * pow(sin(PI * v), .78);
    vertex.z += .008 + .056 * pow(sin(PI * v), .73) * (1 - .61 * abs(across)) + .031 * opening
      + .007 * sin(across * 13 - v * 4) * sin(PI * v);
    return vertex;
  };
  surface(garment, jersey, pocket, { closed: false, columns: 56, rows: 32, tiles: [3, 1.55] });
  seam(u => pocket(u, .025), .004, binding);
  seam(u => pocket(u, .98), .004, binding);
  for (const edge of [0, 1]) {
    surface(garment, lining, (u, v) => {
      const vertex = pocket(mix(edge, edge ? .94 : .06, u), v);
      vertex.z -= .007 + .016 * u;
      return vertex;
    }, { closed: false, columns: 6, rows: 30, tiles: [.25, 1.3] });
    seam(v => pocket(edge, v), .01, binding);
    seam(v => pocket(edge ? .974 : .026, v), .003, thread);
  }

  const hood = (angle, depth, inner = false) => {
    const arch = cos(angle);
    const taper = cos(depth * 1.556);
    const stretch = taper * (1 + .19 * sin(depth * PI));
    const scallop = (.016 * cos(angle * 3) + .01 * sin(angle * 5 + depth * 6)) * taper;
    return point(.019 * sin(depth * PI) + sin(angle) * (.364 + scallop - (inner ? .017 : 0)) * stretch,
      mix(1.617, 1.5, depth) + arch * (.314 - (inner ? .016 : 0)) * taper - .044 * sin(angle) * taper,
      mix(-.138 - .019 * arch, -.56 + (inner ? .039 : 0), sin(depth * PI / 2))
        + .042 * cos(angle * 2) * sin(depth * PI) + .022 * sin(angle * 3 + depth * 7) * taper);
  };
  surface(garment, jersey, (u, v) => hood(u * tau, v), { tiles: [5, 2.7] });
  surface(garment, lining, (u, v) => hood(u * tau, v, true), { tiles: [5, 2.7], reverse: true });
  surface(garment, jersey, (u, v) => hood(u * tau, 0).lerp(hood(u * tau, 0, true), v), { rows: 4, tiles: [5, .25] });
  seam(u => hood(u * tau, 0), .009, binding, true);
  seam(u => hood(u * tau, .041), .003, thread, true);
  for (const direction of [-1, 1]) {
    seam(v => hood(direction * .32, v), .004, binding);
    seam(v => hood(PI + direction * .32, v), .004, binding);
  }

  const collarProfile = profile([[.308, 1.383, .224], [.278, 1.47, .225], [.252, 1.614, .222],
    [.242, 1.733, .211], [.23, 1.741, .2], [.222, 1.72, .188], [.239, 1.564, .193], [.253, 1.456, .182]]);
  const collar = (angle, height) => {
    const shape = collarProfile(height);
    const front = cos(angle);
    return point(sin(angle) * (shape.x + .005 * cos(angle * 5)),
      shape.y + .033 * smooth(0, .5, height) * front + .009 * sin(angle * 3),
      .014 + front * (shape.z + .004 * sin(angle * 6)));
  };
  surface(garment, jersey, (u, v) => collar(u * tau, v), { tiles: [4, 1.75] });
  seam(u => collar(u * tau, .45), .0045, binding, true);
  seam(u => collar(u * tau, .02), .005, binding, true);

  const zip = value => {
    const height = mix(1.056, 1.738, value);
    const chest = onChest(0, height);
    const z = mix(chest.z, mix(.246, .221, smooth(1.48, 1.738, height)), smooth(1.33, 1.54, height));
    return point(.006 * sin(value * PI * 2), height, z + .019);
  };
  surface(garment, tape, (u, v) => zip(v).add(point((u - .5) * .062, 0, -.003)),
    { closed: false, columns: 4, rows: 48 });
  for (const side of [-1, 1]) {
    seam(v => zip(v).add(point(side * .033, 0, -.006)), .003, thread);
  }
  const teeth = new THREE.InstancedMesh(new THREE.BoxGeometry(.025, .008, .01), metal, 58);
  for (let index = 0; index < teeth.count; index++) {
    const vertex = zip((index + .5) / teeth.count);
    teeth.setMatrixAt(index, new THREE.Matrix4().makeTranslation(vertex.x + (index % 2 ? .003 : -.003), vertex.y, vertex.z + .002));
  }
  garment.add(teeth);
  const pull = new THREE.Mesh(new THREE.TorusGeometry(.019, .0045, 6, 18), metal);
  pull.scale.y = 1.55;
  pull.rotation.y = -.27;
  pull.position.copy(zip(.94)).add(point(.003, -.028, .025));
  garment.add(pull);

  return garment;
}
