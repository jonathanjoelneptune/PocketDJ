import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { meshopt, dedup, resample } from "@gltf-transform/functions";
import { MeshoptEncoder, MeshoptDecoder } from "meshoptimizer";
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  "meshopt.encoder":MeshoptEncoder,"meshopt.decoder":MeshoptDecoder
});
const doc = await io.read("nes-raw.glb");
await doc.transform(resample({tolerance:0.00005}), dedup(), meshopt({
  encoder:MeshoptEncoder,level:"medium",quantizePosition:15,quantizeColor:12,quantizeNormal:10
}));
const dest="../../public/assets/3d/dj-nes.glb";
await io.write(dest,doc);
const root=(await io.read(dest)).getRoot();
console.log(root.listMeshes().map(m=>m.getName()),root.listAnimations().map(a=>a.getName()));
