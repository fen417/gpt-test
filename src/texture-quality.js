export function applyTextureFiltering(roots,materials,quality,maxAnisotropy,override='auto'){
  const limit=override==='auto'?(quality==='high'?maxAnisotropy:Math.min(maxAnisotropy,quality==='medium'?4:2)):Math.min(maxAnisotropy,Number(override));
  const visited=new Set(),textures=new Set();
  function apply(material){
    if(!material||visited.has(material))return;visited.add(material);
    for(const value of Object.values(material))if(value?.isTexture&&!textures.has(value)){
      // GPU-owned render targets (including r187 PMREM cubemaps) have no
      // CPU image payload. needsUpdate would incorrectly invoke the upload
      // path on their already allocated storage. Keep their sampler settings.
      if(value.isRenderTargetTexture||value.isPMREMTexture||value.isDepthTexture)continue;
      textures.add(value);if(value.anisotropy!==limit){
        value.anisotropy=limit;
        // Async KTX2, image and shadow textures can still be empty on the
        // first frame. Their loaders flag upload after the image is ready.
        if(value.image||value.mipmaps?.length)value.needsUpdate=true;
      }
    }
    apply(material._highMaterial);apply(material._lowMaterial);
  }
  for(const material of materials)apply(material);
  for(const root of roots)root?.traverse(object=>{for(const material of Array.isArray(object.material)?object.material:[object.material])apply(material);});
  return limit;
}
