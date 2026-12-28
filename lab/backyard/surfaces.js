"use strict";
// 程序材质均在启动时生成。纹理和高度图共用同一组纤维、裂纹与细孔。
function relief(w, h, paint) {
  const map = texture(w, h, (g, w, h) => {
    const pixels = g.createImageData(w, h),
      data = pixels.data;
    let i = 0;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        let tone = paint(x / w, y / h, noise2(2.71 * x, 7.23 * y));
        data[i++] = tone;
        data[i++] = tone;
        data[i++] = tone;
        data[i++] = 255;
      }
    g.putImageData(pixels, 0, 0);
  });
  map.wrapS = map.wrapT = T.RepeatWrapping;
  const bumpMap = map.clone();
  bumpMap.colorSpace = T.NoColorSpace;
  bumpMap.needsUpdate = true;
  return { map, bumpMap };
}
function makeSurfaces() {
  const grain = relief(384, 512, (u, v, n) => {
    let w = u + 0.028 * noise2(u * 6, v * 4) + 0.007 * Math.sin(13 * v + u * 18);
    let ring = Math.sin(217 * w + 3 * noise2(26 * w, 5 * v));
    return (
      209 +
      26 * ring +
      54 * (noise2(122 * w, 9 * v) - 0.5) +
      30 * (n - 0.5) -
      43 * Math.pow(sat(ring), 10)
    );
  });
  const hide = relief(
    256,
    256,
    (u, v, n) =>
      181 +
      49 * noise2(u * 76, v * 84) +
      43 * (n - 0.5) -
      38 * sat((noise2(u * 20, v * 17) - 0.63) * 4),
  );
  const metal = relief(
    256,
    256,
    (u, v, n) => 200 + 23 * n + 18 * noise2(3 * u, 83 * v) + 18 * noise2(u * 6, v * 6),
  );
  const rind = relief(512, 512, (u, v, n) => {
    const x = u + 0.045 * noise2(12 * u, 7 * v) + 0.015 * noise2(28 * u, 12 * v) + 0.005 * n;
    const crack = 1 - sat(6 * Math.abs(noise2(x * 43, v * 5) - 0.45));
    return 145 + 69 * noise2(x * 96, v * 14) + 50 * noise2(x * 17, v * 11) + 26 * n - 118 * crack;
  });
  const veins = relief(256, 256, (u, v, n) => {
    const mid = Math.abs(u - 0.5),
      lateral = Math.sin(65 * (v - mid * 0.4 + mid * mid * 0.21));
    return (
      192 +
      36 * v +
      17 * n +
      11 * lateral +
      26 * Math.pow(sat(lateral), 9) +
      48 * Math.exp(-86 * mid)
    );
  });
  return { grain, hide, metal, rind, veins };
}
// 每簇使用有弧度、根部较暗的叶片，整片草地合为一次绘制。
function wildGrass() {
  const pos = [],
    col = [],
    idx = [],
    c = new T.Color();
  const oldSeed = seed;
  for (let j = 0; j < 8700; j++) {
    const x = rand() * 11 - 5.5,
      z = rand() * 21 - 15;
    const verge = Math.abs(x) > 4.2;
    if (Math.abs(Math.abs(x) - 4.77) < 0.31) continue;
    const patch = noise2(8 + x * 0.9, 21 + z * 0.87);
    const h = (0.038 + rand() * 0.082) * (verge ? 2.1 : 1) * (0.59 + patch);
    c.setHSL(
      0.184 + 0.056 * patch + rand() * 0.039,
      0.36 + rand() * 0.23,
      0.26 + 0.085 * patch + 0.105 * rand(),
    );
    for (let b = 0; b < 5; b++) {
      const a = rand() * tau,
        dx = Math.sin(a),
        dz = Math.cos(a),
        r = rand() * 0.094;
      const X = x + dx * r,
        Z = z + dz * r,
        H = h * (0.52 + 0.77 * rand()),
        w = 0.005 + 0.009 * rand(),
        base = pos.length / 3;
      for (let [t, k, lum] of [
        [0, -1, 0.27],
        [0, 1, 0.27],
        [0.56, -0.63, 0.88],
        [0.56, 0.63, 0.88],
        [1, 0, 1.56],
      ]) {
        const bend = t * t * H * 0.56;
        pos.push(
          X + dz * k * w + dx * bend + 0.019 * t * t,
          H * t - 0.004,
          Z - dx * k * w + dz * bend,
        );
        col.push(c.r * lum, c.g * lum, c.b * lum);
      }
      idx.push(
        base,
        base + 1,
        base + 2,
        base + 1,
        base + 3,
        base + 2,
        base + 2,
        base + 3,
        base + 4,
      );
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(col, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const grassMat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  grassMat.onBeforeCompile = (shader) => {
    shader.uniforms.windTime = windTime;
    shader.vertexShader =
      "uniform float windTime;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
   transformed.x+=position.y*position.y*(0.6*sin(position.z*1.8+windTime*2.)+.5*sin(position.x*3.+position.z+windTime*2.7));`,
      );
  };
  const lawnBlades = mesh(scene, geo, grassMat);
  lawnBlades.castShadow = false;
  seed = oldSeed;
}
const windTime = { value: 0 };
