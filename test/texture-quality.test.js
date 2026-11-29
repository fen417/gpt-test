import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {applyTextureFiltering} from '../src/texture-quality.js';

test('anisotropy never invalidates GPU-owned render targets or PMREM cubemaps',()=>{
  const cube=new THREE.WebGLCubeRenderTarget(16);
  const pmrem=new THREE.WebGLCubeRenderTarget(16,{type:THREE.HalfFloatType});
  pmrem.texture.isPMREMTexture=true;
  const target=new THREE.WebGLRenderTarget(16,16);
  const depth=new THREE.DepthTexture(16,16);
  const color=new THREE.DataTexture(new Uint8Array(16),2,2);
  const gpu=[cube.texture,pmrem.texture,target.texture,depth];
  const before=gpu.map(t=>[t.anisotropy,t.version,t.source.version]);
  const mat=new THREE.MeshStandardMaterial({map:color,envMap:pmrem.texture});
  mat._lowMaterial=new THREE.MeshStandardMaterial({envMap:cube.texture});
  const scene=new THREE.Scene();
  const geo=new THREE.BoxGeometry();
  const extra=new THREE.MeshBasicMaterial({map:target.texture});
  extra.userData.depth=depth;
  const depthMat=new THREE.MeshBasicMaterial({map:depth});
  scene.add(new THREE.Mesh(geo,mat),new THREE.Mesh(geo,extra),new THREE.Mesh(geo,depthMat));
  const version=color.version;
  try{
    assert.equal(applyTextureFiltering([scene],[mat],'high',16),16);
    assert.deepEqual(gpu.map(t=>[t.anisotropy,t.version,t.source.version]),before);
    assert.equal(color.anisotropy,16);
    assert.equal(color.version,version+1);
    assert.equal(applyTextureFiltering([scene],[mat],'low',16),2);
    assert.deepEqual(gpu.map(t=>[t.anisotropy,t.version,t.source.version]),before);
    assert.equal(color.anisotropy,2);
    assert.equal(color.version,version+2);
  }finally{
    for(const m of [mat,mat._lowMaterial,extra,depthMat])m.dispose();
    geo.dispose();color.dispose();depth.dispose();target.dispose();cube.dispose();pmrem.dispose();
  }
});
